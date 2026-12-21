// Run ONCE:  npx tsx prisma/pillow-box-crowns.ts
// Client update (Dec 2026): the Membrane / Pillow Box is packaging for crowns, not aligners.
// Updates that section on the Orthodontic Accessories page. Safe to run again.
import { Prisma, PrismaClient } from "@prisma/client";
import { resolveExtra } from "../src/app/lib/templateContent";

const prisma = new PrismaClient();

async function main() {
  const p = await prisma.product.findFirst({ where: { template: "ACCESSORIES" } });
  if (!p) return console.log("Accessories product not found ✘");
  const extra = resolveExtra("ACCESSORIES", p.extra);
  let changed = 0;
  for (const item of extra.items) {
    if (/pillow/i.test(item.title)) {
      item.category = "CROWN PACKAGING";
      item.description = "Pillow-style packaging for presenting and supplying dental crowns.";
      changed++;
    }
  }
  if (!changed) return console.log("Pillow box section not found ✘");
  await prisma.product.update({ where: { id: p.id }, data: { extra: extra as Prisma.InputJsonValue } });
  console.log("Pillow box section updated for crowns ✔");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
