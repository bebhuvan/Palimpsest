import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { datePages } from "../src/compile/page-dates.ts";
import { emitSeoFiles } from "../src/compile/seo-files.ts";

it("dates a page only once its record has changed, and lists short histories", () => {
  const dir = mkdtempSync(join(tmpdir(), "seo-"));
  try {
    const pages = ["a", "b"].map((slug) => ({ path: `/story/${slug}`, record: `${slug}.json` }));
    const run = (day: string) => datePages(join(dir, "dates.json"), dir, pages, day);
    writeFileSync(join(dir, "a.json"), "1");
    writeFileSync(join(dir, "b.json"), "1");
    expect(run("2026-12-01").size).toBe(0);
    writeFileSync(join(dir, "b.json"), "2");
    expect([...run("2026-12-02")]).toEqual([["/story/b", "2026-12-02"]]);
    const dates = run("2026-12-03");
    expect([...dates]).toEqual([["/story/b", "2026-12-02"]]);

    const stats = {
      politiesCount: 1,
      citiesCount: 1,
      languagesCount: 1,
      dossiersCount: 0,
      beaconsCount: 0,
      trailsCount: 0,
      entitiesCount: 0,
      lettersCount: 0,
      aksharaBooksCount: 0,
      aksharaTablesCount: 0,
      museumCount: 0,
    };
    const stories = ["a", "b"].map((slug) => ({ slug, title: `Story ${slug}`, dek: "A dek." }));
    emitSeoFiles(dir, "https://x.test", dates, {
      stats,
      stories,
      dossiers: [],
      trails: [],
      entitySlugs: [],
      politySlugs: [],
    });
    const sitemap = readFileSync(join(dir, "sitemap.xml"), "utf8");
    expect(sitemap).toContain("<loc>https://x.test/stories</loc>");
    for (const page of ["entity", "world", "world/1500", "world/500-bce"]) {
      expect(sitemap).toContain(`<loc>https://x.test/${page}</loc>`);
    }
    expect(sitemap).toMatch(/story\/a<\/loc>\s*<\/url>/);
    expect(sitemap).toMatch(/story\/b<\/loc>\s*<lastmod>2026-12-02<\/lastmod>/);
    expect(readFileSync(join(dir, "llms.txt"), "utf8")).toContain("(https://x.test/story/a)");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
