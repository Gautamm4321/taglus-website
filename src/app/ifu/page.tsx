import type { Metadata } from "next";
import Header from "../components/header";
import Footer from "../components/Footer";
import IfuLibrary from "../components/IfuLibrary";
import { IFU_CATEGORIES } from "../lib/ifu";

export const metadata: Metadata = {
  title: "IFUs for Thermoforming Sheets",
  description:
    "Instructions for Use (IFU) PDFs for Taglus thermoforming sheets: Premium, PU Flex, Standard, TUFF, Hard & Soft and Smiles.",
  alternates: { canonical: "/ifu" },
  openGraph: { url: "/ifu" },
};

export default function IfuPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#182f4b] text-[#E8DCC8] overflow-x-hidden">
      <Header />
      <main id="main-content" className="flex-1 w-full">
        <section className="relative overflow-hidden">
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-28 sm:pt-36 pb-10 sm:pb-12 animate-fade-up">
            <p className="text-xs sm:text-sm font-mono uppercase tracking-widest text-sky-400 font-semibold">Resources</p>
            <h1 className="mt-3 text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-normal [word-spacing:0.12em] leading-[1.05] text-[#E8DCC8]">
              IFUs for{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-sky-400 to-indigo-300">Thermoforming Sheets</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#E8DCC8]/85 max-w-2xl text-left">
              Instructions for Use for every Taglus thermoforming sheet: description, intended purpose, thermoforming
              guidance and precautions.
            </p>
          </div>
        </section>

        <section aria-label="IFU documents" data-no-reveal className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
          <IfuLibrary categories={IFU_CATEGORIES} />
        </section>
      </main>
      <Footer />
    </div>
  );
}
