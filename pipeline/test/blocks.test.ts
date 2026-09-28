import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Block, BlockSchema } from "@palimpsest/contracts";
import { buildBlock, fetchLabels, happensIn } from "../src/graph";
import {
  type HttpClient,
  type Infobox,
  parseEntity,
  readInfobox,
  type WikidataEntity,
} from "../src/sources";
import { Vault } from "../src/vault";
import { loadHtml } from "./helpers";

const TODAY = "2026-09-28";
const WIKIDATA = "https://www.wikidata.org/w/api.php";
const ENCODER = new TextEncoder();

const waynaDaga = await loadHtml("infobox-wayna-daga.json");
const revolutionibus = await loadHtml("infobox-de-revolutionibus.json");

interface RawSnak {
  snaktype: string;
  datatype: string;
  datavalue: { type: string; value: unknown };
}

function itemSnak(id: string): RawSnak {
  return {
    snaktype: "value",
    datatype: "wikibase-item",
    datavalue: { type: "wikibase-entityid", value: { "entity-type": "item", id } },
  };
}

function yearSnak(year: number): RawSnak {
  return {
    snaktype: "value",
    datatype: "time",
    datavalue: {
      type: "time",
      value: {
        time: `+${String(year).padStart(4, "0")}-00-00T00:00:00Z`,
        precision: 9,
        calendarmodel: "http://www.wikidata.org/entity/Q1985727",
        timezone: 0,
        before: 0,
        after: 0,
      },
    },
  };
}

function monolingualSnak(text: string, language: string): RawSnak {
  return {
    snaktype: "value",
    datatype: "monolingualtext",
    datavalue: { type: "monolingualtext", value: { text, language } },
  };
}

interface RawStatement {
  rank: string;
  mainsnak: RawSnak;
  qualifiers?: Record<string, RawSnak[]>;
}

function claim(snak: RawSnak, qualifiers?: Record<string, RawSnak[]>): RawStatement {
  return { rank: "normal", mainsnak: snak, ...(qualifiers === undefined ? {} : { qualifiers }) };
}

function wikidataEntity(
  id: string,
  label: string,
  claims: Record<string, RawStatement[]>,
): WikidataEntity {
  return parseEntity({ id, lastrevid: 1, labels: { en: { value: label } }, claims });
}

const RECORDS: Record<string, string> = {
  "Ethiopian Empire": "ethiopian-empire",
  "Portuguese Empire": "portuguese-empire",
  "Adal Sultanate": "adal-sultanate",
  "Ottoman Empire": "ottoman-empire",
  "Gelawdewos of Ethiopia": "gelawdewos-of-ethiopia",
  "Ahmad ibn Ibrahim al-Ghazi": "ahmad-ibn-ibrahim-al-ghazi",
};

function resolveParty(title: string): string | undefined {
  return RECORDS[title];
}

function asBattle(block: Block | undefined): Extract<Block, { kind: "battle" }> {
  if (block === undefined || block.kind !== "battle") throw new Error("expected a battle block");
  return block;
}

function asWork(block: Block | undefined): Extract<Block, { kind: "work" }> {
  if (block === undefined || block.kind !== "work") throw new Error("expected a work block");
  return block;
}

