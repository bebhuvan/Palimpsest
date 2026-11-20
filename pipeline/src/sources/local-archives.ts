import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

const AKSHARA_WORKSPACE = "/home/bebhuvan/Documents/Akshara wokspace";
const PAPER_LANTERNS_LIB = join(AKSHARA_WORKSPACE, "Paper Lanterns New/library");
const AKSHARA_LIB = join(AKSHARA_WORKSPACE, "akshara_new_portable/akshara_library");

const LetterJsonSchema = z.object({
  blocks: z.array(
    z.object({
      type: z.string(),
      plain_text: z.string(),
    }),
  ),
});

export interface ArchiveExcerptBundle {
  acehCharter1603: string;
  towersonBantam1607: string;
  newtonBentley1692: string;
  sarkarMughal1920: string;
  sourceMode: "live-local-archives" | "pinned-fallback";
}

const FALLBACK: Omit<ArchiveExcerptBundle, "sourceMode"> = {
  acehCharter1603:
    "I MOST mighty King of Dachem (Achin) and Sumatra to all persons that shall read this present writing, Greeting... First we do give and grant free licence, authority, and power to all the people, factors, merchants or subjects of the Queen of England that they may at all times hereafter for ever surely and safely come into any Ports or elsewhere into these our dominions and kingdom of Sumatra with their ships, goods and merchandise without any detriment or hindrance.",
  towersonBantam1607:
    "My last unto your Worships of the 4th October 1607 per the Provinces of Holland... which did lade at Bandan (Banda) 1500 succoles of mace, the rest nutmegs, which departed in company of another ship called the Black Lion laden at Ternata with cloves and mace, and a few nutmegs, besides 400 bales of raw silk which she took in here at Bantam... Upon the 14th November 1607 arrived in this road of Bantam your worships' ship the Consent of London.",
  newtonBentley1692:
    "WHEN I wrote my Treatiſe about our Syſtem, I had an Eye upon ſuch Principles as might work with conſidering Men, for the Belief of a Deity, and nothing can rejoice me more than to find it uſeful for that Purpoſe. But if I have done the Public any Service this way, it is due to nothing but Induſtry and patient Thought.",
  sarkarMughal1920:
    "The Mughal administration presented a combination of Indian and extra-Indian elements; or, more correctly, it was the Perso-Arabic system in Indian setting... In village administration and the lower rungs of the official ladder, the Indian usage was allowed to prevail, while the foreign model swayed almost exclusively the Court, who drew their inspiration from Persia and Egypt.",
};

function readLetterExcerpt(relPath: string, maxBlocks: number): string | undefined {
  const fullPath = join(PAPER_LANTERNS_LIB, relPath);
  if (!existsSync(fullPath)) return undefined;
  const parsed = LetterJsonSchema.parse(JSON.parse(readFileSync(fullPath, "utf8")));
  const text = parsed.blocks
    .filter((b) => b.type === "body")
    .slice(0, maxBlocks)
    .map((b) => b.plain_text.replace(/\s+/g, " ").trim())
    .join(" ");
  return text.length >= 40 ? text.slice(0, 650) : undefined;
}

function readAksharaMughalExcerpt(): string | undefined {
  const mdPath = join(
    AKSHARA_LIB,
    "collections/general-heritage/mughal-administration/markdown/mughal-administration.md",
  );
  if (!existsSync(mdPath)) return undefined;
  const raw = readFileSync(mdPath, "utf8");
  const marker = "The Mughal administration presented a combination of Indian";
  const idx = raw.indexOf(marker);
  if (idx < 0) return undefined;
  return raw
    .slice(idx, idx + 640)
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Load verbatim primary texts from the local Paper Lanterns & Akshara corpora when present,
 * falling back cleanly to pinned verbatim diplomatic extracts for portable/CI builds.
 */
export function loadPrimaryArchiveExcerpts(): ArchiveExcerptBundle {
  const aceh = readLetterExcerpt(
    "indian-epistolary-heritage/eic-letters-received-vol-1-1602-1613/letters/letter-0001.json",
    3,
  );
  const towerson = readLetterExcerpt(
    "indian-epistolary-heritage/eic-letters-received-vol-1-1602-1613/letters/letter-0002-gabriel-towerson.json",
    2,
  );
  const newton = readLetterExcerpt(
    "scientific-and-philosophical-letters/newton-bentley-1756/letters/letter-0001-is-newton.json",
    3,
  );
  const sarkar = readAksharaMughalExcerpt();

  const live = Boolean(aceh && towerson && newton && sarkar);
  return {
    acehCharter1603: aceh ?? FALLBACK.acehCharter1603,
    towersonBantam1607: towerson ?? FALLBACK.towersonBantam1607,
    newtonBentley1692: newton ?? FALLBACK.newtonBentley1692,
    sarkarMughal1920: sarkar ?? FALLBACK.sarkarMughal1920,
    sourceMode: live ? "live-local-archives" : "pinned-fallback",
  };
}
