import { existsSync, readFileSync } from "node:fs";
import {
  type BridgeCard,
  type ConnectionArc,
  type Coords,
  CultureQueryResponseSchema,
  type Dossier,
  isoYear,
  type PolityBrief,
  PrimarySourceNoteSchema,
  type Year,
} from "@palimpsest/schema";
import { describe, expect, it, vi } from "vitest";
import {
  distinctWorks,
  readableDescription,
  readableExcerpt,
  readableNote,
} from "../src/lib/culture-text.ts";
import {
  ageIn,
  bareTitle,
  bridgeNote,
  parseNoteYear,
  splitCausalBeats,
} from "../src/lib/dossier-view.ts";
import { arcsToGeoJson } from "../src/lib/geo-arcs.ts";
import { bridgeView, MAP, polityToneExpression } from "../src/lib/glaze.ts";
import { atlasAddress } from "../src/lib/home.ts";
import { ageAt, overlapYears, readDateLabel } from "../src/lib/lifespan.ts";
import { fittedZoom, mapLibreGlobe, openingZoom, stanceOf } from "../src/lib/map-view.ts";
import { nearNames } from "../src/lib/near-spelling.ts";
import { exportNotebook, readNotebook } from "../src/lib/notebook.ts";
import { atlasFiles } from "../src/lib/offline-atlas.ts";
import { placePlateLabels } from "../src/lib/plate-labels.ts";
import { buildRealmTimeline, computeAxisTicks } from "../src/lib/realm-timeline.ts";
import { searchHitHref } from "../src/lib/search-href.ts";
import { findNearestSeaBasin, placeSeaLabels } from "../src/lib/seas.ts";
import { searchDescription, searchTitle } from "../src/lib/seo-text.ts";
import { apart, isLand, seaLane } from "../src/lib/server/sea-lanes.ts";
import { nextTextSize, savedTextSize } from "../src/lib/text-size.ts";
import { headImage, responsiveImage } from "../src/lib/wikimedia-thumb.ts";
import { decide, parseByteRange } from "../src/service-worker/route.ts";

const card = (over: Partial<BridgeCard>): BridgeCard => ({
  slug: "x",
  title: "X",
  subtitle: "Y",
  eraLabel: "Z",
  focalYear: -10,
  region: "europe",
  whyRelated: "Unexpected Rhyme via winter across centuries and continents.",
  ...over,
});