describe("buildBlock battle", () => {
  const infobox = readInfobox(waynaDaga);
  const battleEntity = wikidataEntity("Q957263", "Battle of Wayna Daga", {
    P31: [claim(itemSnak("Q178561"))],
  });

  test("reads two sides, their parties and their records from the infobox links", () => {
    const block = asBattle(
      buildBlock(battleEntity, infobox, "Battle of Wayna Daga", resolveParty, new Map()),
    );
    expect(block.sides).toHaveLength(2);
    expect(block.sides[0]?.parties.map((party) => party.name)).toEqual([
      "Ethiopian Empire",
      "Portuguese Empire",
    ]);
    expect(block.sides[0]?.parties.map((party) => party.record)).toEqual([
      "ethiopian-empire",
      "portuguese-empire",
    ]);
    expect(block.sides[1]?.parties.map((party) => party.name)).toEqual([
      "Adal Sultanate",
      "Ottoman Empire",
    ]);
  });

  test("parses each separately-counted strength arm with its source evidence", () => {
    const block = asBattle(
      buildBlock(battleEntity, infobox, "Battle of Wayna Daga", resolveParty, new Map()),
    );
    expect(block.sides[0]?.strength.map((q) => [q.value, q.unit])).toEqual([
      [8000, "infantry"],
      [500, "cavalry"],
      [70, "Portuguese arquebusiers"],
      [60, "Portuguese cavalry"],
    ]);
    expect(block.sides[0]?.strength[0]?.evidence).toBe("Battle of Wayna Daga");
  });

  test("keeps the parseable losses and the source's word-only line", () => {
    const block = asBattle(
      buildBlock(battleEntity, infobox, "Battle of Wayna Daga", resolveParty, new Map()),
    );
    expect(block.sides[0]?.losses.map((q) => [q.value, q.unit])).toEqual([
      [4, "Portuguese killed"],
    ]);
    expect(block.sides[0]?.lossesText?.text).toBe("Unknown");
    expect(block.sides[1]?.lossesText?.text).toBe(
      "Extensive; over half of the army killed or captured",
    );
  });

  test("names the commanders from the pipe-rendered links", () => {
    const block = asBattle(
      buildBlock(battleEntity, infobox, "Battle of Wayna Daga", resolveParty, new Map()),
    );
    expect(block.sides[0]?.commanders.map((party) => party.name)).toEqual(["Gelawdewos"]);
    expect(block.sides[1]?.commanders.map((party) => party.name)).toEqual(["Ahmad ibn Ibrahim"]);
    expect(block.sides[0]?.commanders[0]?.record).toBe("gelawdewos-of-ethiopia");
  });

  test("keeps the result verbatim and names the winner it implies", () => {
    const block = asBattle(
      buildBlock(battleEntity, infobox, "Battle of Wayna Daga", resolveParty, new Map()),
    );
    expect(block.result?.text).toBe("Ethiopian–Portuguese victory");
    expect(block.result?.evidence).toBe("Battle of Wayna Daga");
    expect(block.winner).toBe(0);
  });

  test("falls back to Wikidata P710/P4791 when the infobox omits commanders", () => {
    const bare: Infobox = {
      template: "Infobox military conflict",
      params: {
        combatant1: "[[Ethiopian Empire]]",
        combatant2: "[[Adal Sultanate]]",
      },
    };
    const withParticipants = wikidataEntity("Q957263", "Battle of Wayna Daga", {
      P31: [claim(itemSnak("Q178561"))],
      P710: [
        claim(itemSnak("Q207521"), { P4791: [itemSnak("Q887847")] }),
        claim(itemSnak("Q2365048"), { P4791: [itemSnak("Q335728")] }),
      ],
    });
    const labels = new Map([
      ["Q207521", "Ethiopian Empire"],
      ["Q2365048", "Adal Sultanate"],
      ["Q887847", "Gelawdewos"],
      ["Q335728", "Ahmad ibn Ibrahim al-Ghazi"],
    ]);
    const block = asBattle(buildBlock(withParticipants, bare, "battle", resolveParty, labels));
    expect(block.sides[0]?.commanders.map((party) => party.name)).toEqual(["Gelawdewos"]);
    expect(block.sides[1]?.commanders.map((party) => party.name)).toEqual([
      "Ahmad ibn Ibrahim al-Ghazi",
    ]);
  });

  test("gives each line its own record when one line carries two links", () => {
    const records: Record<string, string> = { A: "rec-a", B: "rec-b", C: "rec-c", D: "rec-d" };
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: { combatant1: "[[A]] and [[B]]<br>[[C]]", combatant2: "[[D]]" },
    };
    const block = asBattle(
      buildBlock(battleEntity, infobox, "battle", (title) => records[title], new Map()),
    );
    expect(block.sides[0]?.parties).toEqual([
      { name: "A and B", record: "rec-a" },
      { name: "C", record: "rec-c" },
    ]);
  });

  test("ignores a link inside a ref when recording a party", () => {
    const records: Record<string, string> = {
      A: "rec-a",
      C: "rec-c",
      X: "rec-x",
      D: "rec-d",
    };
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: { combatant1: "[[A]]<ref>[[X]]</ref><br>[[C]]", combatant2: "[[D]]" },
    };
    const block = asBattle(
      buildBlock(battleEntity, infobox, "battle", (title) => records[title], new Map()),
    );
    expect(block.sides[0]?.parties.map((party) => party.record)).toEqual(["rec-a", "rec-c"]);
  });

  test("keeps a strength unit over the contract limit as verbatim text", () => {
    const unit = "x".repeat(93);
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: {
        combatant1: "[[Ethiopian Empire]]",
        combatant2: "[[Adal Sultanate]]",
        strength1: `1,000 ${unit}`,
      },
    };
    const block = asBattle(buildBlock(battleEntity, infobox, "battle", resolveParty, new Map()));
    expect(block.sides[0]?.strength).toEqual([]);
    expect(block.sides[0]?.strengthText?.text).toBe(`1,000 ${unit}`);
  });

  test("never takes a heading line such as 'Supported by:' for a party", () => {
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: {
        combatant1: "[[Holy Roman Empire]]",
        combatant2: "[[Ottoman Empire]]<br>'''Supported by:'''<br>[[Kingdom of France]]",
      },
    };
    const block = asBattle(buildBlock(battleEntity, infobox, "battle", resolveParty, new Map()));
    expect(block.sides[1]?.parties.map((party) => party.name)).toEqual([
      "Ottoman Empire",
      "Kingdom of France",
    ]);
  });

  test("keeps a strength divided under headings verbatim, with no figures to sum", () => {
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: {
        combatant1: "[[Vijayanagara Empire]]",
        combatant2: "[[Bijapur Sultanate]]",
        strength1:
          "'''Contemporary sources:'''<br>32,000 cavalry<br>550 elephants<br>'''Modern estimates:'''<br>30,000 troops",
        strength2: "120,000 infantry<br>18,000 cavalry",
      },
    };
    const block = asBattle(buildBlock(battleEntity, infobox, "battle", resolveParty, new Map()));
    expect(block.sides[0]?.strength).toEqual([]);
    expect(block.sides[0]?.strengthText?.text).toBe(
      "Contemporary sources: 32,000 cavalry, 550 elephants; Modern estimates: 30,000 troops",
    );
    expect(block.sides[1]?.strength.map((quantity) => quantity.value)).toEqual([120_000, 18_000]);
  });

  test("shortens verbatim source text at a word with an ellipsis", () => {
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: {
        combatant1: "[[Ethiopian Empire]]",
        combatant2: "[[Adal Sultanate]]",
        casualties1: `word ${"long ".repeat(80)}end`,
      },
    };
    const block = asBattle(buildBlock(battleEntity, infobox, "battle", resolveParty, new Map()));
    const text = block.sides[0]?.lossesText?.text ?? "";
    expect(text.length).toBeLessThanOrEqual(300);
    expect(text.endsWith("…")).toBe(true);
  });

  test("builds no block when fewer than two sides carry parties", () => {
    const oneSided: Infobox = {
      template: "Infobox military conflict",
      params: { combatant1: "[[Ethiopian Empire]]" },
    };
    expect(buildBlock(battleEntity, oneSided, "battle", resolveParty, new Map())).toBeUndefined();
  });

  test("BlockSchema parses buildBlock output and refuses an invalid block", () => {
    const infobox: Infobox = {
      template: "Infobox military conflict",
      params: { combatant1: "[[Ethiopian Empire]]", combatant2: "[[Adal Sultanate]]" },
    };
    const built = buildBlock(battleEntity, infobox, "battle", resolveParty, new Map());
    expect(BlockSchema.safeParse(built).success).toBe(true);
    expect(BlockSchema.safeParse({ kind: "battle", sides: [] }).success).toBe(false);
  });
});

