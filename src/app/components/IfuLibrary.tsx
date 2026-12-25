"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, FileText, X } from "lucide-react";
import { requestIfu } from "../actions/ifuActions";
import { COUNTRIES } from "../lib/countries";
import { IFU_LANGUAGES, IFU_TERMS, IFU_TERMS_FOOTER, IFU_USER_TYPES, type IfuDoc } from "../lib/ifu";

const REMEMBER_KEY = "taglus-ifu-email";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Remembered = { email: string; optIn: boolean };

function readRemembered(): Remembered | null {
  try {
    const raw = localStorage.getItem(REMEMBER_KEY);
    return raw ? (JSON.parse(raw) as Remembered) : null;
  } catch {
    return null;
  }
}

function saveRemembered(value: Remembered) {
  try {
    localStorage.setItem(REMEMBER_KEY, JSON.stringify(value));
  } catch {
    /* storage blocked: the email pop-up simply shows again next time */
  }
}

/** Opens the PDF in a new tab straight from the click, so browsers never block it. */
function openPdf(file: string) {
  const a = document.createElement("a");
  a.href = file;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const fieldClass =
  "w-full rounded-lg border border-[#E8DCC8]/35 bg-[#182f4b] px-4 py-3 text-sm sm:text-base text-[#E8DCC8] outline-none transition-colors focus:border-sky-400 aria-[invalid=true]:border-red-400";
const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E8DCC8]/80";

/**
 * IFU page, following the client's reference (ifu.merillife.com):
 * 1. Entry form as soon as the page opens: Terms of Use + Country, Language and user type. It can't be
 *    closed until it is accepted.
 * 2. Opening an IFU asks for an email address (Skip is allowed). "Remember me" stops the pop-up on this
 *    browser; the remembered email is still recorded for each download.
 */
