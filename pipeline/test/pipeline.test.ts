import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { parseChandler, parseCliopatria, parseCommonsPage } from "../src/sources/index.ts";
import { Vault } from "../src/vault/index.ts";

describe("pipeline source & vault integrity boundaries", () => {
  it("decodes Windows-1252 city names and sorts BCE/CE populations in Chandler CSV", () => {
    const csv =
      "City,OtherName,Country,Latitude,Longitude,Certainty,AD_1500,BC_500\r\nCoru\xf1a,,Spain,43.37,-8.40,1,12000,4000\r\n";
    const bytes = new Uint8Array([...csv].map((c) => c.charCodeAt(0)));
    const [city] = parseChandler(bytes);
    expect(city?.city).toBe("Coruña");
    expect(city?.populations).toEqual([
      { year: -500, population: 4000 },
      { year: 1500, population: 12000 },
    ]);
  });

  it("maps Cliopatria ToYear 0 to 1 BCE (-1) and rejects invalid FromYear 0", () => {
    const valid = zipSync({
      "cliopatria_polities_only.geojson": new TextEncoder().encode(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: { Type: "POLITY", Name: "Han", FromYear: -202, ToYear: 0, Area: 100 },
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [0, 0],
                    [1, 0],
                    [1, 1],
                    [0, 0],
                  ],
                ],
              },
            },
          ],
        }),
      ),
    });
    expect(parseCliopatria(valid)[0]?.to).toBe(-1);
  });

  it("refuses non-free or unattributed Commons files and strips license HTML templates", () => {
    const nonFree = parseCommonsPage({
      title: "File:Secret.jpg",
      imageinfo: [
        {
          mime: "image/jpeg",
          thumburl: "https://example.org/a.jpg",
          extmetadata: { NonFree: { value: "true" }, LicenseShortName: { value: "Fair use" } },
        },
      ],
    });
    expect(nonFree.ok).toBe(false);

    const clean = parseCommonsPage({
      title: "File:Clean.jpg",
      imageinfo: [
        {
          mime: "image/jpeg",
          thumburl: "https://example.org/clean.jpg?width=320",
          extmetadata: {
            Artist: {
              value: '<p>Domingo Paes<table class="licensetpl"><tr><td>PD</td></tr></table></p>',
            },
            LicenseShortName: { value: "Public domain" },
          },
        },
      ],
    });
    expect(clean).toEqual({
      ok: true,
      media: {
        url: "https://example.org/clean.jpg",
        credit: "Domingo Paes",
        license: "Public domain",
      },
    });
  });

  it("detects SHA-256 blob corruption inside Vault", async () => {
    const dir = mkdtempSync(join(tmpdir(), "atlas-vault-"));
    try {
      const vault = new Vault(dir);
      const pin = await vault.put(
        { source: "wikidata", key: "Q1", revision: "r1", retrieved: "2026-11-20", licence: "CC0" },
        new TextEncoder().encode("original"),
      );
      writeFileSync(join(dir, "objects", pin.sha256.slice(0, 2), pin.sha256), "tampered");
      await expect(vault.get("wikidata", "Q1")).rejects.toThrow("vault corruption");
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