describe("buildBlock work", () => {
  const revolutionibusEntity = wikidataEntity("Q845981", "De revolutionibus orbium coelestium", {
    P31: [claim(itemSnak("Q47461344"))],
    P50: [claim(itemSnak("Q619"))],
    P407: [claim(itemSnak("Q397"))],
    P136: [claim(itemSnak("Q384515"))],
    P1476: [claim(monolingualSnak("De Revolutionibus Orbium Coelestium", "la"))],
  });
  const labels = new Map([
    ["Q619", "Nicolaus Copernicus"],
    ["Q397", "Latin"],
    ["Q384515", "treatise"],
  ]);

  test("reads title, author, language and form from Wikidata with the pinned labels", () => {
    const block = asWork(
      buildBlock(
        revolutionibusEntity,
        readInfobox(revolutionibus),
        "De revolutionibus orbium coelestium",
        resolveParty,
        labels,
      ),
    );
    expect(block.title).toBe("De Revolutionibus Orbium Coelestium");
    expect(block.author?.name).toBe("Nicolaus Copernicus");
    expect(block.language).toBe("Latin");
    expect(block.form).toBe("treatise");
  });

  test("still builds from P31 when the article carries no infobox", () => {
    const block = asWork(
      buildBlock(revolutionibusEntity, undefined, "De revolutionibus", resolveParty, labels),
    );
    expect(block.title).toBe("De Revolutionibus Orbium Coelestium");
  });
});