export default function IfuLibrary({ docs }: { docs: IfuDoc[] }) {
  // Entry form
  const [entered, setEntered] = useState(false);
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState<string>(IFU_LANGUAGES[0]);
  const [userType, setUserType] = useState("");
  const [entryTried, setEntryTried] = useState(false);
  const firstSelect = useRef<HTMLSelectElement>(null);

  // Email pop-up
  const [emailFor, setEmailFor] = useState<IfuDoc | null>(null);
  const [email, setEmail] = useState("");
  const [optIn, setOptIn] = useState(false);
  const [remember, setRemember] = useState(false);
  const [emailError, setEmailError] = useState("");
  const emailField = useRef<HTMLInputElement>(null);

  const modalOpen = !entered || !!emailFor;

  // Lock page scroll while a pop-up is open
  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.taglusLenis?.stop();
    const t = setTimeout(() => (entered ? emailField.current : firstSelect.current)?.focus(), 350);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.taglusLenis?.start();
      clearTimeout(t);
    };
  }, [modalOpen, entered]);

  // Esc closes the email pop-up only (the entry form must be accepted)
  useEffect(() => {
    if (!emailFor) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setEmailFor(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [emailFor]);

  function record(doc: IfuDoc, addr: string, wantsUpdates: boolean) {
    const fd = new FormData();
    fd.set("email", addr);
    fd.set("doc", doc.slug);
    fd.set("country", country);
    fd.set("language", language);
    fd.set("userType", userType);
    fd.set("optIn", String(wantsUpdates));
    requestIfu(fd).catch(() => {
      /* the PDF is already open; nothing else to do */
    });
  }

  function onEnter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEntryTried(true);
    if (country && language && userType) setEntered(true);
  }

  function onView(doc: IfuDoc) {
    const saved = readRemembered();
    if (saved && EMAIL_RE.test(saved.email)) {
      openPdf(doc.file);
      record(doc, saved.email, saved.optIn);
      return;
    }
    setEmailError("");
    setEmailFor(doc);
  }

  function onEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!emailFor) return;
    const addr = email.trim().toLowerCase();
    if (!EMAIL_RE.test(addr)) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    openPdf(emailFor.file);
    record(emailFor, addr, optIn);
    if (remember) saveRemembered({ email: addr, optIn });
    setEmailFor(null);
  }

  function onSkip() {
    if (!emailFor) return;
    openPdf(emailFor.file);
    setEmailFor(null);
  }

  const missing = (v: string) => entryTried && !v;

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
                <button
                  type="button"
                  onClick={() => onView(doc)}
                  data-cursor="hide"
                  aria-label={`View ${doc.title} IFU (PDF, opens in a new tab)`}
                  className="mt-auto inline-flex w-fit items-center gap-2 rounded-full border border-[#E8DCC8]/25 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E8DCC8] transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#0052cc] hover:to-[#00d4ff] hover:text-white"
                >
                  View IFU <ExternalLink size={13} aria-hidden />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {/* Backdrop: closes the email pop-up; does nothing while the entry form is up */}
            <div
              aria-hidden
              onClick={() => entered && setEmailFor(null)}
              className="absolute inset-0 bg-[#01030a]/80 backdrop-blur-md"
            />

            {!entered ? (
              /* ============ 1. ENTRY FORM: Terms of Use + Country / Language / Choose One ============ */
              <motion.div
                key="entry"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ifu-entry-title"
                data-lenis-prevent
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex w-full max-w-[680px] max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-[#E8DCC8]/15 bg-[#182f4b] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.85)]"
              >
                <div className="px-6 pt-6 sm:px-8 sm:pt-8">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-sky-300">e-IFU · Instructions for Use</p>
                  <h2 id="ifu-entry-title" className="mt-2 text-2xl sm:text-3xl font-black uppercase leading-tight text-[#E8DCC8]">
                    Terms of Use
                  </h2>
                </div>

                {/* Terms text scrolls on its own so the form stays visible */}
                <div className="mx-6 mt-4 min-h-[120px] flex-1 overflow-y-auto rounded-xl border border-[#E8DCC8]/15 bg-white/[0.03] px-4 py-4 sm:mx-8 sm:px-5">
                  {IFU_TERMS.map((block, i) => (
                    <div key={i} className={i ? "mt-4" : ""}>
                      {block.heading && (
                        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#E8DCC8]">{block.heading}</p>
                      )}
                      <div className="space-y-2.5">
                        {block.paragraphs.map((p) => (
                          <p key={p.slice(0, 40)} className="text-[13px] sm:text-sm leading-relaxed text-[#E8DCC8]/85 !text-left">
                            {p}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="mt-4 text-[11px] text-[#E8DCC8]/60 !text-left">{IFU_TERMS_FOOTER}</p>
                </div>

                <form onSubmit={onEnter} noValidate className="grid gap-4 px-6 pb-6 pt-5 sm:grid-cols-3 sm:px-8 sm:pb-8">
                  <div>
                    <label htmlFor="ifu-country" className={labelClass}>Country</label>
                    <select
                      ref={firstSelect}
                      id="ifu-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      aria-invalid={missing(country)}
                      className={fieldClass}
                    >
                      <option value="">Select country</option>
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ifu-language" className={labelClass}>Language</label>
                    <select id="ifu-language" value={language} onChange={(e) => setLanguage(e.target.value)} className={fieldClass}>
                      {IFU_LANGUAGES.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ifu-type" className={labelClass}>Choose One</label>
                    <select
                      id="ifu-type"
                      value={userType}
                      onChange={(e) => setUserType(e.target.value)}
                      aria-invalid={missing(userType)}
                      className={fieldClass}
                    >
                      <option value="">Select</option>
                      {IFU_USER_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  {entryTried && (!country || !userType) && (
                    <p role="alert" className="sm:col-span-3 text-sm text-red-300 !text-left">
                      Please select your country and choose one option to continue.
                    </p>
                  )}

                  <button
                    type="submit"
                    className="sm:col-span-3 w-full rounded-lg bg-gradient-to-r from-[#0052cc] via-[#0088ff] to-[#00d4ff] px-6 py-4 text-sm font-bold uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-95"
                  >
                    I Agree &amp; Continue
                  </button>
                </form>
              </motion.div>
            ) : (
              emailFor && (
                /* ============ 2. EMAIL POP-UP when opening an IFU ============ */
                <motion.div
                  key="email"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="ifu-email-title"
                  data-lenis-prevent
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-full max-w-[600px] max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E8DCC8]/15 bg-[#182f4b] p-6 sm:p-8 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.85)]"
                >
                  <button
                    type="button"
                    onClick={() => setEmailFor(null)}
                    aria-label="Close"
                    className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#E8DCC8] transition-colors hover:text-sky-300"
                  >
                    <X size={20} />
                  </button>

                  <h2 id="ifu-email-title" className="pr-8 text-lg sm:text-xl font-black uppercase text-[#E8DCC8]">
                    {emailFor.title} IFU
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#E8DCC8]/85 !text-left">
                    We will use your email address to comply with our legal obligation to inform you of any updates or corrective
                    actions relating to any electronic instructions for use (&ldquo;e-IFU&rdquo;) you download. By not entering your
                    email address, you are opting out of receiving updates or corrective actions.
                  </p>

                  <form onSubmit={onEmailSubmit} noValidate className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="ifu-email" className={labelClass}>
                        Email Address <span className="text-red-400">*</span>
                      </label>
                      <input
                        ref={emailField}
                        id="ifu-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={!!emailError}
                        aria-describedby={emailError ? "ifu-email-err" : undefined}
                        placeholder="you@example.com"
                        className={fieldClass}
                      />
                      {emailError && (
                        <p id="ifu-email-err" role="alert" className="mt-1 text-xs text-red-300 !text-left">
                          {emailError}
                        </p>
                      )}
                    </div>

                    <label className="flex items-center gap-3 text-sm text-[#E8DCC8]">
                      <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="h-4 w-4 accent-sky-400" />
                      Opt-in for notification
                    </label>
                    <label className="flex items-center gap-3 text-sm text-[#E8DCC8]">
                      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-sky-400" />
                      Remember me
                    </label>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={onSkip}
                        className="rounded-lg border border-[#E8DCC8]/30 px-6 py-3 text-sm font-bold uppercase tracking-wider text-[#E8DCC8] transition-colors hover:border-sky-400"
                      >
                        Skip
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-gradient-to-r from-[#0052cc] via-[#0088ff] to-[#00d4ff] px-6 py-3 text-sm font-bold uppercase tracking-wider text-white transition-opacity hover:opacity-95"
                      >
                        Submit
                      </button>
                    </div>
                  </form>
                </motion.div>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
