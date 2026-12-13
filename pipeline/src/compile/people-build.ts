import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type Dossier,
  EntityCorePayloadSchema,
  type EntityRecord,
  EntityRecordSchema,
  type MediaAsset,
  NEAREST_STORY_ROLE,
  PEOPLE_ERA_BANDS,
  type PeopleEraFile,
  PeopleEraFileSchema,
  type PeopleShard,
  type PersonSummary,
  PersonSummarySchema,
  personShard,
  type Qid,
  type ReadFurtherLink,
  type StaticSearchDoc,
  YearSchema,
} from "@palimpsest/schema";
import {
  type LabelEntry,
  loadPeopleLabels,
  parseWikidataEntity,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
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
 * People of the Age, the build (BUILD_PLAN §14). Turns every published `people.core` profile
 * into an entity record (the person's page), an era list entry (the year panel) and a search
 * document. Records go into 256 shards rather than one file each, to keep the deploy under the
 * Workers free plan's 20,000-file cap. A profile whose cited sources are no longer in the vault
 * (a newer revision was pinned since it was written) is left out and reported, never guessed.
 */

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
  shards: Map<string, PeopleShard>;
  eras: PeopleEraFile[];
  slugs: string[];
  searchDocs: StaticSearchDoc[];
  stale: string[];
}

function clampYear(y: number): number {
  const c = Math.max(-3400, Math.min(2024, Math.round(y)));
  return c === 0 ? 1 : c;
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

function lifeYears(packet: PersonPacket, entity: ReturnType<typeof parseWikidataEntity>) {
  const s = summarizeWikidataEntity(entity);
  const focal = packet.person.focalYear;
  const born = s.birthOrStart?.year ?? packet.person.birth ?? focal - 35;
  const died = s.deathOrEnd?.year ?? packet.person.death ?? Math.max(born + 1, focal + 25);
  return { born: clampYear(born), died: clampYear(Math.max(died, born)) };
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
  for (const person of ordered) {
    if (existingByQid.has(person.qid)) continue;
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

function personRole(packet: PersonPacket): string {
  return capitalise(
    packet.description ??
      packet.facts.find((f) => f.label === "Occupation")?.value.split(";")[0] ??
      "Historical figure",
  );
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
    ...(packet.nativeLabel ? { nativeLabel: packet.nativeLabel } : {}),
    subtitle: role,
    dateLabel: packet.dateLabel,
    focalYear: YearSchema.parse(clampYear(person.focalYear)),
    region: person.region,
    coords: person.coords,
    shortBlurb: payload.shortBlurb,
    ...(portrait ? { media: portrait } : {}),
    paragraphs: payload.paragraphs,
    ...(payload.weirdFact ? { weirdFact: payload.weirdFact } : {}),
    facts: packet.facts
      .filter((f) => PAGE_FACTS.has(f.label))
      .map((f) => ({ label: f.label, value: f.value.split("; ").slice(0, 4).join("; ") })),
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

function personSummary(
  page: PersonPage,
  life: { born: number; died: number },
  focalYear: number,
): PersonSummary {
  const { person, slug, packet, payload, role, portrait } = page;
  return PersonSummarySchema.parse({
    slug,
    qid: person.qid,
    name: packet.name,
    role,
    dateLabel: packet.dateLabel,
    born: life.born,
    died: life.died,
    focalYear,
    region: person.region,
    coords: person.coords,
    blurb: payload.shortBlurb,
    ...(portrait ? { thumbUrl: portrait.url } : {}),
    weight: person.sitelinks,
  });
}

function personSearchDoc(page: PersonPage, year: number): StaticSearchDoc {
  const { person, slug, packet, payload, role, dossier } = page;
  return {
    id: `entity:${slug}`,
    kind: "entity",
    title: packet.name,
    subtitle: `person · ${role} (${packet.dateLabel})`,
    slug,
    entitySlug: slug,
    dossierSlug: dossier.slug,
    region: person.region,
    year,
    coords: person.coords,
    qid: person.qid,
    body: `${packet.nativeLabel ?? ""} ${payload.shortBlurb}`,
    weight: 2.7,
  };
}

export async function buildPeopleOfTheAge(input: {
  rootDir: string;
  vault: Vault | null;
  dossiers: readonly Dossier[];
  ground: PeopleGround;
}): Promise<PeopleBuildResult> {
  const { rootDir, vault, dossiers, ground } = input;
  const empty: PeopleBuildResult = {
    shards: new Map(),
    eras: [],
    slugs: [],
    searchDocs: [],
    stale: [],
  };
  // A build without the vault or the Wikidata pool (CI, a fresh clone) has no people to show.
  if (!vault || !existsSync(join(rootDir, "data/raw/wikidata-people/pool.tsv"))) return empty;
  const { ordered, slugs, existing } = loadPeopleSelection(rootDir);
  const labels = loadPeopleLabels(join(rootDir, "data/raw"));
  const media = makeMediaHelper(vault);
  const slugByQid = new Map<Qid, string>([...existing.byQid, ...slugs]);

  const published = await publishedPeople(vault, ordered, slugs, existing.byQid);
  const publishedQids = new Set(published.map((p) => p.person.qid));
  const hasPage = (qid: Qid) => publishedQids.has(qid) || existing.byQid.has(qid);

  const shards = new Map<string, PeopleShard>();
  const byEra = new Map<string, PersonSummary[]>();
  const searchDocs: StaticSearchDoc[] = [];
  const stale: string[] = [];
  const outSlugs: string[] = [];

  for (const { person, slug } of published) {
    const evidence = await checkedEvidence(vault, person, slug, labels, ground);
    if ("stale" in evidence) {
      stale.push(evidence.stale);
      continue;
    }
    const { rec, payload, packet, cited } = evidence;
    const wdHit = await vault.get("wikidata", person.qid);
    if (wdHit.status !== "hit") continue;
    const entity = parseWikidataEntity(wdHit.bytes);
    const life = lifeYears(packet, entity);
    const related = relatedPeople(entity, labels, slugByQid, hasPage);

    const dossier = nearestDossier(person, dossiers);
    if (!dossier) throw new Error("People build needs at least one dossier.");
    const portrait: MediaAsset | undefined = packet.imageFileTitle
      ? await media(packet.imageFileTitle, `Portrait or image of ${packet.name}`)
      : undefined;
    const page: PersonPage = {
      person,
      slug,
      packet,
      rec,
      payload,
      cited,
      role: personRole(packet),
      dossier,
      portrait,
      related,
      readFurther: readFurtherLinks(entity),
    };
    const record = personRecord(page);
    const shard = personShard(slug);
    const bucket = shards.get(shard) ?? {};
    bucket[slug] = record;
    shards.set(shard, bucket);
    outSlugs.push(slug);

    const list = byEra.get(person.era) ?? [];
    list.push(personSummary(page, life, record.focalYear));
    byEra.set(person.era, list);
    searchDocs.push(personSearchDoc(page, record.focalYear));
  }

  const eras = PEOPLE_ERA_BANDS.map((b) =>
    PeopleEraFileSchema.parse({
      schemaVersion: 1,
      era: b.id,
      people: (byEra.get(b.id) ?? []).sort(
        (a, z) => z.weight - a.weight || a.slug.localeCompare(z.slug),
      ),
    }),
  );
  return { shards, eras, slugs: outSlugs.sort(), searchDocs, stale };
}
