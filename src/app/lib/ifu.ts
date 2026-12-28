/**
 * Instructions-for-use PDFs shown on /ifu (Resources → IFUs; grouped by IFU_CATEGORIES below).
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
  { slug: "taglus-pu-flex", title: "Taglus PU Flex", desc: "Flexible, strong polyurethane aligner sheet", file: "/ifu/taglus-pu-flex-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-pu-flex-v3.webp", pages: 6 },
  { slug: "taglus-standard", title: "Taglus Standard", desc: "High-clarity aligner and retainer sheet", file: "/ifu/taglus-standard-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-standard-v3.webp", pages: 5 },
  { slug: "taglus-tuff", title: "Taglus TUFF", desc: "Thinnest, ultra-comfortable retainer sheet", file: "/ifu/taglus-tuff-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-tuff-v3.webp", pages: 5 },
  { slug: "taglus-hard-and-soft", title: "Taglus Hard & Soft", desc: "Bilayer sheet: rigid outside, soft inside", file: "/ifu/taglus-hard-and-soft-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-hard-and-soft-v3.webp", pages: 6 },
  { slug: "taglus-smiles", title: "Taglus Smiles", desc: "Shaded sheets for pontics and interims", file: "/ifu/taglus-smiles-ifu-v3.pdf", thumb: "/ifu/thumbs/taglus-smiles-v3.webp", pages: 6 },
];

/** Version and issue date printed on every current PDF (Rev. No. 03, 26.11.2026). */
export const IFU_VERSION = "Version 3";
export const IFU_DATE = "26-11-2026";

/**
 * Device categories shown on /ifu. To add one later (e.g. 3D Printing Resins), add an entry here
 * with its own list of PDFs; the page needs no other change.
 */
export type IfuCategory = { slug: string; title: string; desc: string; image: string; docs: IfuDoc[] };

export const IFU_CATEGORIES: IfuCategory[] = [
  { slug: "thermoforming-materials", title: "Thermoforming Materials", desc: "Aligner and retainer sheets. Instructions for Use for every Taglus thermoforming sheet.", image: "/premium box.png", docs: IFU_DOCS },
];

/** "Choose One" options on the IFU entry form (client wording, Dec 2026). */
export const IFU_USER_TYPES = [
  "I am a Dental Professional",
  "I am a Dental Laboratory Professional / Technician",
  "I am a Student",
] as const;

/** IFU languages available (English only for now). */
export const IFU_LANGUAGES = ["English"] as const;

/** Terms of Use shown on the IFU entry form (client document "TERMS OF USE.docx", Dec 2026). */
export const IFU_TERMS: { heading?: string; paragraphs: string[] }[] = [
  {
    paragraphs: [
      'The Vedia Solutions e-IFU section of the company website provides electronic Instructions for Use (e-IFU) and related information for products manufactured by Vedia Solutions, Division of Laxmi Dental Limited (the "Company"). This section is intended for Dental Professionals, Dental Laboratory Professionals / Technicians and Students.',
    ],
  },
  {
    heading: "Warning notice",
    paragraphs: [
      "You are about to access the e-IFU section of the Vedia Solutions website, which provides Instructions for Use and related product information for professional and educational purposes.",
      "Access to the e-IFU is intended for Dental Professionals and Dental Laboratory Professionals / Technicians for professional purposes, and Students for educational and reference purposes only. Patients and the general public are not the intended users of these products.",
      "Users are responsible for selecting the correct Instructions for Use corresponding to the relevant product and must read and understand the applicable instructions, warnings and precautions before using or processing the product.",
      "Dental Professionals and Dental Laboratory Professionals / Technicians must ensure that products are handled, used and processed in accordance with the applicable Instructions for Use. Students must work under appropriate professional supervision when participating in practical product-related activities.",
      "Unauthorized reproduction, modification, distribution or misuse of the e-IFU and its contents without prior written authorization from the Company is prohibited, except as permitted under applicable laws.",
    ],
  },
  {
    paragraphs: [
      "The use of the e-IFU section may be monitored and recorded for administrative and security purposes, in accordance with applicable laws. If such monitoring or recording reveals possible evidence of unlawful activity, the Company may provide relevant information to the appropriate authorities, as permitted under applicable laws.",
      "The Company may revise or update the e-IFU from time to time. Users are responsible for referring to the latest applicable version available on the website.",
      "Users may request a paper copy of the Instructions for Use free of charge by contacting the Company at info@taglus.com. The paper copy will be provided within 7 calendar days of receiving the request.",
      "By selecting a user category and proceeding to access the e-IFU section, you confirm that the information provided is true and accurate and that you have read, understood and agreed to these Terms and Conditions.",
    ],
  },
];

export const IFU_TERMS_FOOTER = "© Vedia Solutions, Division of Laxmi Dental Limited. All rights reserved.";
