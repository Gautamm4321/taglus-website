/**
 * Instructions-for-use PDFs shown on /ifu (Resources → IFUs for Thermoforming Sheets).
 * To add or update a PDF: put it in public/ifu/, a first-page preview in public/ifu/thumbs/, and edit one line here.
 * Use a new file name for an updated PDF (e.g. -v4) so browsers don't keep showing the old one.
 */
export type IfuDoc = {
  slug: string;
  title: string;
  desc: string;
  file: string;
  thumb: string;
  pages: number;
};

export const IFU_DOCS: IfuDoc[] = [
  { slug: "taglus-premium", title: "Taglus Premium", desc: "Aligner and retainer sheet with enhanced aesthetics", file: "/ifu/taglus-premium-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-premium-v3.webp", pages: 6 },
  { slug: "taglus-ultra", title: "Taglus Ultra", desc: "High-force aligner sheet", file: "/ifu/taglus-ultra-ifu.pdf", thumb: "/ifu/thumbs/taglus-ultra.webp", pages: 6 },
  { slug: "taglus-pu-flex", title: "Taglus PU Flex", desc: "Flexible, strong polyurethane aligner sheet", file: "/ifu/taglus-pu-flex-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-pu-flex-v3.webp", pages: 6 },
  { slug: "taglus-standard", title: "Taglus Standard", desc: "High-clarity aligner and retainer sheet", file: "/ifu/taglus-standard-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-standard-v3.webp", pages: 5 },
  { slug: "taglus-tuff", title: "Taglus TUFF", desc: "Thinnest, ultra-comfortable retainer sheet", file: "/ifu/taglus-tuff-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-tuff-v3.webp", pages: 5 },
  { slug: "taglus-hard-and-soft", title: "Taglus Hard & Soft", desc: "Bilayer sheet: rigid outside, soft inside", file: "/ifu/taglus-hard-and-soft-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-hard-and-soft-v3.webp", pages: 6 },
  { slug: "taglus-smiles", title: "Taglus Smiles", desc: "Shaded sheets for pontics and interims", file: "/ifu/taglus-smiles-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-smiles-v3.webp", pages: 6 },
];
