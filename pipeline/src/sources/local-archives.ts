import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { PdBasis } from "@atlas/schema";
import { z } from "zod";

const DEFAULT_ARCHIVES_DIR = "/home/bebhuvan/Documents/Akshara wokspace";

const LetterJsonSchema = z.object({
  blocks: z.array(
    z.object({
      type: z.string(),
      plain_text: z.string(),
    }),
  ),
});

interface ClearanceMeta {
  id: string;
  pubYear: number;
  authorDeathYear?: number;
  pdBasis: PdBasis;
}

/**
 * Light public-domain safety check: passes as soon as the edition is clear under at least one
 * recognized regime (e.g., pre-1930 US PD, India 60-year post-mortem, global life+70, or open CC).
 */
export function verifyArchiveClearance(meta: ClearanceMeta): PdBasis {
  const { id, pubYear, authorDeathYear, pdBasis } = meta;
  const open = pdBasis === "cc0" || pdBasis === "cc-by" || pdBasis === "cc-by-sa";
  const usPd = pdBasis === "pd-us" && pubYear <= 1930;
  const indiaPd =
    pdBasis === "pd-india" &&
    ((authorDeathYear !== undefined && authorDeathYear <= 1965) || pubYear <= 1925);
  const worldPd =
    pdBasis === "pd-worldwide" &&
    ((authorDeathYear !== undefined && authorDeathYear <= 1955) || pubYear <= 1900);
  if (open || usPd || indiaPd || worldPd) return pdBasis;
  throw new Error(`Archive "${id}" fails ${pdBasis} clearance check (pub=${pubYear})`);
}

export interface ArchiveExcerptBundle {
  acehCharter1603: string;
  towersonBantam1607: string;
  newtonBentley1692: string;
  newtonBentley1692Modern: string;
  sarkarMughal1920: string;
  periplusMuziris60: string;
  cortesTenochtitlan1520: string;
  sourceMode: "live-local-archives" | "pinned-fallback";
}

const FALLBACK = {
  acehCharter1603:
    "First we do give and grant free licence, authority, and power to all the people, factors, merchants or subjects of the Queen of England that they may at all times hereafter for ever surely and safely come into any Ports or elsewhere into these our dominions and kingdom of Sumatra with their ships, goods and merchandise without any detriment or hindrance.",
  towersonBantam1607:
    "My last unto your Worships of the 4th October 1607 per the Provinces of Holland... which did lade at Bandan (Banda) 1500 succoles of mace, the rest nutmegs, which departed in company of another ship called the Black Lion laden at Ternata with cloves and mace, and a few nutmegs, besides 400 bales of raw silk which she took in here at Bantam. Upon the 14th November 1607 arrived in this road of Bantam your worships' ship the Consent of London.",
  newtonBentley1692:
    "WHEN I wrote my Treatiſe about our Syſtem, I had an Eye upon ſuch Principles as might work with conſidering Men, for the Belief of a Deity, and nothing can rejoice me more than to find it uſeful for that Purpoſe. But if I have done the Public any Service this way, it is due to nothing but Induſtry and patient Thought. As to your firſt Query, it ſeems to me that if the Matter of our Sun and Planets, and all the Matter of the Univerſe, were evenly ſcattered throughout all the Heavens... the Matter on the outſide of this Space would by its Gravity tend towards all the Matter on the inſide, and by conſequence fall down into the middle of the whole Space, and there compoſe one great ſpherical Maſs.",
  sarkarMughal1920:
    "The Mughal administration presented a combination of Indian and extra-Indian elements; or, more correctly, it was the Perso-Arabic system in Indian setting. In village administration and the lower rungs of the official ladder, the Indian usage was allowed to prevail, while the foreign model swayed almost exclusively the Court, who drew their inspiration from Persia and Egypt.",
  periplusMuziris60:
    "54. Tyndis is of the Kingdom of Cerobothra; it is a village in plain sight by the sea. Muziris, of the same Kingdom, abounds in ships sent there with cargoes from Arabia, and by the Greeks; it is located on a river, distant from Tyndis by river and sea five hundred stadia. 56. They send large ships to these market-towns on account of the great quantity and bulk of pepper and malabathrum. There are imported here, in the first place, a great quantity of coin; topaz, thin clothing, not much; figured linens, antimony, coral, crude glass, copper, tin, lead... There is exported pepper, which is produced in quantity in only one region near these markets, a district called Cottonara.",
  cortesTenochtitlan1520:
    "The city has many squares where markets are held, and trading is carried on. There is one square, twice as large as that of Salamanca, all surrounded by arcades, where there are daily more than sixty thousand souls, buying and selling, and where are found all the kinds of merchandise produced in these countries, including food products, jewels of gold and silver, lead, brass, copper, zinc, stone, bones, shells, and feathers. Stones are sold, hewn and unhewn, adobe bricks, wood, both in the rough and manufactured in various ways.",
};

