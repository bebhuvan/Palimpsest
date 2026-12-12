/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import {
  CultureQueryResponseSchema,
  type CultureWork,
  type YearZeitgeist,
} from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import worker from "../src/index.ts";
import { createD1Shim } from "./d1-shim.ts";

const CULTURE_SCHEMA_SQL = `
CREATE TABLE culture_works (id TEXT PRIMARY KEY, title TEXT NOT NULL, creator TEXT NOT NULL, year INTEGER NOT NULL, year_end INTEGER, medium TEXT NOT NULL, region TEXT NOT NULL, lang TEXT NOT NULL, repository TEXT NOT NULL, importance REAL NOT NULL, excerpt TEXT, description TEXT, form TEXT NOT NULL, place_label TEXT, payload_json TEXT NOT NULL);
CREATE INDEX idx_culture_works_year_medium_region ON culture_works(year, medium, region);
CREATE VIRTUAL TABLE culture_fts USING fts5(title, creator, excerpt, description, form, place_label, content='culture_works', content_rowid='rowid', tokenize='porter unicode61 remove_diacritics 2');
CREATE TABLE culture_zeitgeist (year INTEGER PRIMARY KEY, json TEXT NOT NULL);
`;

function makeEnv(sqlite: DatabaseSync): { env: Env; assetPaths: string[] } {
  const assetPaths: string[] = [];
  const env: Env = {
    PALIMPSEST_DB: createD1Shim(sqlite),
    ASSETS: {
      fetch: async (input: RequestInfo | URL) => {
        const raw =
          typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const pathname = new URL(raw).pathname;
        assetPaths.push(pathname);
        return new Response(JSON.stringify({ ok: true, path: pathname }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    } as unknown as Fetcher,
  };
  return { env, assetPaths };
}

const CTX = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;

const SAMPLE_WORKS: CultureWork[] = [
  {
    id: "ws-quixote-1605",
    title: "Don Quixote",
    creator: "Miguel de Cervantes",
    year: 1605,
    dateLabel: "1605 CE",
    datePrecision: "exact",
    medium: "book",
    form: "Novel",
    region: "europe",
    lang: "es",
    repository: "wikisource",
    pdBasis: "pd-worldwide",
    license: "Public Domain",
    sourceUrl: "https://es.wikisource.org/wiki/Don_Quijote",
    excerpt: "En un lugar de la Mancha, de cuyo nombre no quiero acordarme...",
    placeLabel: "Madrid",
    importance: 95,
    citationId: "cit-ws",
  },
  {
    id: "art-akbar-1604",
    title: "Akbarnama Folio",
    creator: "Abu'l-Fazl workshop",
    year: 1604,
    dateLabel: "1604 CE",
    datePrecision: "exact",
    medium: "art-architecture",
    form: "Manuscript Painting",
    region: "south-asia",
    lang: "fa",
    repository: "met",
    pdBasis: "cc0",
    license: "CC0 1.0",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/1",
    description: "Imperial Mughal miniature painted at Agra.",
    placeLabel: "Agra",
    importance: 88,
    citationId: "cit-met",
  },
];

const SAMPLE_ZEITGEIST: YearZeitgeist = {
  year: 1605,
  headline: "1605 across Cervantes's Castile and Mughal Agra",
  summary:
    "In 1605, print culture in Iberia and courtly manuscript painting in South Asia captured shifting imperial worlds.",
  crossContinentalThreads: [
    {
      regions: ["europe", "south-asia"],
      title: "Narrative chronicles in print and pigment",
      insight:
        "Both Madrid presses and Agra ateliers turned contemporary life into enduring narrative cycles.",
      workIds: ["ws-quixote-1605", "art-akbar-1604"],
    },
    {
      regions: ["east-asia", "europe"],
      title: "Early global maritime print circulation",
      insight: "Merchants and translators connected Atlantic and Indian Ocean literary centers.",
      workIds: ["ws-quixote-1605"],
    },
  ],
  citations: ["cit-ws"],
};

function seedCultureDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(CULTURE_SCHEMA_SQL);
  const insertWork = db.prepare(
    "INSERT INTO culture_works (id, title, creator, year, year_end, medium, region, lang, repository, importance, excerpt, description, form, place_label, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const w of SAMPLE_WORKS) {
    insertWork.run(
      w.id,
      w.title,
      w.creator,
      w.year,
      w.yearEnd ?? null,
      w.medium,
      w.region,
      w.lang,
      w.repository,
      w.importance,
      w.excerpt ?? null,
      w.description ?? null,
      w.form,
      w.placeLabel ?? null,
      JSON.stringify(w),
    );
  }
  db.prepare("INSERT INTO culture_zeitgeist (year, json) VALUES (?, ?)").run(
    SAMPLE_ZEITGEIST.year,
    JSON.stringify(SAMPLE_ZEITGEIST),
  );
  db.exec("INSERT INTO culture_fts(culture_fts) VALUES('rebuild');");
  return db;
}

describe("/api/v1/culture worker route", () => {
  it("queries works, FTS5 matches, facets, zeitgeist, and passes static shard routes to ASSETS", async () => {
    const db = seedCultureDb();
    const { env, assetPaths } = makeEnv(db);

    const defaultRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture"),
      env,
      CTX,
    );
    expect(defaultRes.status).toBe(200);
    const parsedDefault = CultureQueryResponseSchema.parse(await defaultRes.json());
    expect(parsedDefault.source).toBe("d1");
    expect(parsedDefault.year).toBe(1605);
    expect(parsedDefault.window).toBe(10);
    expect(parsedDefault.total).toBe(2);
    expect(parsedDefault.facets.media.book).toBe(1);
    expect(parsedDefault.facets.regions["south-asia"]).toBe(1);
    expect(parsedDefault.zeitgeist?.headline).toContain("1605");
    expect(parsedDefault.sources.length).toBe(2);

    const ftsRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?year=1605&q=Mancha!%20AND"),
      env,
      CTX,
    );
    expect(ftsRes.status).toBe(200);
    const parsedFts = CultureQueryResponseSchema.parse(await ftsRes.json());
    expect(parsedFts.total).toBe(1);
    expect(parsedFts.works[0]?.id).toBe("ws-quixote-1605");

    const filteredRes = await worker.fetch(
      new Request(
        "https://palimpsest.test/api/v1/culture?year=1605&region=south-asia&limit=1&offset=0",
      ),
      env,
      CTX,
    );
    const parsedFiltered = CultureQueryResponseSchema.parse(await filteredRes.json());
    expect(parsedFiltered.total).toBe(1);
    expect(parsedFiltered.works[0]?.id).toBe("art-akbar-1604");

    const emptyQRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?year=1605&q=AND"),
      env,
      CTX,
    );
    expect(emptyQRes.status).toBe(200);
    expect(((await emptyQRes.json()) as { total: number }).total).toBe(0);

    const noHitYearRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?year=-500&window=0"),
      env,
      CTX,
    );
    expect(noHitYearRes.status).toBe(200);
    expect(((await noHitYearRes.json()) as { total: number }).total).toBe(0);

    // A thread's works by id, in the order asked, whatever year they fall in; unknown ids drop.
    const idsRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?ids=art-akbar-1604,nope,ws-quixote-1605"),
      env,
      CTX,
    );
    const parsedIds = CultureQueryResponseSchema.parse(await idsRes.json());
    expect(parsedIds.works.map((w) => w.id)).toEqual(["art-akbar-1604", "ws-quixote-1605"]);
    const badIds = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?ids=a%27%20OR%201"),
      env,
      CTX,
    );
    expect(badIds.status).toBe(400);

    const shardRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture/shards/early-modern.json"),
      env,
      CTX,
    );
    expect(shardRes.status).toBe(200);
    expect(assetPaths).toContain("/api/v1/culture/shards/early-modern.json");
  });

  it("rejects invalid parameters with 400 and returns 503 when missing or unseeded", async () => {
    const missingDb = new DatabaseSync(":memory:");
    const { env: missingEnv } = makeEnv(missingDb);

    const badParams = [
      "year=0",
      "year=9999",
      "year=abc",
      "window=-1",
      "window=501",
      "window=1.5",
      "medium=bogus",
      "region=atlantis",
      "limit=0",
      "limit=101",
      "offset=-2",
      "offset=1001",
    ];
    for (const qs of badParams) {
      const res = await worker.fetch(
        new Request(`https://palimpsest.test/api/v1/culture?${qs}`),
        missingEnv,
        CTX,
      );
      expect(res.status).toBe(400);
    }

    const missingRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?year=1605"),
      missingEnv,
      CTX,
    );
    expect(missingRes.status).toBe(503);
    expect(await missingRes.json()).toEqual({ error: "culture index unseeded" });

    const emptyDb = new DatabaseSync(":memory:");
    emptyDb.exec(CULTURE_SCHEMA_SQL);
    const { env: emptyEnv } = makeEnv(emptyDb);
    const unseededRes = await worker.fetch(
      new Request("https://palimpsest.test/api/v1/culture?year=1605"),
      emptyEnv,
      CTX,
    );
    expect(unseededRes.status).toBe(503);
    expect(await unseededRes.json()).toEqual({ error: "culture index unseeded" });
  });
});
