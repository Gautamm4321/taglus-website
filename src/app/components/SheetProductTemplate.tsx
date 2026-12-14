"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  ChevronDown, 
  Plus, 
  Minus,
  Users,
} from "lucide-react";
import { SheetProduct } from "../data/sheetsData";

export default function SheetProductTemplate({ product }: { product: SheetProduct }) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  const audience = product.audience ?? [];
  const hasProperties = product.propertiesList.length > 0;
  const dims = product.sizes ? [...product.sizes.roundDimensions, ...product.sizes.squareDimensions] : [];
  const thicknesses = product.sizes?.thicknesses ?? [];

  // Grid columns follow the number of cards so 3 cards never leave an empty 4th slot
  const featureCols = product.features.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  const audienceCols =
    audience.length === 4 ? "lg:grid-cols-4" : audience.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3";

  return (
    <article className="w-full select-none pt-28 sm:pt-36 pb-28">
      {/* ================= 1. HERO SECTION ================= */}
      <section className="relative px-4 sm:px-8 max-w-7xl mx-auto mb-10 md:mb-28">
        <div className="absolute top-1/4 left-1/3 w-[850px] h-[500px] bg-sky-500/10 blur-[160px] hidden pointer-events-none -z-10" />

        <div className="animate-fade-up grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-12 lg:gap-14 items-center">
          {/* Left Text Body */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-[#E8DCC8]/25 text-sky-300 text-xs font-semibold tracking-widest uppercase backdrop-blur-md">
              <Sparkles size={14} className="text-sky-400" />
              <span>{product.category}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#E8DCC8]">
              {product.name}
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-sky-300/90 leading-snug !text-left hyphens-none [text-wrap:balance] max-w-xl">
              {product.tagline}
            </p>

            <p className="text-base sm:text-lg text-[#E8DCC8] font-normal leading-relaxed">
              {product.overview}
            </p>

            {/* CTAs */}
            <div className="pt-4 flex flex-wrap items-center gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#0052cc] via-[#0088ff] to-[#00d4ff] hover:opacity-95 text-white font-bold text-xs uppercase tracking-widest transition shadow-lg shadow-sky-500/25"
              >
                <span>Request Sample Kit</span>
                <ArrowRight size={14} />
              </Link>
              {hasProperties && (
                <Link
                  href="#specs"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#E8DCC8]/30 hover:border-sky-400 bg-white/[0.03] text-[#E8DCC8] hover:text-white font-semibold text-xs uppercase tracking-widest transition"
                >
                  <span>Technical Properties</span>
                  <ChevronDown size={14} className="text-sky-400" />
                </Link>
              )}
            </div>
          </div>

          {/* Right Product Image (Expanded Size, Hover Blocked) */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <div className="animate-float relative w-full max-w-[580px] lg:max-w-[640px] aspect-[3/2] md:aspect-square flex items-center justify-center">
              <Image
                src={product.imagePath}
                alt={product.name}
                fill
                sizes="(min-width: 1024px) 640px, 100vw"
                priority
                className="object-contain pointer-events-none select-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. KEY FEATURES (4 TILES) ================= */}
      <section className="px-4 sm:px-8 max-w-7xl mx-auto mb-14 md:mb-28">
        <h2 className="sr-only">Key features of {product.name}</h2>
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${featureCols} gap-3 md:gap-6`}>
          {product.features.map((feat, idx) => (
            <div
              key={idx}
              className="p-4 md:p-6 rounded-2xl md:rounded-3xl bg-[#182f4b]/80 border border-[#E8DCC8]/20 flex flex-col justify-start hover:border-sky-400/50 transition-all duration-300"
            >
              <div>
                <span className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400 font-mono text-xs font-bold mb-2.5 md:mb-4">
                  0{idx + 1}
                </span>
                <h3 className="text-base sm:text-lg font-bold uppercase tracking-tight leading-snug text-[#E8DCC8] mb-2">
                  {feat.title}
                </h3>
                <p className="text-sm sm:text-[15px] font-normal leading-relaxed text-left hyphens-none text-[#E8DCC8]">
                  {feat.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= 2.5 WHO IT'S FOR (only when the CMS has audience cards) ================= */}
      {audience.length > 0 && (
        <section className="px-4 sm:px-8 max-w-7xl mx-auto mb-20 sm:mb-28">
          <div className="mb-10">
            <span className="text-xs sm:text-sm font-mono uppercase tracking-widest text-sky-400 font-semibold block mb-2">
              Who It&apos;s For
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-[#E8DCC8]">
              Built For Your Workflow
            </h2>
          </div>
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${audienceCols} gap-3 sm:gap-6`}>
            {audience.map((item, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#182f4b]/80 border border-[#E8DCC8]/20 hover:border-sky-400/50 transition-all duration-300"
              >
                <span className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400 mb-4">
                  <Users size={18} />
                </span>
                <h3 className="text-base sm:text-lg font-bold uppercase tracking-tight leading-snug text-[#E8DCC8] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-[15px] font-normal leading-relaxed text-left hyphens-none text-[#E8DCC8]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= 3. MECHANICAL PROPERTIES (NO BOX, CLEAN LAYOUT) ================= */}
      {hasProperties && (
      <section id="specs" className="scroll-mt-28 px-4 sm:px-8 max-w-7xl mx-auto mb-24 sm:mb-32">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Description Column */}
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs sm:text-sm font-mono uppercase tracking-widest text-sky-400 font-semibold block">
              {product.testingNote ? "Standardized Evaluation" : "Specifications"}
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-[#E8DCC8]">
              {product.testingNote ? <>Mechanical &amp; Optical Properties</> : "Technical Properties"}
            </h2>
            <p className="text-sm sm:text-base text-[#E8DCC8] font-normal leading-relaxed pt-1">
              {product.propertiesIntro}
            </p>
            {product.testingNote && (
              <div className="pt-2 flex items-center gap-2.5 text-xs text-sky-300 font-medium">
                <ShieldCheck size={18} className="text-sky-400 shrink-0" />
                <span>{product.testingNote}</span>
              </div>
            )}
          </div>

          {/* Right Specs List (No Cards, Sleek Dividers) */}
          <div className="lg:col-span-6 divide-y divide-[#E8DCC8]/15 border-y border-[#E8DCC8]/15">
            {product.propertiesList.map((prop, idx) => (
              <div
                key={idx}
                className="py-4 sm:py-5 flex items-center justify-between gap-4"
              >
                <span className="text-sm sm:text-base font-semibold text-[#E8DCC8]">
                  {prop.label}
                </span>
                <span className="text-sm sm:text-base font-mono text-sky-300 font-medium text-right">
                  {prop.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ================= 3.5 SIZES COMPACT BOX ================= */}
      {product.sizes && (
        <section className="px-4 sm:px-8 max-w-2xl mx-auto mb-20 sm:mb-24">
          <div className="rounded-2xl border border-[#E8DCC8]/20 bg-[#182f4b]/90 overflow-hidden shadow-2xl">
            {/* Header Strip */}
            <div className="py-3.5 px-6 bg-white/[0.03] border-b border-[#E8DCC8]/15 flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-[#E8DCC8] font-bold">
                Sizes &amp; Thickness Specifications
              </span>
              <span className="text-[10px] font-mono text-sky-400 uppercase tracking-wider">
                Medical Standard
              </span>
            </div>

            {/* Compact 2-Column Split */}
            <div className={`p-6 sm:p-8 grid ${dims.length > 0 && thicknesses.length > 0 ? "grid-cols-2" : "grid-cols-1"} gap-8 items-start`}>
              {/* Left: Dimensions */}
              {dims.length > 0 && (
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#E8DCC8] mb-4 pb-2 border-b border-[#E8DCC8]/10">
                  Dimensions
                </p>
                <div className="space-y-3 font-mono text-sm sm:text-base text-[#E8DCC8]">
                  {product.sizes.roundDimensions.map((dim, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <span className="text-sky-400 text-base">⌀</span>
                      <span>{dim}</span>
                    </div>
                  ))}
                  {product.sizes.squareDimensions.map((dim, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 pt-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-sky-400 inline-block" />
                      <span>{dim}</span>
                    </div>
                  ))}
                </div>
              </div>

              )}

              {/* Right: Thickness */}
              {thicknesses.length > 0 && (
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#E8DCC8] mb-4 pb-2 border-b border-[#E8DCC8]/10">
                  Thickness (mm)
                </p>
                <div className="space-y-2.5 font-mono text-sm sm:text-base text-sky-300 font-semibold">
                  {product.sizes.thicknesses.map((th, idx) => (
                    <div key={idx} className="pb-1 border-b border-white/[0.04] last:border-none">
                      {th}
                    </div>
                  ))}
                </div>
              </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ================= 4. FAQ SECTION (ARTISUN STYLE HORIZONTAL DIVIDERS) ================= */}
      <section className="px-4 sm:px-8 max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-xs sm:text-sm font-mono uppercase tracking-widest text-sky-400 font-semibold block mb-2">
            FAQ
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-[#E8DCC8]">
            Have Any Question?
          </h2>
        </div>

        {/* Accordion Container with Clean Lines */}
        <div className="w-full divide-y divide-[#E8DCC8]/20 border-y border-[#E8DCC8]/20">
          {product.faqs.map((faq, index) => {
            const isOpen = openFaqIndex === index;
            return (
              <div key={index} className="transition-colors">
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full py-5 sm:py-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-base sm:text-lg font-medium text-[#E8DCC8]">
                    {faq.question}
                  </span>
                  <div className="text-[#E8DCC8] shrink-0 ml-2">
                    {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                  </div>
                </button>

                {isOpen && (
                  <div className="pb-6 sm:pb-7 pr-8 text-base sm:text-lg text-[#E8DCC8] font-normal leading-relaxed animate-in fade-in duration-300">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </article>
  );
}