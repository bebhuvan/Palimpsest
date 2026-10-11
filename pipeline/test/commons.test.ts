// Commons images for hotlinking: the fixture is a real imageinfo reply for 1543's register
// files (2026-10-11), plus one hand-edited page, "Frombok Katedra (no artist).jpg", a CC copy
// with its Artist removed, to pin the attribution rule.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fetchCommonsImages, type HttpClient, parseCommonsPage } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-10-11";
const reply = (await Bun.file(
  new URL("../../fixtures/commons/batch-1543.json", import.meta.url),
).json()) as { query: { pages: { title: string }[] } };

function page(title: string): unknown {
  const found = reply.query.pages.find((candidate) => candidate.title === `File:${title}`);
  if (found === undefined) throw new Error(`fixture has no ${title}`);
  return found;
}

/** A fixture page with its Artist, attribution flag or uploader replaced. */
function variant(
  title: string,
  change: { artist?: string; attributionRequired?: boolean; user?: string },
): unknown {
  const copy = structuredClone(page(title)) as {
    imageinfo: { user?: string; extmetadata: Record<string, unknown> }[];
  };
  const info = copy.imageinfo[0];
  if (info === undefined) throw new Error("fixture page has no image info");
  if (change.artist !== undefined) info.extmetadata.Artist = { value: change.artist };
  if (change.attributionRequired !== undefined) {
    info.extmetadata.AttributionRequired = { value: String(change.attributionRequired) };
  }
  if (change.user !== undefined) info.user = change.user;
  return copy;
}

function parsed(title: string) {
  const result = parseCommonsPage(page(title));
  if (!result.ok) throw new Error(result.reason);
  return result.image;
}

describe("parseCommonsPage", () => {
  test("the hidden machine-readable copy of a name is not read twice", () => {
    expect(parsed("Nikolaus Kopernikus MOT.jpg").author).toBe("Unknown author");
  });

  test("an attribution's links and creator tables come out as plain text", () => {
    expect(parsed("Elizabeth1England.jpg").author).toBe(
      "Attributed to William Segar / Attributed to George Gower / Formerly attributed to Nicholas Hilliard",
    );
    expect(parsed("Catherine Parr from NPG.jpg").author).toBe("anonymous");
  });

  test("footnote marks go, and template boilerplate is cut to a short credit", () => {
    const withArtist = (artist: string) => {
      const base = page("Nikolaus Kopernikus MOT.jpg") as {
        imageinfo: { extmetadata: Record<string, unknown> }[];
      };
      const copy = structuredClone(base);
      const info = copy.imageinfo[0];
      if (info === undefined) throw new Error("fixture page has no image info");
      info.extmetadata.Artist = { value: artist };
      return copy;
    };
    const footnoted = parseCommonsPage(withArtist("Attributed to William Scrots [1]"));
    expect(footnoted.ok && footnoted.image.author).toBe("Attributed to William Scrots");
    const boilerplate = parseCommonsPage(
      withArtist(
        "Unknown author This work is in the public domain in its country of origin and other countries and areas where the copyright term is the author's life plus 100 years or fewer.",
      ),
    );
    expect(boilerplate.ok && boilerplate.image.author).toBe(
      "Unknown author This work is in the public domain in its country of origin and other countries and areas where the…",
    );
  });

  test("a licence template inside the attribution is not read as the author", () => {
    expect(parsed("Siége de la flotte turc.jpg").author).toBe("Unknown author");
  });

  test("a placeholder credit on a file that requires attribution falls to its uploader", () => {
    const ownWork = { artist: "Own work", attributionRequired: true };
    const credited = parseCommonsPage(
      variant("Frombok Katedra.jpg", { ...ownWork, user: "QuercusGd" }),
    );
    expect(credited.ok && credited.image.author).toBe("QuercusGd");
    const anonymous = parseCommonsPage(variant("Frombok Katedra.jpg", ownWork));
    expect(anonymous.ok).toBe(false);
    const initials = parseCommonsPage(variant("Frombok Katedra.jpg", { artist: "WP", user: "U1" }));
    expect(initials.ok && initials.image.author).toBe("U1");
  });

  test("a credit the licence requires is never shortened", () => {
    const long = `${"Co-author ".repeat(15)}and the last co-author`;
    const result = parseCommonsPage(variant("Frombok Katedra.jpg", { artist: long }));
    expect(result.ok && result.image.author).toBe(long);
  });

  test("a public-domain file that names no author says so instead of inventing one", () => {
    expect(parsed("Vesalius Fabrica fronticepiece.jpg").author).toBe("Author not named on Commons");
  });

  test("a licence that requires attribution, with no author named, is refused", () => {
    const result = parseCommonsPage(page("Frombok Katedra (no artist).jpg"));
    expect(result).toEqual({
      ok: false,
      reason: "File:Frombok Katedra (no artist).jpg is CC BY-SA 3.0 pl but names no author",
    });
  });

  test("thumbnails lose the API's tracking query and keep their licence link", () => {
    const image = parsed("Frombok Katedra.jpg");
    expect(image.thumbUrl).toBe(
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Frombok_Katedra.jpg/330px-Frombok_Katedra.jpg",
    );
    expect(image).toMatchObject({ width: 320, height: 214, licenceName: "CC BY-SA 3.0 pl" });
    expect(image.licenceUrl).toBe("https://creativecommons.org/licenses/by-sa/3.0/pl/deed.en");
    expect(parsed("Nikolaus Kopernikus MOT.jpg").licenceUrl).toBeUndefined();
  });

  test("a missing file is refused", () => {
    expect(parseCommonsPage(page("Does not exist zzz.jpg"))).toEqual({
      ok: false,
      reason: "File:Does not exist zzz.jpg does not exist",
    });
  });
});