describe("buildBlock other kinds and gaps", () => {
  test("returns undefined for a kind whose block has not landed yet", () => {
    const human = wikidataEntity("Q5", "Human", { P31: [claim(itemSnak("Q5"))] });
    expect(buildBlock(human, undefined, "human", resolveParty, new Map())).toBeUndefined();
  });

  test("reads treaty parties and place from the treaty infobox", () => {
    const treaty = wikidataEntity("Q1", "Treaty", {});
    const infobox: Infobox = {
      template: "Infobox treaty",
      params: {
        parties: "[[Kingdom of England]]<br />[[Kingdom of France]]",
        location_signed: "[[London]]",
      },
    };
    const block = buildBlock(treaty, infobox, "treaty", resolveParty, new Map());
    expect(block?.kind).toBe("treaty");
    if (block?.kind !== "treaty") throw new Error("expected a treaty block");
    expect(block.parties.map((party) => party.name)).toEqual([
      "Kingdom of England",
      "Kingdom of France",
    ]);
    expect(block.place?.name).toBe("London");
  });

  test("reads treaty parties from signatories when the parties field is absent", () => {
    const treaty = wikidataEntity("Q1", "Treaty", {});
    const infobox: Infobox = {
      template: "Infobox treaty",
      params: { signatories: "[[Kingdom of England]]<br />[[Kingdom of France]]" },
    };
    const block = buildBlock(treaty, infobox, "treaty", resolveParty, new Map());
    if (block?.kind !== "treaty") throw new Error("expected a treaty block");
    expect(block.parties.map((party) => party.name)).toEqual([
      "Kingdom of England",
      "Kingdom of France",
    ]);
  });

  test("reads a disaster's hazard, place and deaths", () => {
    const quake = wikidataEntity("Q2", "Earthquake", {});
    const infobox: Infobox = {
      template: "Infobox earthquake",
      params: { place: "[[Lisbon]]", deaths: "12,000 people" },
    };
    const block = buildBlock(quake, infobox, "earthquake", resolveParty, new Map());
    expect(block?.kind).toBe("disaster");
    if (block?.kind !== "disaster") throw new Error("expected a disaster block");
    expect(block.hazard).toBe("earthquake");
    expect(block.place?.name).toBe("Lisbon");
    expect(block.deaths?.value).toBe(12000);
  });

  test("keeps a disaster's second figure beside the first", () => {
    const quake = wikidataEntity("Q2", "Earthquake", {});
    const infobox: Infobox = {
      template: "Infobox earthquake",
      params: { casualties: "16,000 killed<br>500 missing" },
    };
    const block = buildBlock(quake, infobox, "earthquake", resolveParty, new Map());
    if (block?.kind !== "disaster") throw new Error("expected a disaster block");
    expect(block.deaths?.value).toBe(16000);
    expect(block.deathsText?.text).toBe("500 missing");
  });

  test("names a winner only from '<side> victory', never from a defeat", () => {
    const entity = wikidataEntity("Q3", "A battle", {});
    const sides = { combatant1: "[[Ethiopian Empire]]", combatant2: "[[Adal Sultanate]]" };
    const defeat = buildBlock(
      entity,
      { template: "Infobox military conflict", params: { ...sides, result: "Adal defeat" } },
      "battle",
      resolveParty,
      new Map(),
    );
    if (defeat?.kind !== "battle") throw new Error("expected a battle block");
    expect(defeat.winner).toBeUndefined();
    expect(defeat.result?.text).toBe("Adal defeat");
    const victory = buildBlock(
      entity,
      {
        template: "Infobox military conflict",
        params: { ...sides, result: "Decisive Adal victory<br>End of the campaign" },
      },
      "battle",
      resolveParty,
      new Map(),
    );
    if (victory?.kind !== "battle") throw new Error("expected a battle block");
    expect(victory.winner).toBe(1);
    expect(victory.result?.text).toBe("Decisive Adal victory; End of the campaign");
  });

  test("reads disaster casualties through the same figures path as strength", () => {
    const quake = wikidataEntity("Q2", "Earthquake", {});
    const infobox: Infobox = {
      template: "Infobox flood",
      params: { casualties: "10,000 people" },
    };
    const block = buildBlock(quake, infobox, "flood", resolveParty, new Map());
    if (block?.kind !== "disaster") throw new Error("expected a disaster block");
    expect(block.deaths?.value).toBe(10000);
  });

  test("keeps a disaster deaths unit over the contract limit as verbatim text", () => {
    const unit = "x".repeat(93);
    const quake = wikidataEntity("Q2", "Earthquake", {});
    const infobox: Infobox = {
      template: "Infobox earthquake",
      params: { deaths: `1 ${unit}` },
    };
    const block = buildBlock(quake, infobox, "earthquake", resolveParty, new Map());
    if (block?.kind !== "disaster") throw new Error("expected a disaster block");
    expect(block.deaths).toBeUndefined();
    expect(block.deathsText?.text).toBe(`1 ${unit}`);
  });
});

