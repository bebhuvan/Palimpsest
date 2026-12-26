import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type Dossier,
  EntityCorePayloadSchema,
  type EntityRecord,
  EntityRecordSchema,
  EntitySummariesSchema,
  type EntitySummary,
  type MediaAsset,
  NEAREST_STORY_ROLE,
  type Qid,
  type ReadFurtherLink,
  type StaticSearchDoc,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import {
  type LabelEntry,
  loadPeopleLabels,
  ownLanguageName,
  parseWikidataEntity,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import {
  NOT_A_PORTRAIT,
  OTHER_TONGUE,
  PLAIN_ROLES,
  placed,
} from "./catalogs/people-corrections.ts";
import { corrected } from "./corrections.ts";
import { asTold, lifeDates, withoutYears } from "./people-dates.ts";
import { loadPeopleSelection } from "./people-run.ts";
import type { SelectedPerson } from "./people-select.ts";
import {
  PEOPLE_PASS_ID,
  PEOPLE_PROMPT_VERSION,
  type PeopleGround,
  type PersonPacket,
  preparePersonPacket,
} from "./people-synthesis.ts";
import { readFurtherLinks } from "./read-further.ts";
import { makeMediaHelper } from "./seed-sources.ts";

/**
 * People of the Age, the build (BUILD_PLAN §17). Turns every published `people.core` profile
 * into an entity record (the person's page), a line in the list of people and a search document.
 * A profile whose cited sources are no longer in the vault (a newer revision was pinned since it
 * was written) is left out and reported, never guessed.
 */

/**
 * Muhammad, his family and companions, and the Shia Imams go without a picture. Many Muslims hold
 * that they should not be shown, and Wikidata offers later paintings of them. Bahá'ís ask that
 * pictures of the Báb and Bahá'u'lláh not be put on general display. The owner can decide
 * otherwise; until then the page shows a map of where they lived.
 */
const WITHOUT_PORTRAIT: ReadonlySet<Qid> = new Set<Qid>([
  "Q9458", // Muhammad
  "Q34408", // Abd Allah ibn Abd al-Muttalib
  "Q293599", // Abbas ibn Abd al-Muttalib
  "Q423600", // Abd Allah ibn Abbas
  "Q334923", // Abu Bakr
  "Q4730963", // Aisha
  "Q39619", // Ali ibn Abi Talib
  "Q493136", // Bilal ibn Rabah
  "Q180123", // Fatima
  "Q182914", // Hasan ibn Ali
  "Q112128", // Husayn ibn Ali
  "Q557378", // Salman the Persian
  "Q314978", // Ali ibn Husayn Zayn al-Abidin
  "Q170046", // Ja'far al-Sadiq
  "Q25105", // Ali al-Rida
  "Q297913", // Abu Talib (the picture shows Muhammad)
  "Q104273", // the Báb
  "Q101054", // Bahá'u'lláh
]);

const PAGE_FACTS = new Set([
  "Born",
  "Died",
  "Occupation",
  "Position held",
  "Notable work",
  "Religion or school",
  "Movement",
  "Family or dynasty",
]);
const RELATION_FACTS: Record<string, string> = {
  P1066: "Student of",
  P802: "Teacher of",
  P737: "Influenced by",
  P22: "Father",
  P25: "Mother",
  P26: "Spouse",
  P40: "Child",
};

export interface PeopleBuildResult {
  records: EntityRecord[];
  summaries: EntitySummary[];
  slugs: string[];
  searchDocs: StaticSearchDoc[];
  stale: string[];
}

function clampYear(y: number): Year {
  const c = Math.max(-3400, Math.min(2024, Math.round(y)));
  return YearSchema.parse(c === 0 ? 1 : c);
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The dossier nearest in time within the person's region: an honest "where next", not a role. */
function nearestDossier(person: SelectedPerson, dossiers: readonly Dossier[]): Dossier | undefined {
  const pool = dossiers.filter((d) => d.region === person.region);
  return [...(pool.length > 0 ? pool : dossiers)].sort(
    (a, b) =>
      Math.abs(a.focalYear - person.focalYear) - Math.abs(b.focalYear - person.focalYear) ||
      a.slug.localeCompare(b.slug),
  )[0];
}

type ParsedEntity = ReturnType<typeof parseWikidataEntity>;
type EntityCorePayload = ReturnType<typeof EntityCorePayloadSchema.parse>;
type PassRecord = NonNullable<Awaited<ReturnType<Vault["getEnrichmentPass"]>>>;

/** People with a profile written under the current prompt; people with an older page keep it. */
async function publishedPeople(
  vault: Vault,
  ordered: readonly SelectedPerson[],
  slugs: ReadonlyMap<Qid, string>,
  existingByQid: ReadonlyMap<Qid, string>,
): Promise<Array<{ person: SelectedPerson; slug: string }>> {
  const published: Array<{ person: SelectedPerson; slug: string }> = [];
  const seen = new Set<Qid>();
  for (const person of ordered) {
    // The pool can list a person twice (Zayn al-Abidin, when his count of articles changed).
    if (existingByQid.has(person.qid) || seen.has(person.qid)) continue;
    seen.add(person.qid);
    const slug = slugs.get(person.qid) as string;
    const rec = await vault.getEnrichmentPass("entity", slug, PEOPLE_PASS_ID);
    if (rec?.promptVersion === PEOPLE_PROMPT_VERSION) published.push({ person, slug });
  }
  return published;
}

/** Teachers, students, influences and family who also have a page, at most once each. */
function relatedPeople(
  entity: ParsedEntity,
  labels: ReadonlyMap<Qid, LabelEntry>,
  slugByQid: ReadonlyMap<Qid, string>,
  hasPage: (qid: Qid) => boolean,
): EntityRecord["relatedEntities"] {
  const related: EntityRecord["relatedEntities"] = [];
  for (const [prop, label] of Object.entries(RELATION_FACTS)) {
    for (const st of entity.claims[prop] ?? []) {
      if (st.value.kind !== "item") continue;
      const relSlug = slugByQid.get(st.value.qid);
      if (!relSlug || !hasPage(st.value.qid)) continue;
      if (related.some((r) => r.slug === relSlug)) continue;
      related.push({
        slug: relSlug,
        name: labels.get(st.value.qid)?.label ?? relSlug,
        subtitle: label,
        kind: "person",
      });
    }
  }
  return related;
}

/** Up to four values. Only the two dates keep their years; an office is named once, without them. */
function factLine(label: string, value: string): string {
  if (label === "Born" || label === "Died") return value;
  return [...new Set(value.split("; ").map(withoutYears))].slice(0, 4).join("; ");
}

function personRole(slug: string, packet: PersonPacket): string {
  const plain = PLAIN_ROLES[slug];
  if (plain) return plain;
  const given =
    packet.description ?? packet.facts.find((f) => f.label === "Occupation")?.value.split(";")[0];
  return capitalise(withoutYears(given ?? "") || "Historical figure");
}

/**
 * The stored profile with the evidence it was written from, or why it is stale: the packet can
 * no longer be built, or the profile cites a source revision that is no longer pinned.
 */
async function checkedEvidence(
  vault: Vault,
  person: SelectedPerson,
  slug: string,
  labels: ReadonlyMap<Qid, LabelEntry>,
  ground: PeopleGround,
): Promise<
  | { stale: string }
  | { rec: PassRecord; payload: EntityCorePayload; packet: PersonPacket; cited: string[] }
> {
  const rec = await vault.getEnrichmentPass("entity", slug, PEOPLE_PASS_ID);
  const payload = EntityCorePayloadSchema.parse(rec?.payload);
  const packet = await preparePersonPacket(vault, person, slug, labels, ground);
  if ("skip" in packet || !rec) {
    return { stale: `${slug}: ${"skip" in packet ? packet.skip : "no record"}` };
  }
  const sourceIds = new Set(packet.sources.map((s) => s.id));
  const cited = rec.citations.filter((c) => sourceIds.has(c));
  if (cited.length !== rec.citations.length) {
    return { stale: `${slug}: cites a source revision no longer pinned` };
  }
  return { rec, payload, packet, cited };
}

interface PersonPage {
  person: SelectedPerson;
  slug: string;
  packet: PersonPacket;
  rec: PassRecord;
  payload: EntityCorePayload;
  cited: string[];
  role: string;
  dateLabel: string;
  facts: PersonPacket["facts"];
  nativeLabel: string | undefined;
  dossier: Dossier;
  portrait: MediaAsset | undefined;
  related: EntityRecord["relatedEntities"];
  readFurther: ReadFurtherLink[];
}

function personRecord(page: PersonPage): EntityRecord {
  const { person, slug, packet, rec, payload, cited, role, dossier, portrait } = page;
  const usedSources = packet.sources.filter((s) => cited.includes(s.id) || s.source === "wikidata");
  return EntityRecordSchema.parse({
    schemaVersion: 1,
    slug,
    qid: person.qid,
    kind: "person",
    name: packet.name,
    ...(page.nativeLabel ? { nativeLabel: page.nativeLabel } : {}),
    subtitle: role,
    dateLabel: page.dateLabel,
    focalYear: clampYear(person.focalYear),
    region: person.region,
    coords: person.coords,
    shortBlurb: payload.shortBlurb,
    ...(portrait ? { media: portrait } : {}),
    paragraphs: payload.paragraphs,
    ...(payload.weirdFact ? { weirdFact: payload.weirdFact } : {}),
    facts: page.facts
      .filter((f) => PAGE_FACTS.has(f.label) && !/millennium/.test(f.value))
      .map(({ label, value }) => ({ label, value: factLine(label, value) })),
    multilingual: [],
    dossierLinks: [
      {
        slug: dossier.slug,
        title: dossier.title,
        eraLabel: dossier.eraLabel,
        roleInStory: NEAREST_STORY_ROLE,
      },
    ],
    relatedEntities: page.related.slice(0, 8),
    wikipediaUrl: packet.sources.find((s) => s.id.startsWith("wp-en-"))?.url,
    ...(page.readFurther.length > 0 ? { readFurther: page.readFurther } : {}),
    modelMeta: {
      model: rec.model,
      promptVersion: rec.promptVersion,
      synthesizedAt: rec.synthesizedAt,
    },
    sources: usedSources,
  });
}

function personSummary(record: EntityRecord, dossier: Dossier): EntitySummary {
  const { slug, qid, kind, name, nativeLabel, subtitle, dateLabel, focalYear } = record;
  const { region, coords, shortBlurb, media } = record;
  return {
    ...{ slug, qid, kind, name, nativeLabel, subtitle, dateLabel, focalYear },
    ...{ region, coords, shortBlurb },
    ...(media ? { thumbUrl: media.url } : {}),
    primaryDossierSlug: dossier.slug,
  };
}

function personSearchDoc(page: PersonPage, record: EntityRecord): StaticSearchDoc {
  const { person, slug, packet, role, dossier } = page;
  return {
    id: `entity:${slug}`,
    kind: "entity",
    title: packet.name,
    subtitle: `person · ${role} (${page.dateLabel})`,
    slug,
    entitySlug: slug,
    dossierSlug: dossier.slug,
    region: person.region,
    year: record.focalYear,
    coords: person.coords,
    qid: person.qid,
    body: `${page.nativeLabel ?? ""} ${record.shortBlurb}`,
    weight: 2.7,
  };
}

export async function buildPeopleOfTheAge(input: {
  rootDir: string;
  vault: Vault | null;
  dossiers: readonly Dossier[];
  /** The pages people already have, which a profile must not replace. */
  curated: readonly { slug: string; qid?: Qid | undefined }[];
  ground: PeopleGround;
}): Promise<PeopleBuildResult> {
  const { rootDir, vault, dossiers, curated, ground } = input;
  const empty: PeopleBuildResult = {
    records: [],
    summaries: [],
    slugs: [],
    searchDocs: [],
    stale: [],
  };
  // A build without the vault (CI, a fresh clone) has no people to show.
  if (!vault) return empty;
  const pool = join(rootDir, "data/raw/wikidata-people/pool.tsv");
  if (!existsSync(pool))
    throw new Error(`The vault is here but ${pool} is not: every profile would go.`);
  const { ordered, slugs, existing } = loadPeopleSelection(rootDir, curated);
  const labels = loadPeopleLabels(join(rootDir, "data/raw"));
  const media = makeMediaHelper(vault);
  const slugByQid = new Map<Qid, string>([...existing.byQid, ...slugs]);

  const published = await publishedPeople(vault, ordered, slugs, existing.byQid);
  const publishedQids = new Set(published.map((p) => p.person.qid));
  const hasPage = (qid: Qid) => publishedQids.has(qid) || existing.byQid.has(qid);

  const records: EntityRecord[] = [];
  const summaries: EntitySummary[] = [];
  const searchDocs: StaticSearchDoc[] = [];
  const stale: string[] = [];

  for (const { person: selected, slug } of published) {
    // The evidence is rebuilt as it was written from; only the page is put right.
    const evidence = await checkedEvidence(vault, selected, slug, labels, ground);
    const person = placed(selected);
    if ("stale" in evidence) {
      stale.push(evidence.stale);
      continue;
    }
    const { rec, payload, packet, cited } = evidence;
    const wdHit = await vault.get("wikidata", person.qid);
    if (wdHit.status !== "hit") {
      stale.push(`${slug}: its Wikidata page is no longer pinned`);
      continue;
    }
    const entity = parseWikidataEntity(wdHit.bytes);
    const { birthOrStart, deathOrEnd } = summarizeWikidataEntity(entity);
    const life = asTold(slug, { birth: birthOrStart, death: deathOrEnd }, packet.facts);
    const related = relatedPeople(entity, labels, slugByQid, hasPage);

    const dossier = nearestDossier(person, dossiers);
    if (!dossier) throw new Error("People build needs at least one dossier.");
    const portrait: MediaAsset | undefined =
      packet.imageFileTitle && !WITHOUT_PORTRAIT.has(person.qid) && !NOT_A_PORTRAIT.has(person.qid)
        ? await media(packet.imageFileTitle, `Portrait or image of ${packet.name}`)
        : undefined;
    const page: PersonPage = {
      person,
      slug,
      packet,
      rec,
      payload,
      cited,
      role: personRole(slug, packet),
      dateLabel: lifeDates(life.birth, life.death, clampYear(person.focalYear)),
      facts: life.facts,
      nativeLabel: OTHER_TONGUE.has(person.qid)
        ? undefined
        : ownLanguageName(entity, packet.name, labels),
      dossier,
      portrait,
      related,
      readFurther: readFurtherLinks(entity),
    };
    const record = corrected("entity", personRecord(page));
    records.push(record);
    summaries.push(personSummary(record, dossier));
    searchDocs.push(personSearchDoc(page, record));
  }

  return {
    records,
    summaries: EntitySummariesSchema.parse(summaries),
    slugs: records.map((r) => r.slug).sort(),
    searchDocs,
    stale,
  };
}
