"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { sendEnquiryEmail } from "../lib/mailer";
import { IFU_DOCS } from "../lib/ifu";

export type IfuResult =
  | { status: "success" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string> };

const ifuSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120, "Name is too long."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(191),
  phone: z
    .string()
    .trim()
    .min(6, "Please enter your contact number.")
    .max(40, "Contact number is too long.")
    .regex(/^[+()\d\s.-]+$/, "Please enter a valid contact number."),
  country: z.string().trim().min(2, "Please enter your country.").max(100, "Country is too long."),
});

const MAX_PER_HOUR = 10;

/**
 * IFU page form (shown as soon as the page opens): the visitor's details are saved in
 * Admin → Messages and emailed to the Taglus inbox, then the IFU PDFs unlock.
 */
export async function requestIfu(formData: FormData): Promise<IfuResult> {
  const parsed = ifuSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    country: formData.get("country"),
  });

  // Honeypot: real visitors never fill this hidden field
  if (String(formData.get("company_website") ?? "").trim() !== "") return { status: "success" };

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: "error", error: "Please check the highlighted fields.", fieldErrors };
  }
  const { name, email, phone, country } = parsed.data;

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const ipHash = createHash("sha256").update(`${ip}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");

  const subject = "IFU access: Thermoforming Sheets";
  const docs = IFU_DOCS.map((d) => d.title).join(", ");
  const message = `${name} filled in the form to view the IFUs for Thermoforming Sheets (${docs}).\n\nName: ${name}\nEmail: ${email}\nContact number: ${phone}\nCountry: ${country}`;

  try {
    const recent = await prisma.contactMessage.count({
      where: { ipHash, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    // Too many requests: still unlock the PDFs, just don't save or email again
    if (recent >= MAX_PER_HOUR) return { status: "success" };

    await prisma.contactMessage.create({ data: { name, email, subject, message, ipHash } });
    revalidatePath("/admin/messages");
    after(async () => {
      try {
        await sendEnquiryEmail({ name, email, subject, message });
      } catch (e) {
        console.error("IFU request email failed:", e);
      }
    });
  } catch (e) {
    // Never block the documents because the database or email is down
    console.error("requestIfu failed:", e);
  }
  return { status: "success" };
}