describe("Glaze reading rules", () => {
  it("splits causal beats only when all four markers appear in order", () => {
    const beats = splitCausalBeats(
      "Trigger: monsoon reversal. Mechanism: a round trip ate a year. Shockwave: factors lent alone. Echo: joint-stock capital.",
    );
    expect(beats?.map((b) => b.label)).toEqual([
      "Trigger",
      "How it worked",
      "What followed",
      "What lasted",
    ]);
    expect(beats?.[0]?.text).toBe("Monsoon reversal.");
    expect(splitCausalBeats("Echo: late. Trigger: early. Mechanism: m. Shockwave: s.")).toBeNull();
    expect(splitCausalBeats("Trigger: only one marker here.")).toBeNull();
  });

  it("hides single-word rhymes, never shows rhyme template text, and counts across year zero", () => {
    expect(
      bridgeView(card({ bridgeKind: "unexpected-rhyme", sharedSignal: "Shared thread: winter" })),
    ).toBeNull();
    expect(
      bridgeView(
        card({ bridgeKind: "unexpected-rhyme", sharedSignal: "Shared thread: Byzantine Empire" }),
      )?.tag,
    ).toBe("Unexpected rhyme: Byzantine Empire");
    expect(bridgeNote(card({ bridgeKind: "unexpected-rhyme" }), 10)).toBe("19 years apart");
    expect(ageIn(5, -5)).toBe(9);
  });

  it("makes tone 0 the map fallback so the largest list is never inlined", () => {
    expect(polityToneExpression([["A", "B"], ["C"], [], [], [], [], [], []])).toEqual([
      "match",
      ["get", "name"],
      ["C"],
      MAP.tones[1],
      MAP.tones[0],
    ]);
  });

  it("matches open-ocean coordinates to named sea basins and curated trail slugs", () => {
    const med = findNearestSeaBasin([16, 35]);
    expect(med.name).toBe("Mediterranean Sea");
    expect(med.trailSlugs.length).toBeGreaterThanOrEqual(2);

    const arabian = findNearestSeaBasin([62, 15]);
    expect(arabian.name).toBe("Arabian Sea");
    expect(arabian.trailSlugs).toContain("monsoon-mosque-and-script");

    const pacific = findNearestSeaBasin([-150, 10]);
    expect(pacific.name).toBe("Pacific Ocean");
  });

  it("sets sea names only where the whole name fits and clears its neighbours (phone map crowding)", () => {
    const sea = (name: string, x: number, y: number, ocean = false) => ({ name, x, y, ocean });
    const placed = placeSeaLabels(
      [
        sea("Black Sea", 140, 130),
        sea("Caspian Sea", 220, 140), // ran into the Black Sea on a 390px phone
        sea("Mediterranean Sea", 60, 230), // centre inside the map, name hanging off its left edge
        sea("Indian Ocean", 330, 520, true), // wide-spaced ocean name off the right edge
        sea("Red Sea", 150, 330),
        sea("Arabian Sea", 300, 360),
      ],
      [{ x: 300, y: 362, w: 80 }],
      { width: 390, height: 700 },
    );
    expect(placed.map((p) => p.name)).toEqual(["Black Sea", "Red Sea"]);
  });

  it("routes slugged polity search hits to the Realm Almanac broadsheet and keeps coord fallback otherwise", () => {
    expect(
      searchHitHref({
        id: "polity:mughal-empire",
        kind: "polity",
        title: "Mughal Empire",
        subtitle: "South Asia",
        slug: "mughal-empire",
        coords: [77.2, 28.6],
        year: 1600,
      }),
    ).toBe("/polity/mughal-empire");
    expect(
      searchHitHref({
        id: "polity:unknown",
        kind: "polity",
        title: "Unknown Polity",
        subtitle: "Unknown",
        coords: [77.2, 28.6],
        year: 1500,
      }),
    ).toBe("/atlas?ground=28.6,77.2&year=1500&lens=peoples");
  });

  it("keeps a story's own lineage and court figures out of a realm's ruler list", () => {
    const brief = {
      name: "Mughal Empire",
      from: 1526,
      to: 1858,
      rulers: [],
      turningPoints: [],
      almanac: {
        warsAndShocks: [],
        rulerProfiles: [
          { name: "Akbar", role: "Third Mughal emperor", reignLabel: "r. 1556–1605 CE" },
          {
            name: "Gulbadan Begum",
            role: "Mughal princess and chronicler",
            reignLabel: "1523–1603 CE",
          },
        ],
      },
    } as unknown as PolityBrief;
    const dossier = {
      lineageKind: "dynasty",
      dynastyTree: [
        {
          id: "s",
          name: "Shahaji Bhonsle",
          role: "Maratha general",
          reignLabel: "1624–1664",
          startYear: 1624,
          endYear: 1664,
        },
      ],
    } as unknown as Dossier;
    const rulers = buildRealmTimeline({ brief, dossier }).rulers;
    expect(rulers.map((r) => [r.name, r.isReign])).toEqual([
      ["Gulbadan Begum", false],
      ["Akbar", true],
    ]);
  });

  it("labels a realm's axis with round years, never quarters of its span", () => {
    expect(computeAxisTicks(1594 as Year, 1818 as Year)).toEqual([1600, 1650, 1700, 1750, 1800]);
    expect(computeAxisTicks(-250 as Year, 120 as Year)).toEqual([-200, -100, 1, 100]);
    expect(computeAxisTicks(1803 as Year, 1818 as Year)).toEqual([1805, 1810, 1815]);
  });

  it("parses primary-source year labels across BCE/CE and falls back on ordinals or invalid years", () => {
    expect(parseNoteYear("1605 CE", 1600)).toBe(1605);
    expect(parseNoteYear("c. 44 BCE", 100)).toBe(-44);
    expect(parseNoteYear("44–30 BCE", 100)).toBe(-44);
    expect(parseNoteYear("16th century BCE", 1550)).toBe(1550);
    expect(parseNoteYear("5000 BCE", 1550)).toBe(1550);
    expect(parseNoteYear("0 CE", 1550)).toBe(1550);

    expect(
      PrimarySourceNoteSchema.safeParse({
        id: "n1",
        workTitle: "Baburnama",
        author: "Zahir al-Din Babur",
        yearLabel: "1526 CE",
        passage:
          "In the month of Ramadan we set out from Kabul toward Hindustan across the passes.",
        insight: "First-person Turko-Persian memoir anchoring the early Mughal campaign narrative.",
        sourceUrl: "https://en.wikisource.org/wiki/Baburnama",
        citationId: "src-1",
      }).success,
    ).toBe(true);
    expect(
      CultureQueryResponseSchema.safeParse({
        schemaVersion: 1,
        source: "static-shard",
        year: 1605,
        window: 2,
        total: 0,
        facets: {
          media: {
            book: 0,
            letter: 0,
            "poem-essay-speech": 0,
            "art-architecture": 0,
            "music-audio": 0,
            cinema: 0,
            "map-science": 0,
            document: 0,
          },
          regions: {
            europe: 0,
            americas: 0,
            "south-asia": 0,
            "central-asia-steppe": 0,
            "east-asia": 0,
            "southeast-asia-oceania": 0,
            "west-asia-north-africa": 0,
            africa: 0,
          },
        },
        works: [],
        sources: [],
      }).success,
    ).toBe(true);
  });
});