describe("fetchLabels", () => {
  const roots: string[] = [];
  const vaults: Vault[] = [];

  afterAll(async () => {
    for (const vault of vaults) vault.close();
    for (const root of roots) await rm(root, { recursive: true, force: true });
  });

  interface FakeHttp extends HttpClient {
    requests: string[];
  }

  function fakeHttp(entities: Record<string, unknown>): FakeHttp {
    const requests: string[] = [];
    return {
      requests,
      maxAttempts: 1,
      async sleep() {},
      async getBytes(url: string) {
        requests.push(url);
        const ids = new URL(url).searchParams.get("ids")?.split("|") ?? [];
        const selected: Record<string, unknown> = {};
        for (const id of ids) selected[id] = entities[id];
        return ENCODER.encode(JSON.stringify({ entities: selected }));
      },
    };
  }

  test("resolves several items in one batched request", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-blocks-"));
    roots.push(root);
    const vault = new Vault(root);
    vaults.push(vault);
    const http = fakeHttp({
      Q619: { id: "Q619", lastrevid: 3, labels: { en: { value: "Nicolaus Copernicus" } } },
      Q397: { id: "Q397", lastrevid: 4, labels: { en: { value: "Latin" } } },
    });

    const labels = await fetchLabels({ vault, http, today: TODAY }, ["Q619", "Q397"]);

    expect(labels.get("Q619")).toBe("Nicolaus Copernicus");
    expect(labels.get("Q397")).toBe("Latin");
    expect(http.requests).toHaveLength(1);
    expect(http.requests[0]?.startsWith(WIKIDATA)).toBe(true);
  });
});

describe("happensIn", () => {
  const band = { start: 1401, end: 1450 };

  test("a battle dated before the unit earns no block; one inside it does", () => {
    const kosovo = wikidataEntity("Q1", "Battle of Kosovo", { P585: [claim(yearSnak(1389))] });
    const ankara = wikidataEntity("Q2", "Battle of Ankara", { P585: [claim(yearSnak(1402))] });
    expect(happensIn(kosovo, band)).toBe(false);
    expect(happensIn(ankara, band)).toBe(true);
  });

  test("a span meeting the unit counts, and an item with no dates is not judged", () => {
    const war = wikidataEntity("Q3", "A long war", {
      P580: [claim(yearSnak(1394))],
      P582: [claim(yearSnak(1402))],
    });
    const later = wikidataEntity("Q4", "A later chronicle", { P577: [claim(yearSnak(1655))] });
    expect(happensIn(war, band)).toBe(true);
    expect(happensIn(later, band)).toBe(false);
    expect(happensIn(wikidataEntity("Q5", "Undated", {}), band)).toBe(true);
  });
});
