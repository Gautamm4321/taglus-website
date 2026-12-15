/**
 * Instructions-for-use PDFs shown on /ifu (Resources → IFUs for Thermoforming Sheets).
 * To add a PDF: put it in public/ifu/, a first-page preview in public/ifu/thumbs/, and add one line here.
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
  { slug: "taglus-premium", title: "Taglus Premium", desc: "Aligner and retainer sheet with enhanced aesthetics", file: "/ifu/taglus-premium-ifu.pdf", thumb: "/ifu/thumbs/taglus-premium.webp", pages: 4 },
  { slug: "taglus-ultra", title: "Taglus Ultra", desc: "High-force aligner sheet", file: "/ifu/taglus-ultra-ifu.pdf", thumb: "/ifu/thumbs/taglus-ultra.webp", pages: 6 },
  { slug: "taglus-pu-flex", title: "Taglus PU Flex", desc: "Flexible, strong polyurethane aligner sheet", file: "/ifu/taglus-pu-flex-ifu.pdf", thumb: "/ifu/thumbs/taglus-pu-flex.webp", pages: 4 },
  { slug: "taglus-standard", title: "Taglus Standard", desc: "High-clarity aligner and retainer sheet", file: "/ifu/taglus-standard-ifu.pdf", thumb: "/ifu/thumbs/taglus-standard.webp", pages: 4 },
  { slug: "taglus-tuff", title: "Taglus TUFF", desc: "Thinnest, ultra-comfortable retainer sheet", file: "/ifu/taglus-tuff-ifu.pdf", thumb: "/ifu/thumbs/taglus-tuff.webp", pages: 4 },
];