describe("fetchCommonsImages", () => {
  let root: string;
  let vault: Vault;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "palimpsest-commons-"));
    vault = new Vault(root);
  });

  afterEach(async () => {
    vault.close();
    await rm(root, { recursive: true, force: true });
  });

  // The reply as the current request shape returns it: every image names its uploader.
  const withUploaders = structuredClone(reply) as { query: { pages: { imageinfo?: object[] }[] } };
  for (const entry of withUploaders.query.pages) {
    for (const info of entry.imageinfo ?? []) Object.assign(info, { user: "Uploader" });
  }

  function http(requests: string[]): HttpClient {
    return {
      async getBytes(url) {
        requests.push(url);
        return new TextEncoder().encode(JSON.stringify(withUploaders));
      },
      async sleep() {},
      maxAttempts: 1,
    };
  }

  test("pins each existing page at its revision and serves a second call from the vault", async () => {
    const requests: string[] = [];
    const deps = { vault, http: http(requests), today: TODAY };
    const files = ["Nikolaus_Kopernikus_MOT.jpg", "Does not exist zzz.jpg"];
    const first = await fetchCommonsImages(deps, files);
    expect(first.images.get("Nikolaus_Kopernikus_MOT.jpg")?.author).toBe("Unknown author");
    expect(first.refused.get("Does not exist zzz.jpg")).toContain("does not exist");
    expect(requests).toHaveLength(1);

    const pinned = await vault.get("commons", "File:Nikolaus Kopernikus MOT.jpg");
    expect(pinned.status).toBe("hit");
    if (pinned.status === "hit") {
      expect(pinned.pin).toMatchObject({ revision: "1185097625", licence: "CC-BY-SA-4.0" });
    }
    // A missing file has nothing to pin, so it is asked for again rather than cached as absent.
    expect((await vault.get("commons", "File:Does not exist zzz.jpg")).status).toBe("unpinned");

    const second = await fetchCommonsImages(deps, ["Nikolaus_Kopernikus_MOT.jpg"]);
    expect(requests[0]).toContain("iiprop=url%7Csize%7Cextmetadata%7Cmime%7Cuser");
    expect(second.images.get("Nikolaus_Kopernikus_MOT.jpg")?.file).toBe(
      "File:Nikolaus Kopernikus MOT.jpg",
    );
    expect(requests).toHaveLength(1);
  });
});
