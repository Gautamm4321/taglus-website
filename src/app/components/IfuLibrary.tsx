"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Download, Eye, FileText, Share2, X } from "lucide-react";
import { requestIfu } from "../actions/ifuActions";
import { COUNTRIES } from "../lib/countries";
import { IFU_DATE, IFU_LANGUAGES, IFU_TERMS, IFU_TERMS_FOOTER, IFU_USER_TYPES, IFU_VERSION, type IfuCategory, type IfuDoc } from "../lib/ifu";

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

/** Opens (or downloads) the PDF straight from the click, so browsers never block it. */
function openPdf(file: string, download = false) {
  const a = document.createElement("a");
  a.href = file;
  if (download) a.download = file.split("/").pop() ?? "";
  else {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const fieldClass =
  "w-full rounded-lg border border-[#1e3a7e]/15 bg-white px-4 py-3.5 text-sm sm:text-base text-[#1e3a7e] outline-none transition-colors focus:border-sky-500 aria-[invalid=true]:border-red-500";
const darkFieldClass =
  "w-full rounded-lg border border-[#E8DCC8]/35 bg-[#182f4b] px-4 py-3 text-sm sm:text-base text-[#E8DCC8] outline-none transition-colors focus:border-sky-400 aria-[invalid=true]:border-red-400";
const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E8DCC8]/80";
const actionClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#E8DCC8]/25 px-5 py-3 text-sm font-bold uppercase tracking-wider text-[#E8DCC8] transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#0052cc] hover:to-[#00d4ff] hover:text-white";

type Action = "view" | "download";

/**
 * IFU page, following the client's references:
 * 1. Device categories on the page, with the "Welcome to E-IFU" pop-up on top: Country, Language and user
 *    type (all chosen by the visitor) plus the Terms of Use. It can't be closed until it is accepted.
 * 2. Category -> its IFUs -> one IFU with date, version, View / Share / Print & Download.
 * 3. View and Download ask for an email address (Skip is allowed). "Remember me" stops the pop-up on this
 *    browser; the remembered email is still recorded each time.
 */
export default function IfuLibrary({ categories }: { categories: IfuCategory[] }) {
  // Where the visitor is
  const [category, setCategory] = useState<IfuCategory | null>(null);
  const [selected, setSelected] = useState<IfuDoc | null>(null);
  const [shareNote, setShareNote] = useState("");
  const detail = useRef<HTMLDivElement>(null);

  // Bring an opened IFU into view (the page heading would otherwise push it below the fold)
  useEffect(() => {
    const el = detail.current;
    if (!selected || !el) return;
    if (window.taglusLenis) window.taglusLenis.scrollTo(el, { offset: -150 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 150, behavior: "smooth" });
  }, [selected]);

  // Entry form
  const [entered, setEntered] = useState(false);
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState("");
  const [userType, setUserType] = useState("");
  const [entryTried, setEntryTried] = useState(false);
  const firstSelect = useRef<HTMLSelectElement>(null);

  // Email pop-up
  const [emailFor, setEmailFor] = useState<IfuDoc | null>(null);
  const [action, setAction] = useState<Action>("view");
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

  function onOpen(doc: IfuDoc, what: Action) {
    const saved = readRemembered();
    if (saved && EMAIL_RE.test(saved.email)) {
      openPdf(doc.file, what === "download");
      record(doc, saved.email, saved.optIn);
      return;
    }
    setAction(what);
    setEmailError("");
    setEmailFor(doc);
  }

  async function onShare(doc: IfuDoc) {
    const url = new URL(doc.file, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: `${doc.title} IFU`, url });
      else {
        await navigator.clipboard.writeText(url);
        setShareNote("Link copied");
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") setShareNote(url);
    }
  }

  function show(cat: IfuCategory | null, doc: IfuDoc | null) {
    setCategory(cat);
    setSelected(doc);
    setShareNote("");
  }

  function onEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!emailFor) return;
    const addr = email.trim().toLowerCase();
    if (!EMAIL_RE.test(addr)) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    openPdf(emailFor.file, action === "download");
    record(emailFor, addr, optIn);
    if (remember) saveRemembered({ email: addr, optIn });
    setEmailFor(null);
  }

  function onSkip() {
    if (!emailFor) return;
    openPdf(emailFor.file, action === "download");
    setEmailFor(null);
  }

  const missing = (v: string) => entryTried && !v;

  return (
    <>
      {category && (
        <nav aria-label="IFU breadcrumb" className={`mb-6 flex flex-wrap items-center gap-2 text-sm text-[#E8DCC8]/80 ${selected ? "mx-auto max-w-4xl" : ""}`}>
          <button type="button" data-cursor="hide" onClick={() => show(selected ? category : null, null)} className="inline-flex items-center gap-2 hover:text-sky-300">
            <ArrowLeft size={15} aria-hidden /> Back
          </button>
          <span aria-hidden>·</span>
          <button type="button" data-cursor="hide" onClick={() => show(null, null)} className="hover:text-sky-300">Categories</button>
          <span aria-hidden>›</span>
          <button type="button" data-cursor="hide" onClick={() => show(category, null)} className="hover:text-sky-300">{category.title}</button>
          {selected && (
            <>
              <span aria-hidden>›</span>
              <span className="text-[#E8DCC8]">{selected.title} IFU</span>
            </>
          )}
        </nav>
      )}

      {!category ? (
        /* ---------- Device categories: one full-width section each ---------- */
        <ul className="space-y-6">
          {categories.map((cat) => (
            <li key={cat.slug}>
              <button
                type="button"
                data-cursor="hide"
                onClick={() => show(cat, null)}
                className="group grid w-full overflow-hidden rounded-3xl border border-[#E8DCC8]/15 bg-white/[0.03] text-left transition-colors hover:border-sky-400 md:grid-cols-2"
              >
                <span className="relative block aspect-[3/2] w-full overflow-hidden md:aspect-auto md:min-h-[380px]">
                  <Image
                    src={cat.image}
                    alt=""
                    fill
                    sizes="(min-width: 1152px) 576px, (min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </span>
                <span className="flex flex-col justify-center gap-5 p-6 sm:p-10">
                  <span className="text-xs font-bold uppercase tracking-widest text-sky-300">{cat.docs.length} IFUs</span>
                  <span className="text-2xl sm:text-4xl font-black uppercase leading-tight tracking-tight text-[#E8DCC8]">{cat.title}</span>
                  <span className="text-sm sm:text-base leading-relaxed text-[#E8DCC8]/80">{cat.desc}</span>
                  <span className="flex flex-wrap gap-2">
                    {cat.docs.map((d) => (
                      <span key={d.slug} className="rounded-full border border-[#E8DCC8]/20 px-3 py-1.5 text-xs font-semibold text-[#E8DCC8]/90">
                        {d.title}
                      </span>
                    ))}
                  </span>
                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[#0052cc] via-[#0088ff] to-[#00d4ff] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white">
                    View IFUs <ArrowRight size={14} aria-hidden />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : selected ? (
        /* ---------- One IFU: cover, details and actions ---------- */
        <div ref={detail} className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-[#E8DCC8]/15 bg-white/[0.03] md:grid-cols-[320px_1fr]">
          <div className="relative aspect-[497/702] w-full max-h-[420px] overflow-hidden bg-white md:aspect-auto md:max-h-none md:min-h-[450px]">
            <Image
              src={selected.thumb}
              alt={`${selected.title} IFU cover`}
              fill
              sizes="(min-width: 768px) 320px, 100vw"
              className="object-cover object-top"
            />
          </div>

          <div className="flex flex-col justify-center p-6 sm:p-8">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-300 !text-left">
              <FileText size={14} aria-hidden /> Instructions for Use
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-black uppercase leading-tight tracking-tight text-[#E8DCC8]">{selected.title}</h2>
            <p className="mt-3 text-sm sm:text-base text-[#E8DCC8]/80 !text-left">{selected.desc}</p>

            <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#E8DCC8]/15 bg-[#E8DCC8]/15">
              {[
                { label: "Issue date", value: IFU_DATE },
                { label: "Pages", value: String(selected.pages) },
                { label: "Language", value: language },
              ].map((m) => (
                <div key={m.label} className="bg-[#1c3350] px-4 py-3">
                  <dt className="text-[11px] font-bold uppercase tracking-widest text-[#E8DCC8]/55">{m.label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#E8DCC8]">{m.value}</dd>
                </div>
              ))}
              <div className="bg-[#1c3350] px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-widest text-[#E8DCC8]/55">
                  <label htmlFor="ifu-version">Version</label>
                </dt>
                <dd className="mt-1">
                  <select id="ifu-version" defaultValue={IFU_VERSION} className="w-full bg-[#1c3350] text-sm font-semibold text-[#E8DCC8] outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
                    <option value={IFU_VERSION}>{IFU_VERSION}</option>
                  </select>
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                data-cursor="hide"
                onClick={() => onOpen(selected, "view")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0052cc] via-[#0088ff] to-[#00d4ff] px-6 py-4 text-sm font-bold uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-95"
              >
                <Eye size={17} aria-hidden /> View IFU
              </button>
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" data-cursor="hide" onClick={() => onOpen(selected, "download")} className={actionClass}>
                  <Download size={16} aria-hidden /> Print &amp; Download
                </button>
                <button type="button" data-cursor="hide" onClick={() => onShare(selected)} className={actionClass}>
                  <Share2 size={16} aria-hidden /> Share
                </button>
              </div>
              {shareNote && <p role="status" className="break-all text-sm text-sky-300 !text-left">{shareNote}</p>}
            </div>
          </div>
        </div>
      ) : (
        /* ---------- IFUs in the chosen category ---------- */
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {category.docs.map((doc) => (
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
                  onClick={() => show(category, doc)}
                  data-cursor="hide"
                  aria-label={`View ${doc.title} IFU`}
                  className="mt-auto inline-flex w-fit items-center gap-2 rounded-full border border-[#E8DCC8]/25 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E8DCC8] transition-colors hover:border-transparent hover:bg-gradient-to-r hover:from-[#0052cc] hover:to-[#00d4ff] hover:text-white"
                >
                  View IFU <ArrowRight size={13} aria-hidden />
                </button>
              </div>
            </div>
          </li>
          ))}
        </ul>
      )}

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
                className="relative w-full max-w-[640px] max-h-[92vh] overflow-y-auto rounded-2xl bg-[#e0f2fe] px-5 py-7 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.85)] sm:px-12 sm:py-9"
              >
                <h2 id="ifu-entry-title" className="!text-center text-2xl sm:text-3xl font-bold text-[#1e3a7e]">Welcome to E-IFU</h2>
                <p className="mt-2 !text-center text-base sm:text-lg text-[#1e3a7e]/60">To Continue please fill in the details</p>

                <form onSubmit={onEnter} noValidate className="mt-6 space-y-4">
                  <select
                    ref={firstSelect}
                    aria-label="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    aria-invalid={missing(country)}
                    className={fieldClass}
                  >
                    <option value="">Select Country</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)} aria-invalid={missing(language)} className={fieldClass}>
                    <option value="">Choose Language</option>
                    {IFU_LANGUAGES.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <select aria-label="Choose One" value={userType} onChange={(e) => setUserType(e.target.value)} aria-invalid={missing(userType)} className={fieldClass}>
                    <option value="">Choose One</option>
                    {IFU_USER_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>

                  <div tabIndex={0} aria-label="Terms of Use" className="h-32 overflow-y-auto rounded-lg border border-[#1e3a7e]/15 bg-white px-4 py-3">
                    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#1e3a7e] !text-left">Terms of Use</p>
                    {IFU_TERMS.map((block, i) => (
                      <div key={i} className={i ? "mt-3" : ""}>
                        {block.heading && <p className="mb-1 text-xs font-bold uppercase text-[#1e3a7e] !text-left">{block.heading}</p>}
                        <div className="space-y-2">
                          {block.paragraphs.map((p) => (
                            <p key={p.slice(0, 40)} className="text-xs leading-relaxed text-[#1e3a7e]/80 !text-left">{p}</p>
                          ))}
                        </div>
                      </div>
                    ))}
                    <p className="mt-3 text-[11px] text-[#1e3a7e]/60 !text-left">{IFU_TERMS_FOOTER}</p>
                  </div>

                  {entryTried && (!country || !language || !userType) && (
                    <p role="alert" className="!text-center text-sm text-red-600">Please fill in all three fields to continue.</p>
                  )}

                  <p className="!text-center text-xs text-[#1e3a7e]/70">By continuing you agree to the Terms of Use.</p>
                  <button
                    type="submit"
                    data-cursor="hide"
                    aria-label="I agree and continue"
                    className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#1e3a7e] text-white transition-colors hover:bg-[#0052cc]"
                  >
                    <ArrowRight size={28} aria-hidden />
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
                        className={darkFieldClass}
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