describe("bareTitle", () => {
  it("drops a date that only repeats the year beside it, and keeps one that is part of the name", () => {
    expect(bareTitle("1543 CE: Revolutions in Sky, Body & Gunpowder")).toBe(
      "Revolutions in Sky, Body & Gunpowder",
    );
    expect(bareTitle("1545–1576 Cocoliztli Epidemics: Mesoamerica's Cataclysm (1545)")).toBe(
      "Cocoliztli Epidemics: Mesoamerica's Cataclysm",
    );
    expect(bareTitle("1001 Nights in Baghdad")).toBe("1001 Nights in Baghdad");
  });
});

describe("text size with storage blocked", () => {
  it("opens at the default size and still steps, instead of crashing the page", () => {
    const blocked = {
      getItem: () => {
        throw new DOMException("denied", "SecurityError");
      },
      setItem: () => {
        throw new DOMException("denied", "SecurityError");
      },
    };
    vi.stubGlobal("localStorage", blocked);
    try {
      expect(savedTextSize()).toBe(1);
      expect(nextTextSize(1)).toBe(1.1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("readableExcerpt", () => {
  it("drops a scanner's library notice and OCR noise, and keeps the work's own words", () => {
    expect(
      readableExcerpt("Google This is a digital copy of a book that was preserved"),
    ).toBeNull();
    expect(
      readableExcerpt("first .viaked t^eitian^theiriP^il history may l^asiH^ wqfdai<t%^>"),
    ).toBeNull();
    expect(readableExcerpt("My lord, out of the love I beare to some of youere frends")).toBe(
      "My lord, out of the love I beare to some of youere frends",
    );
  });
});

describe("culture entries shown once and only with real words", () => {
  it("folds a work catalogued twice, under swapped titles, a volume number or one picture", () => {
    const works = [
      { title: "Malay Annals (Sejarah Melayu)", creator: "Tun Sri Lanang (tr. John Leyden)" },
      { title: "The Ain-i-Akbari, Vol. 1", creator: "Abu'l-Fazl ibn Mubarak (tr. H. Blochmann)" },
      {
        title: "Mughal Prince & Persian Ambassador",
        creator: "Mughal court",
        imageUrl: "https://x/1.jpg",
      },
      { title: "Portrait of a Man", creator: "Anonymous" },
      { title: "Sulalatus Salatin (Malay Annals)", creator: "Tun Sri Lanang" },
      { title: "Ain-i-Akbari (Institutes of Akbar)", creator: "Abu'l-Fazl ibn Mubarak" },
      {
        title: "Reception of a Persian Ambassador",
        creator: "The Met",
        imageUrl: "https://x/1.jpg",
      },
      { title: "Portrait of a Man", creator: "Anonymous" },
      { title: "Don Quixote", creator: "Miguel de Cervantes" },
    ];
    expect(distinctWorks(works).map((w) => w.title)).toEqual([
      "Malay Annals (Sejarah Melayu)",
      "The Ain-i-Akbari, Vol. 1",
      "Mughal Prince & Persian Ambassador",
      "Portrait of a Man",
      "Portrait of a Man",
      "Don Quixote",
    ]);
  });

  it("drops a note that only says no note could be written, and an edition's title", () => {
    expect(
      readableNote(
        "The available excerpt contains only digitization notices, so it offers no grounded testimony.",
      ),
    ).toBeNull();
    expect(readableNote("This anonymous warning to Lord Monteagle revealed the plot.")).toBe(
      "This anonymous warning to Lord Monteagle revealed the plot.",
    );
    expect(readableDescription("Original title: Дон Кихот")).toBeNull();
    expect(readableDescription("Safavid-era Caspian ceramic dish")).toBe(
      "Safavid-era Caspian ceramic dish",
    );
  });
});

describe("placePlateLabels", () => {
  it("letters the story's place first, flips at the frame edge and leaves out a name with no room", () => {
    const frame = { width: 200, height: 100 };
    const placed = placePlateLabels(
      [
        { name: "Cairo", x: 190, y: 50, width: 30, height: 14 },
        { name: "Mali", x: 100, y: 50, width: 40, height: 14, focal: true },
        { name: "Niani", x: 100, y: 52, width: 60, height: 120 },
      ],
      frame,
    );
    expect(placed.map((p) => p.name)).toEqual(["Mali", "Cairo"]);
    expect(placed.find((p) => p.name === "Cairo")?.side).toBe("left");
  });
});

describe("the globe drawn before the map starts", () => {
  it("is MapLibre's own size: about 275px in radius at zoom 2.05", () => {
    const globe = mapLibreGlobe([45, 22], 2.05, 1000, 700);
    expect(globe([45, 22])).toEqual([500, 350]);
    const xs = Array.from({ length: 90 }, (_, i) => globe([45 + i, 0])?.[0] ?? 0);
    expect(Math.max(...xs) - 500).toBeGreaterThan(260);
    expect(Math.max(...xs) - 500).toBeLessThan(290);
  });

  it("frames a whole globe to its pane and leaves a close-up alone", () => {
    expect(openingZoom(2000, 1400)).toBeCloseTo(2.055, 2);
    expect(fittedZoom(2.9, 500, 700)).toBeLessThan(2.05);
    expect(fittedZoom(4, 500, 700)).toBe(4);
  });

  it("follows the map to where it has moved, lifted by the padding at its foot", () => {
    const map = {
      getCenter: () => ({ lng: -99, lat: 14 }),
      getZoom: () => 4.4,
      getPadding: () => ({ top: 0, bottom: 48 }),
    };
    expect(stanceOf(map)).toEqual({ center: [-99, 14], zoom: 4.4, lift: 24 });
  });
});

describe("responsiveImage", () => {
  const base = "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Toru_Dutt_portrait.jpg";

  it("offers smaller standard Wikimedia widths, never wider than the stored thumbnail", () => {
    expect(responsiveImage(`${base}/960px-Toru_Dutt_portrait.jpg`)).toEqual({
      src: `${base}/330px-Toru_Dutt_portrait.jpg`,
      srcset: `${base}/330px-Toru_Dutt_portrait.jpg 330w, ${base}/500px-Toru_Dutt_portrait.jpg 500w, ${base}/960px-Toru_Dutt_portrait.jpg 960w`,
    });
    expect(responsiveImage(`${base}/500px-Toru_Dutt_portrait.jpg`).srcset).not.toContain("960px");
  });

  it("leaves originals, small thumbnails and other hosts untouched", () => {
    for (const url of [
      "https://upload.wikimedia.org/wikipedia/commons/a/ab/Original_size_unknown.jpg",
      `${base}/330px-Toru_Dutt_portrait.jpg`,
      "https://images.metmuseum.org/CRDImages/ep/original/DT1502.jpg",
    ]) {
      expect(responsiveImage(url)).toEqual({ src: url });
    }
  });

  it("asks for a full-size original in standard widths, with a small copy first and the original kept", () => {
    const url = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Al-Ghazali.png";
    const at = (w: number) =>
      `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Al-Ghazali.png/${w}px-Al-Ghazali.png`;
    expect(headImage(url)).toEqual({
      image: { src: at(500), srcset: `${at(500)} 500w, ${at(960)} 960w` },
      first: at(330),
      original: url,
    });
    expect(headImage(`${base}/960px-Toru_Dutt_portrait.jpg`).first).toContain("/330px-");
    const met = "https://images.metmuseum.org/CRDImages/ep/original/DT1502.jpg";
    expect(headImage(met)).toEqual({ image: { src: met } });
  });

  it("writes BCE spans as ISO 8601 years, which count a year zero", () => {
    expect([-3400, -44, -1, 1, 628].map((y) => isoYear(y as Year))).toEqual([
      "-3399",
      "-0043",
      "0000",
      "0001",
      "0628",
    ]);
  });
});

describe("arcsToGeoJson", () => {
  const arc = (id: string): ConnectionArc => ({
    id,
    kind: "trade",
    lenses: ["routes"],
    from: { name: "Venice", coords: [12.3, 45.4] },
    to: { name: "Alexandria", coords: [29.9, 31.2] },
    yearSpan: [1500, 1550],
    label: "Spice run",
    summary: "Pepper by sea.",
    citations: ["src"],
  });
  const quiet = (fc: ReturnType<typeof arcsToGeoJson>) =>
    fc.features.map((f) => f.properties.quiet);

  it("fades only the routes that are not the open story's own, and none when no story is open", () => {
    expect(quiet(arcsToGeoJson([arc("own"), arc("other")], null, new Set(["own"])))).toEqual([
      0, 1,
    ]);
    expect(quiet(arcsToGeoJson([arc("own"), arc("other")], null))).toEqual([0, 0]);
  });
});

describe("old map links to the home page", () => {
  it("go to the atlas with their whole query, and a plain or tagged visit stays home", () => {
    expect(atlasAddress("?dossier=muziris-red-sea-60&year=60")).toBe(
      "/atlas?dossier=muziris-red-sea-60&year=60",
    );
    expect(atlasAddress("?surprise")).toBe("/atlas?surprise");
    expect(atlasAddress("")).toBeNull();
    expect(atlasAddress("?utm_source=letter")).toBeNull();
  });
});

describe("sea lanes on a cover", () => {
  const wet = (lane: Coords[]) => lane.filter((p) => !isLand(p)).length / lane.length;

  it("goes round Arabia and through the strait, not across the desert", () => {
    const lane = seaLane([35.47, 23.91], [76.21, 10.16]) ?? [];
    expect(wet(lane)).toBeGreaterThan(0.9);
    expect(lane.some((p) => apart(p, [43.3, 12.6]) < 1.5)).toBe(true);
  });

  it("crosses the date line instead of running round the world", () => {
    const lane = seaLane([121, 14.6], [-99.9, 16.8]) ?? [];
    expect(wet(lane)).toBeGreaterThan(0.9);
    expect(lane.some(([lon]) => Math.abs(lon) > 178)).toBe(true);
    expect(lane.every(([lon]) => Math.abs(lon) > 90)).toBe(true);
  });

  it("draws no lane where the way is over land", () => {
    expect(seaLane([108.9, 34.3], [66.9, 39.6])).toBeNull();
  });
});

describe("installable app manifest", () => {
  const webRoot = new URL("../", import.meta.url);
  const manifest = JSON.parse(
    readFileSync(new URL("static/manifest.webmanifest", webRoot), "utf8"),
  ) as {
    icons: { src: string; sizes: string; purpose: string }[];
    screenshots: { src: string; sizes: string }[];
    shortcuts: { url: string }[];
  };
  /** A PNG states its width and height in bytes 16-23 of its header. */
  const pngSize = (src: string) => {
    const bytes = readFileSync(new URL(`static${src}`, webRoot));
    return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
  };

  it("names only image files that exist at the size it claims (a renamed icon breaks install)", () => {
    for (const image of [...manifest.icons, ...manifest.screenshots]) {
      expect(pngSize(image.src), image.src).toBe(image.sizes);
    }
    const purposes = new Set(manifest.icons.map((icon) => `${icon.purpose} ${icon.sizes}`));
    for (const need of ["any 192x192", "any 512x512", "maskable 512x512"]) {
      expect(purposes.has(need), need).toBe(true);
    }
  });

  it("points every shortcut at a route the site builds", () => {
    for (const { url } of manifest.shortcuts) {
      const path = new URL(url, "https://palimpsest.world").pathname;
      const route = path === "/" ? "src/routes/+page.svelte" : `src/routes${path}/+page.svelte`;
      expect(existsSync(new URL(route, webRoot)), url).toBe(true);
    }
  });
});

describe("service worker decide", () => {
  const site = {
    origin: "https://palimpsest.world",
    dataOrigin: "",
    tileOrigin: "https://tiles.palimpsest.world",
    shellAssets: new Set(["/_app/immutable/start.js"]),
  };
  const req = (href: string, over: Partial<Parameters<typeof decide>[0]> = {}) =>
    decide(
      {
        method: "GET",
        hasRange: false,
        destination: "",
        mode: "cors",
        url: new URL(href),
        ...over,
      },
      site,
    );

  it("old query links go to the network first; plain pages answer from the device", () => {
    expect(req("https://palimpsest.world/polity?slug=rome", { mode: "navigate" })).toBe(
      "fresh-page",
    );
    expect(req("https://palimpsest.world/polity", { mode: "navigate" })).toBe("page");
  });

  it("tiles, Range, POST and media pass through untouched", () => {
    expect(req("https://palimpsest.world/tiles/world.pmtiles")).toBeNull();
    expect(req("https://tiles.palimpsest.world/a.pmtiles", { hasRange: true })).toBeNull();
    expect(req("https://palimpsest.world/api/v1/search", { method: "POST" })).toBeNull();
    expect(req("https://palimpsest.world/a.mp3", { destination: "audio" })).toBeNull();
  });

  it("byte ranges of a map archive go to the map store, on the tile host or the site", () => {
    const range = { hasRange: true };
    expect(req("https://tiles.palimpsest.world/tiles/modern-6026a356.pmtiles", range)).toBe("tile");
    expect(req("https://palimpsest.world/tiles/land-e40a08cc.pmtiles", range)).toBe("tile");
    expect(req("https://elsewhere.example/tiles/land.pmtiles", range)).toBeNull();
    expect(req("https://tiles.palimpsest.world/tiles/../secret.pmtiles", range)).toBeNull();
  });

  it("saves the land, coastline and every era, but leaves the relief to pieces kept while reading", () => {
    const files = atlasFiles(
      {
        landFile: "tiles/land-1.pmtiles",
        detailFile: "/tiles/detail-2.pmtiles",
        reliefFile: "tiles/relief-3.pmtiles",
        eras: [
          {
            id: "ancient",
            file: "tiles/ancient-4.pmtiles",
            startYear: -3400,
            endYear: 499,
            featureCount: 1,
          },
          {
            id: "modern",
            file: "tiles/modern-5.pmtiles",
            startYear: 500,
            endYear: 2024,
            featureCount: 1,
          },
        ],
      },
      "https://tiles.palimpsest.world",
    );
    expect(files).toEqual([
      "https://tiles.palimpsest.world/tiles/land-1.pmtiles",
      "https://tiles.palimpsest.world/tiles/detail-2.pmtiles",
      "https://tiles.palimpsest.world/tiles/ancient-4.pmtiles",
      "https://tiles.palimpsest.world/tiles/modern-5.pmtiles",
    ]);
  });

  it("reads only a single closed byte range", () => {
    expect(parseByteRange("bytes=0-16383")).toEqual({ start: 0, end: 16383 });
    expect(parseByteRange("bytes=100-")).toBeNull();
    expect(parseByteRange("bytes=0-1,5-9")).toBeNull();
    expect(parseByteRange("bytes=9-1")).toBeNull();
    expect(parseByteRange(null)).toBeNull();
  });

  it("shell files, data and pictures go to their stores", () => {
    expect(req("https://palimpsest.world/_app/immutable/start.js")).toBe("shell");
    expect(req("https://palimpsest.world/api/v1/search?q=paris")).toBe("data");
    expect(req("https://upload.wikimedia.org/x.jpg", { destination: "image" })).toBe("image");
  });
});

describe("search result text", () => {
  it("drops the site name from long titles and ends descriptions on a whole sentence or word", () => {
    expect(searchTitle("Xuanzang — Palimpsest")).toBe("Xuanzang — Palimpsest");
    const long = "150 CE: Rome, Kushan Gandhara, Eastern Han and the plague";
    expect(searchTitle(`${long} — Palimpsest`)).toBe(long);
    const sentence = `${"word ".repeat(22)}end.`;
    expect(searchDescription(`${sentence} ${"more ".repeat(20)}`)).toBe(sentence);
    const cut = searchDescription("abcdefg, ".repeat(30));
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut).toMatch(/abcdefg…$/);
  });
});

describe("lifetimes read from date labels", () => {
  it("treats only a birth and death as a life, and counts across the missing year zero", () => {
    const kind = (label: string) => {
      const s = readDateLabel(label);
      return s && [s.from, s.to, s.kind];
    };
    expect(kind("1471–1529 CE (reigned 1509–1529)")).toEqual([1471, 1529, "life"]);
    expect(kind("63 BCE–14 CE")).toEqual([-63, 14, "life"]);
    expect(kind("r. c. 40–10 BCE")).toEqual([-40, -10, "active"]);
    expect(kind("1600–1610 CE")).toEqual([1600, 1610, "active"]);
    expect(kind("6th c. BCE")).toEqual([-600, -501, "active"]);
    expect(kind("undated")).toBeNull();
    const augustus = readDateLabel("63 BCE–14 CE");
    expect(augustus && ageAt(augustus, 1)).toBe(63);
    const reign = readDateLabel("r. 1479–1458 BCE");
    expect(reign && ageAt(reign, -1470)).toBeNull();
    expect(augustus && overlapYears(augustus, { ...augustus, from: 10, to: 60 })).toBe(4);
  });

  it("offers names close in spelling and nothing when none is", () => {
    const items = [{ name: "Samarkand" }, { name: "Michelangelo" }, { name: "Kyoto" }];
    expect(nearNames("Samarkhand", items)).toEqual([{ name: "Samarkand" }]);
    expect(nearNames("Tenochtitlan", items)).toEqual([]);
  });
});

describe("notebook", () => {
  const page = (path: string, year: Year, note = "") => ({
    path,
    kind: "Dossier",
    title: "Trade & {coins}",
    year,
    sources: [{ title: "Shared source", url: "https://a.test/x_y" }],
    note,
    kept: "2026-12-24",
  });

  it("reads back only well-formed pages of this site, earliest first", () => {
    const good = [page("/dossier/b", 1500), page("/entity/a", -300)];
    const bad = [{ ...page("//evil.test", 1) }, { path: "/dossier/x" }, null];
    const read = readNotebook(JSON.stringify([...good, ...bad]));
    expect(read.map((p) => p.path)).toEqual(["/entity/a", "/dossier/b"]);
    expect(readNotebook("{broken")).toEqual([]);
  });

  it("exports each source once, escaped for BibTeX and one field to a line for RIS", () => {
    const pages = [page("/dossier/a", 1, "50% of it\nER  - "), page("/dossier/b", 2)];
    const bib = exportNotebook(pages, "bib", "https://p.test");
    expect(bib.match(/@misc/g)).toHaveLength(3);
    expect(bib).toContain("title = {Trade \\& \\{coins\\} (Palimpsest)}");
    expect(bib).toContain("url = {https://a.test/x_y}");
    expect(bib).toContain("annote = {50\\% of it ER -}");
    const ris = exportNotebook(pages, "ris", "https://p.test");
    expect(ris.match(/^ER {2}- /gm)).toHaveLength(3);
    expect(exportNotebook(pages, "md", "https://p.test")).toContain("Dossier, 1 CE.");
  });
});
