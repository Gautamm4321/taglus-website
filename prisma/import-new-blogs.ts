// Run:  npx tsx prisma/import-new-blogs.ts
// Copies the newer articles from the old taglus.com blog (WordPress) into the new website:
//   • reads posts published after the last import straight from taglus.com
//   • downloads their images, converts them to WebP and saves them in public/blog/<slug>/
//   • creates (or updates) the posts in the CMS database as published articles
// Safe to run again: posts are matched by their URL slug and updated instead of duplicated.
// Use a later date as the first argument to import only newer posts, e.g.  npx tsx prisma/import-new-blogs.ts 2026-12-18
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SOURCE = "https://www.taglus.com/wp-json/wp/v2/posts";
const AFTER = process.argv[2] ?? "2026-10-16"; // the 4 posts up to 15 Oct 2026 came in with import-old-blogs.ts

type WpPost = {
  slug: string;
  date_gmt: string;
  title: { rendered: string };
  content: { rendered: string };
  _embedded?: { "wp:featuredmedia"?: { source_url?: string }[] };
};

function decodeEntities(s: string) {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", deg: "°", times: "×", plusmn: "±", micro: "µ", reg: "®", trade: "™", copy: "©" };
  return s
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n: string) => named[n.toLowerCase()] ?? m);
}
/** Inline HTML (inside a paragraph, list item, cell or heading) to markdown. */
function inline(html: string, keepBold = true) {
  let s = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t, t: string) => {
      const inner = t.trim();
      if (!inner) return "";
      return keepBold ? `**${inner}**` : inner;
    })
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t, t: string) => (t.trim() ? `*${t.trim()}*` : ""))
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, t: string) => `[${t.replace(/<[^>]+>/g, "").trim()}](${href})`)
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s).replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
  return s.replace(/\*\*\s*\*\*/g, "");
}
/** WordPress post HTML to the site's markdown. Images become {{IMGn}} in order; returns their URLs. */
function wpToMarkdown(html: string) {
  const images: string[] = [];
  const blocks: string[] = [];
  const re = /<(h[1-6]|p|ul|ol|figure|table|blockquote)\b[^>]*>([\s\S]*?)<\/\1>|<img\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = (m[1] || "img").toLowerCase();
    const body = m[2] ?? "";
    const imgOf = (h: string) => {
      const src = /src="([^"]+)"/i.exec(h);
      if (!src) return "";
      // Use the full-size file, not a "-1024x571" thumbnail
      images.push(src[1].replace(/-\d+x\d+(\.[a-z]+)$/i, "$1"));
      return `{{IMG${images.length}}}`;
    };
    if (tag === "img") blocks.push(imgOf(m[0]));
    else if (/^h[1-6]$/.test(tag)) {
      const level = Math.max(2, Math.min(3, Number(tag[1])));
      const t = inline(body, false);
      if (t) blocks.push(`${"#".repeat(level)} ${t}`);
    } else if (tag === "p" || tag === "blockquote") {
      const t = inline(body);
      if (t) blocks.push((tag === "blockquote" ? "> " : "") + t.replace(/\n/g, "  \n"));
    } else if (tag === "ul" || tag === "ol") {
      const items = [...body.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => inline(x[1]).replace(/\n/g, " "));
      blocks.push(items.map((t, i) => (tag === "ol" ? `${i + 1}. ` : "- ") + t).join("\n"));
    } else if (tag === "figure" || tag === "table") {
      if (/<table/i.test(m[0])) {
        const rows = [...m[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) =>
          [...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => inline(c[1], false).replace(/\n/g, " ").replace(/\|/g, "/"))
        );
        if (rows.length) {
          const cols = Math.max(...rows.map((r) => r.length));
          const line = (r: string[]) => `| ${Array.from({ length: cols }, (_v, i) => r[i] ?? "").join(" | ")} |`;
          blocks.push([line(rows[0]), `|${" --- |".repeat(cols)}`, ...rows.slice(1).map(line)].join("\n"));
        }
      } else if (/<img/i.test(m[0])) blocks.push(imgOf(m[0]));
    }
  }
  return { markdown: blocks.filter(Boolean).join("\n\n"), images };
}

/** Cuts text at a word boundary so it fits search-result / card limits. */
function clip(text: string, max: number) {
  const plain = text.replace(/\*\*?|__?|\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  return plain.slice(0, plain.lastIndexOf(" ", max - 1)).replace(/[,;:.\s]+$/, "") + "…";
}

async function saveImage(url: string, slug: string, name: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const input = Buffer.from(await res.arrayBuffer());
  const output = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const rel = `/blog/${slug}/${name}.webp`;
  const file = path.join(process.cwd(), "public", rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, output);
  console.log(`   ✓ ${rel}  (${Math.round(output.length / 1024)} KB)`);
  return rel;
}

async function main() {
  const res = await fetch(`${SOURCE}?per_page=50&after=${AFTER}T00:00:00&_embed=wp:featuredmedia`);
  if (!res.ok) throw new Error(`Could not read posts from taglus.com: ${res.status} ${res.statusText}`);
  const posts = (await res.json()) as WpPost[];
  console.log(`Found ${posts.length} post(s) on taglus.com published after ${AFTER}.`);

  for (const post of posts.reverse()) {
    const title = inline(post.title.rendered, false);
    console.log(`\n• ${title}`);
    const { markdown, images } = wpToMarkdown(post.content.rendered);

    let cover: string | null = null;
    const coverUrl = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
    if (coverUrl) {
      try {
        cover = await saveImage(coverUrl, post.slug, "cover");
      } catch (e) {
        console.warn(`   ! could not download ${coverUrl}: ${(e as Error).message}`);
      }
    }
    const local: (string | null)[] = [];
    for (let i = 0; i < images.length; i++) {
      try {
        local.push(await saveImage(images[i], post.slug, String(i + 1)));
      } catch (e) {
        console.warn(`   ! could not download ${images[i]}: ${(e as Error).message}`);
        local.push(null);
      }
    }

    const content = markdown
      .replace(/\{\{IMG(\d+)\}\}/g, (_m, n: string) => {
        const src = local[Number(n) - 1];
        return src ? `![${title} illustration ${n}](${src})` : "";
      })
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    // Summary: the first real paragraph (not a heading, image, list or table)
    const firstParagraph = markdown.split("\n\n").find((b) => !/^(#|\{\{|- |\d+\. |\||>)/.test(b)) ?? title;
    const data = {
      title,
      excerpt: clip(firstParagraph, 220),
      content,
      imagePath: cover ?? local.find(Boolean) ?? null,
      metaDescription: clip(firstParagraph, 158),
      published: true,
      publishedAt: new Date(`${post.date_gmt}Z`),
    };
    await prisma.blog.upsert({ where: { slug: post.slug }, create: { slug: post.slug, ...data }, update: data });
    console.log(`   ✓ saved post /blog/${post.slug}`);
  }
  console.log("\nDone. Open /blog on the site (restart `npm run dev` if the list looks old).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