function cleanWhitespace(text: string): string {
  return text
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\[p\.\s*\d+\]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sentenceSlice(raw: string, maxChars = 640): string {
  const clean = cleanWhitespace(raw);
  if (clean.length <= maxChars) return clean;
  const window = clean.slice(0, maxChars + 1);
  const match = /^([\s\S]{180,}[.!?])(?:\s|$)/.exec(window);
  if (match?.[1]) return match[1].trim();
  const space = window.lastIndexOf(" ");
  return `${(space > 120 ? window.slice(0, space) : clean.slice(0, maxChars)).trim()}…`;
}

function modernizeLongS(text: string): string {
  return text.replace(/\u017f/g, "s");
}

function readLetterBody(paperLib: string, relPath: string, maxBlocks: number): string | undefined {
  const fullPath = join(paperLib, relPath);
  if (!existsSync(fullPath)) return undefined;
  const parsed = LetterJsonSchema.parse(JSON.parse(readFileSync(fullPath, "utf8")));
  return parsed.blocks
    .filter((b) => b.type === "body")
    .slice(0, maxBlocks)
    .map((b) => b.plain_text)
    .join(" ");
}

function readTextMarker(
  filePath: string,
  marker: string,
  offset = 0,
  maxChars = 680,
): string | undefined {
  if (!existsSync(filePath)) return undefined;
  const raw = readFileSync(filePath, "utf8");
  const idx = raw.indexOf(marker);
  if (idx < 0) return undefined;
  return sentenceSlice(raw.slice(Math.max(0, idx + offset), idx + maxChars + 200), maxChars);
}

function readCortesMarketExcerpt(paperLib: string): string | undefined {
  const fullPath = join(
    paperLib,
    "world-correspondence/cortes-letters-vol1-1908/letters/letter-0003-hernan-cortes.json",
  );
  if (!existsSync(fullPath)) return undefined;
  const parsed = LetterJsonSchema.parse(JSON.parse(readFileSync(fullPath, "utf8")));
  const body = parsed.blocks
    .filter((b) => b.type === "body")
    .map((b) => b.plain_text)
    .join(" ");
  const idx = body.indexOf("The city has many squares");
  return idx >= 0 ? sentenceSlice(body.slice(idx, idx + 820), 620) : undefined;
}

const ARCHIVE_CLEARANCES: readonly ClearanceMeta[] = [
  { id: "plEic1", pubYear: 1896, pdBasis: "pd-us" },
  { id: "plNewton", pubYear: 1756, authorDeathYear: 1727, pdBasis: "pd-worldwide" },
  { id: "plCortes", pubYear: 1908, pdBasis: "pd-us" },
  { id: "akMughal", pubYear: 1920, authorDeathYear: 1958, pdBasis: "pd-india" },
  { id: "akPeriplus", pubYear: 1912, authorDeathYear: 1927, pdBasis: "pd-worldwide" },
];

/**
 * Load verbatim primary texts from Paper Lanterns & Akshara when present (or `ATLAS_ARCHIVES_DIR`),
 * falling back cleanly to pinned verbatim extracts for portable/CI builds.
 */
export function loadPrimaryArchiveExcerpts(): ArchiveExcerptBundle {
  for (const meta of ARCHIVE_CLEARANCES) verifyArchiveClearance(meta);

  const root = process.env.ATLAS_ARCHIVES_DIR ?? DEFAULT_ARCHIVES_DIR;
  const paperLib = join(root, "Paper Lanterns New/library");
  const aksharaLib = join(root, "akshara_new_portable/akshara_library");

  const acehRaw = readLetterBody(
    paperLib,
    "indian-epistolary-heritage/eic-letters-received-vol-1-1602-1613/letters/letter-0001.json",
    4,
  );
  const towersonRaw = readLetterBody(
    paperLib,
    "indian-epistolary-heritage/eic-letters-received-vol-1-1602-1613/letters/letter-0002-gabriel-towerson.json",
    2,
  );
  const newtonRaw = readLetterBody(
    paperLib,
    "scientific-and-philosophical-letters/newton-bentley-1756/letters/letter-0001-is-newton.json",
    3,
  );

  const aceh = acehRaw ? sentenceSlice(acehRaw, 640) : undefined;
  const towerson = towersonRaw ? sentenceSlice(towersonRaw, 640) : undefined;
  const newton = newtonRaw ? sentenceSlice(newtonRaw, 780) : undefined;
  const sarkar = readTextMarker(
    join(
      aksharaLib,
      "collections/general-heritage/mughal-administration/markdown/mughal-administration.md",
    ),
    "The Mughal administration presented a combination of Indian",
    0,
    600,
  );
  const periplus = readTextMarker(
    join(
      aksharaLib,
      "collections/indian-economic-history/periplus-erythraean-sea/markdown/periplus-erythraean-sea.md",
    ),
    "54. Tyndis is of the Kingdom of Cerobothra",
    0,
    680,
  );
  const cortes = readCortesMarketExcerpt(paperLib);

  const live = Boolean(aceh && towerson && newton && sarkar && periplus && cortes);
  const finalNewton = newton ?? FALLBACK.newtonBentley1692;
  return {
    acehCharter1603: aceh ?? FALLBACK.acehCharter1603,
    towersonBantam1607: towerson ?? FALLBACK.towersonBantam1607,
    newtonBentley1692: finalNewton,
    newtonBentley1692Modern: modernizeLongS(finalNewton),
    sarkarMughal1920: sarkar ?? FALLBACK.sarkarMughal1920,
    periplusMuziris60: periplus ?? FALLBACK.periplusMuziris60,
    cortesTenochtitlan1520: cortes ?? FALLBACK.cortesTenochtitlan1520,
    sourceMode: live ? "live-local-archives" : "pinned-fallback",
  };
}
