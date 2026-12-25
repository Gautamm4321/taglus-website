"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { sendEnquiryEmail } from "../lib/mailer";
import { COUNTRIES } from "../lib/countries";
import { IFU_DOCS, IFU_LANGUAGES, IFU_USER_TYPES } from "../lib/ifu";

export type IfuResult =
  | { status: "success" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string> };

const ifuSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(191),
  doc: z.string().trim(),
  country: z.string().trim().max(100),
  language: z.string().trim().max(40),
  userType: z.string().trim().max(80),
  optIn: z.boolean(),
});

const MAX_PER_HOUR = 20;

/**
 * IFU download email (the pop-up shown when a visitor opens an IFU PDF): the email, the document and
 * the visitor's entry-form answers are saved in Admin → Messages and emailed to the Taglus inbox.
 * The PDF opens whatever happens here.
 */
export async function requestIfu(formData: FormData): Promise<IfuResult> {
  // Honeypot: real visitors never fill this hidden field
  if (String(formData.get("company_website") ?? "").trim() !== "") return { status: "success" };

  const parsed = ifuSchema.safeParse({
    email: formData.get("email"),
    doc: formData.get("doc"),
    country: formData.get("country") ?? "",
    language: formData.get("language") ?? "",
    userType: formData.get("userType") ?? "",
    optIn: formData.get("optIn") === "on" || formData.get("optIn") === "true",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: "error", error: "Please check the highlighted field.", fieldErrors };
  }
  const { email, optIn } = parsed.data;
  const doc = IFU_DOCS.find((d) => d.slug === parsed.data.doc);
  if (!doc) return { status: "error", error: "Please choose a document." };
  // Only accept values from the dropdowns
  const country = (COUNTRIES as readonly string[]).includes(parsed.data.country) ? parsed.data.country : "Not given";
  const language = (IFU_LANGUAGES as readonly string[]).includes(parsed.data.language) ? parsed.data.language : "Not given";
  const userType = (IFU_USER_TYPES as readonly string[]).includes(parsed.data.userType) ? parsed.data.userType : "Not given";

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const ipHash = createHash("sha256").update(`${ip}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");

  const subject = `IFU download: ${doc.title}`;
  const message =
    `${email} downloaded the ${doc.title} IFU (Instructions for Use).\n\n` +
    `Email: ${email}\nDocument: ${doc.title} IFU\nUser type: ${userType}\nCountry: ${country}\nLanguage: ${language}\n` +
    `Opt-in for notifications: ${optIn ? "Yes" : "No"}`;

  try {
    const recent = await prisma.contactMessage.count({
      where: { ipHash, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    // Too many in an hour: the PDF still opens, it just isn't saved or emailed again
    if (recent >= MAX_PER_HOUR) return { status: "success" };

    await prisma.contactMessage.create({ data: { name: email, email, subject, message, ipHash } });
    revalidatePath("/admin/messages");
    after(async () => {
      try {
        await sendEnquiryEmail({ name: email, email, subject, message });
      } catch (e) {
        console.error("IFU download email failed:", e);
      }
    });
  } catch (e) {
    // Never block the document because the database or email is down
    console.error("requestIfu failed:", e);
  }
  return { status: "success" };
}
