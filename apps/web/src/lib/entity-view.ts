import {
  type EntityRecord,
  type EntityRecordKind,
  type EntitySummary,
  type SourceCitation,
  segmentTextWithDoors,
  type TextSegment,
} from "@palimpsest/schema";

export const KIND_LABEL: Record<EntityRecordKind, string> = {
  person: "Person",
  event: "Event",
  work: "Work",
  artifact: "Object",
  place: "Place",
  polity: "Realm",
};

type Section = NonNullable<EntityRecord["sections"]>[number];
type SectionLink = NonNullable<Section["links"]>[number];

const LETTER = /[\p{L}\p{N}]/u;
const apart = (text: string, at: number) => !LETTER.test(text[at] ?? " ");
/** Where these words first stand whole: "Rome", but not in "Romeo". */
function wordsAt(text: string, words: string, from: number): number {
  let at = text.indexOf(words, from);
  while (at >= 0 && !(apart(text, at - 1) && apart(text, at + words.length)))
    at = text.indexOf(words, at + 1);
  return at;
}
const keyOf = (link: SectionLink) => link.targetSlug ?? link.wikipediaUrl ?? link.text;

/** The first of a section's own links still to be made in this paragraph, the longest where two begin together. */
function nextLink(
  text: string,
  links: readonly SectionLink[],
  used: ReadonlySet<string>,
  from: number,
) {
  return links
    .filter((link) => link.text.length >= 3 && !used.has(keyOf(link)))
    .map((link) => ({ link, start: wordsAt(text, link.text, from) }))
    .filter(({ start }) => start >= 0)
    .sort((a, b) => a.start - b.start || b.link.text.length - a.link.text.length)[0];
}

/** A paragraph with the links its source gave it, each made once in its section. */
function linkedParagraph(
  text: string,
  links: readonly SectionLink[],
  used: Set<string>,
): TextSegment[] {
  const out: TextSegment[] = [];
  let cursor = 0;
  for (;;) {
    const hit = nextLink(text, links, used, cursor);
    if (!hit) break;
    if (hit.start > cursor) out.push({ kind: "text", text: text.slice(cursor, hit.start) });
    const { targetSlug, wikipediaUrl, text: words } = hit.link;
    used.add(keyOf(hit.link));
    if (targetSlug) out.push({ kind: "door", text: words, slug: targetSlug });
    else if (wikipediaUrl) out.push({ kind: "wiki", text: words, url: wikipediaUrl });
    else out.push({ kind: "text", text: words });
    cursor = hit.start + words.length;
  }
  if (cursor < text.length) out.push({ kind: "text", text: text.slice(cursor) });
  return out;
}

/** "Birth and early life (1577–1594)" is a name and its years. */
function splitHeading(heading: string): { name: string; years: string } {
  const m = heading.match(/^(.*?)\s*\(([^)]*\d[^)]*)\)\s*$/);
  return { name: (m?.[1] ?? heading).trim(), years: (m?.[2] ?? "").trim() };
}

const anchorOf = (heading: string, i: number) =>
  `sec-${
    heading
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || i
  }`;

/** Everything a record's page reads out, with its links made. */
export function readEntity(entity: EntityRecord) {
  const doors: EntitySummary[] = entity.relatedEntities.map((r) => ({
    slug: r.slug,
    name: r.name,
    kind: r.kind,
    region: entity.region,
    focalYear: entity.focalYear,
    dateLabel: entity.dateLabel,
    subtitle: r.subtitle,
    shortBlurb: r.subtitle,
    primaryDossierSlug: entity.dossierLinks[0]?.slug ?? "",
  }));
  const wikis = entity.wikiLinks ?? [];
  const seen = new Set<string>();
  return {
    // The line under the name already says the short account; a paragraph that repeats it is dropped.
    lead: entity.paragraphs
      .filter((p) => p !== entity.shortBlurb)
      .map((p) => segmentTextWithDoors(p, doors, seen, wikis)),
    sections: (entity.sections ?? []).map((section, i) => {
      const { links = [] } = section;
      const used = new Set<string>();
      return {
        id: anchorOf(section.heading, i),
        ...splitHeading(section.heading),
        paragraphs: section.paragraphs.map((p) =>
          links.length > 0
            ? linkedParagraph(p, links, used)
            : segmentTextWithDoors(p, doors, used, wikis),
        ),
      };
    }),
  };
}

/** Sources with Wikipedia first. One that cites Wikidata as a whole is made to name the item it means. */
export function sourcesOf(entity: EntityRecord): SourceCitation[] {
  const { qid } = entity;
  return entity.sources
    .map((s) =>
      s.source === "wikidata" && qid && s.url && new URL(s.url).pathname === "/"
        ? {
            ...s,
            title: `Wikidata: ${entity.name}`,
            url: `https://www.wikidata.org/wiki/${qid}`,
          }
        : s,
    )
    .sort((a, b) => Number(b.source === "wikipedia") - Number(a.source === "wikipedia"));
}
