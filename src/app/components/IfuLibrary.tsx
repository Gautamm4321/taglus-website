"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, FileText } from "lucide-react";
import { requestIfu } from "../actions/ifuActions";
import type { IfuDoc } from "../lib/ifu";

const inputClass =
  "w-full border border-[#E8DCC8]/35 bg-transparent px-4 py-3.5 text-sm sm:text-base text-[#E8DCC8] placeholder:text-[#E8DCC8]/55 outline-none transition-colors focus:border-sky-400 aria-[invalid=true]:border-red-400 rounded-lg";

/**
 * IFU cards. Every time the page opens, the form is shown straight away and can't be closed until
 * it is submitted (no close button; outside clicks and Esc do nothing). After that every PDF opens.
 */
export default function IfuLibrary({ docs }: { docs: IfuDoc[] }) {
  const [locked, setLocked] = useState(true);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const firstField = useRef<HTMLInputElement>(null);

  // While the form is up: lock page scroll and focus the first field
  useEffect(() => {
    if (!locked) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.taglusLenis?.stop();
    const t = setTimeout(() => firstField.current?.focus(), 350);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.taglusLenis?.start();
      clearTimeout(t);
    };
  }, [locked]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setErrors({});
    setFormError("");
    try {
      const res = await requestIfu(new FormData(e.currentTarget));
      if (res.status === "success") {
        setLocked(false);
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.error);
      }
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, ref?: React.Ref<HTMLInputElement>) => (
    <div>
      <label htmlFor={`ifu-${name}`} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E8DCC8]/80">
        {label}
      </label>
      <input
        ref={ref}
        id={`ifu-${name}`}
        name={name}
        required
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `ifu-${name}-err` : undefined}
        className={inputClass}
        {...props}
      />
      {errors[name] && (
        <p id={`ifu-${name}-err`} role="alert" className="mt-1 text-xs text-red-300 !text-left">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {docs.map((doc) => (
          <li key={doc.slug}>
            <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#E8DCC8]/15 bg-[#182f4b] text-left">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
                <Image
                  src={doc.thumb}
                  alt={`${doc.title} IFU cover`}
                  fill
                  sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover object-top"
                />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-300">
                  <FileText size={14} aria-hidden />
                  <span>IFU · PDF · {doc.pages} pages</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[#E8DCC8]">{doc.title}</h2>
                <p className="text-sm text-[#E8DCC8]/85 !text-left">{doc.desc}</p>
                {/* A real link, so the browser opens the PDF itself in a new tab. Only the button reacts to hover. */}
                <a
                  href={doc.file}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hide"
                  aria-label={`View ${doc.title} IFU (PDF, opens in a new tab)`}
                  className="mt-auto inline-flex w-fit items-center gap-2 rounded-full border border-[#E8DCC8]/25 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E8DCC8] transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#0052cc] hover:to-[#00d4ff] hover:text-white"
                >
                  View IFU <ExternalLink size={13} aria-hidden />
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {locked && (
          <motion.div
            className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {/* Backdrop: clicks here do nothing, the form must be submitted */}
            <div aria-hidden className="absolute inset-0 bg-[#01030a]/80 backdrop-blur-md" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ifu-title"
              data-lenis-prevent
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[520px] max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E8DCC8]/15 bg-[#182f4b] p-6 sm:p-8 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.85)]"
            >
              <p className="text-[11px] font-bold uppercase tracking-widest text-sky-300">Instructions for Use</p>
              <h2 id="ifu-title" className="mt-2 text-2xl sm:text-3xl font-black uppercase leading-tight text-[#E8DCC8]">
                IFUs for Thermoforming Sheets
              </h2>
              <p className="mt-2 text-sm text-[#E8DCC8]/85 !text-left">
                Please fill in your details to view the IFU documents.
              </p>

              <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
                <div aria-hidden className="absolute -left-[9999px]">
                  <label>
                    Company website
                    <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                {field("name", "Name", { type: "text", autoComplete: "name", placeholder: "Your full name" }, firstField)}
                {field("email", "Email Address", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
                {field("phone", "Contact Number", { type: "tel", autoComplete: "tel", placeholder: "+91 98765 43210" })}
                {field("country", "Country", { type: "text", autoComplete: "country-name", placeholder: "Country" })}

                {formError && (
                  <p role="alert" className="text-sm text-red-300 !text-left">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={pending}
                  className="w-full rounded-lg bg-gradient-to-r from-[#0052cc] via-[#0088ff] to-[#00d4ff] px-6 py-4 text-sm font-bold uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  {pending ? "Submitting…" : "Submit"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
