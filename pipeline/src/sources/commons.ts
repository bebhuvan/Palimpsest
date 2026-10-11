import type { CommonsImage } from "@palimpsest/contracts";
import { z } from "zod";
import type { Vault } from "../vault/index";
import type { HttpClient } from "./http";

const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
// The description page's text is CC BY-SA; each image's own licence travels with the image.
const PAGE_LICENCE = "CC-BY-SA-4.0";
const BATCH_SIZE = 50;
const THUMB_WIDTH = 320;
const DECODER = new TextDecoder();
const ENCODER = new TextEncoder();
// When a page omits AttributionRequired, licences that never require naming the author.
const NO_ATTRIBUTION = /^(public domain|pd\b|cc0)/i;
// Artist values that name nobody: the uploader's "Own work" and bare initials.
const PLACEHOLDER = /^(own work|self[- ]made)$/i;
const UNNAMED_AUTHOR = "Author not named on Commons";
// Some Artist fields carry a licence template's whole text; the credit links to the full page.
const MAX_CREDIT = 120;

const MetaValueSchema = z.object({ value: z.string() }).optional();
const PageSchema = z.looseObject({
  title: z.string(),
  missing: z.boolean().optional(),
  lastrevid: z.number().int().optional(),
  imageinfo: z
    .array(
      z.looseObject({
        thumburl: z.string().optional(),
        thumbwidth: z.number().int().optional(),
        thumbheight: z.number().int().optional(),
        mime: z.string().optional(),
        user: z.string().optional(),
        extmetadata: z
          .looseObject({
            Artist: MetaValueSchema,
            LicenseShortName: MetaValueSchema,
            LicenseUrl: MetaValueSchema,
            AttributionRequired: MetaValueSchema,
            NonFree: MetaValueSchema,
          })
          .optional(),
      }),
    )
    .optional(),
});
const ResponseSchema = z.object({
  query: z.object({
    normalized: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
    pages: z.array(z.unknown()),
  }),
});

/** An image's display facts; the page supplies the alt text, which names what it shows. */
type CommonsImageFacts = Omit<CommonsImage, "alt">;

export type ParsedCommonsPage =
  | { ok: true; image: CommonsImageFacts }
  | { ok: false; reason: string };

/**
 * One Commons file page as an image a page may hotlink, or why it may not: a missing file,
 * a non-image, a non-free file, or a licence that requires an author Commons does not name.
 */
export function parseCommonsPage(raw: unknown): ParsedCommonsPage {
  const page = PageSchema.parse(raw);
  const info = page.imageinfo?.[0];
  const unusable = unusableReason(page.missing === true, info);
  if (unusable !== undefined) return { ok: false, reason: `${page.title} ${unusable}` };
  if (info === undefined) return { ok: false, reason: `${page.title} has no image info` };
  const meta = info.extmetadata ?? {};
  const licenceName = plainText(meta.LicenseShortName?.value ?? "");
  if (licenceName === "") return { ok: false, reason: `${page.title} names no licence` };
  const required =
    meta.AttributionRequired === undefined
      ? !NO_ATTRIBUTION.test(licenceName)
      : meta.AttributionRequired.value.trim().toLowerCase() === "true";
  const author = credit(meta.Artist?.value ?? "", info.user, required);
  if (author === undefined) {
    return { ok: false, reason: `${page.title} is ${licenceName} but names no author` };
  }
  if (
    info.thumburl === undefined ||
    info.thumbwidth === undefined ||
    info.thumbheight === undefined
  ) {
    return { ok: false, reason: `${page.title} has no thumbnail` };
  }
  const image: CommonsImageFacts = {
    file: page.title,
    // The API appends tracking parameters; the bare path serves the same thumbnail.
    thumbUrl: info.thumburl.split("?")[0] ?? info.thumburl,
    width: info.thumbwidth,
    height: info.thumbheight,
    author,
    licenceName,
  };
  const licenceUrl = plainText(meta.LicenseUrl?.value ?? "");
  if (/^https?:\/\//.test(licenceUrl)) image.licenceUrl = licenceUrl;
  return { ok: true, image };
}

type ImageInfo = NonNullable<z.infer<typeof PageSchema>["imageinfo"]>[number];

/** Why a page has nothing a reader may be shown: absent, not an image, or non-free. */
function unusableReason(missing: boolean, info: ImageInfo | undefined): string | undefined {
  if (missing) return "does not exist";
  if (info === undefined) return "has no image info";
  if (info.mime === undefined || !info.mime.startsWith("image/")) {
    return `is not an image (${info.mime ?? "no type"})`;
  }
  if (info.extmetadata?.NonFree?.value.trim().toLowerCase() === "true") return "is marked non-free";
  return undefined;
}

/**
 * The credit a reader sees. A licence that requires attribution gets the named author in full,
 * else the uploader when the Artist field names nobody, else nothing (the image is refused).
 */
function credit(
  artist: string,
  uploader: string | undefined,
  required: boolean,
): string | undefined {
  const text = plainText(artist).replace(/\s*\[\d+\]/g, "");
  const named = PLACEHOLDER.test(text) || text.length < 3 ? "" : text;
  if (required) return named === "" ? uploader : named;
  return named === "" ? UNNAMED_AUTHOR : shortCredit(named);
}

function shortCredit(text: string): string {
  if (text.length <= MAX_CREDIT) return text;
  const cut = text.slice(0, MAX_CREDIT + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/**
 * Commons attributions are HTML: links, creator-template tables, licence-template tables
 * pasted after the name, and a hidden duplicate of the name for machine readers. Licence
 * templates and hidden elements go first, then tags; entities are decoded.
 */
function plainText(html: string): string {
  return html
    .replace(
      /<table[^>]*class="[^"]*\b(?:licensetpl|layouttemplate)\b[^"]*"[^>]*>[\s\S]*?<\/table>/gi,
      "",
    )
    .replace(/<(\w+)[^>]*style="[^"]*display:\s*none[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface FetchImagesDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

export interface FetchImagesResult {
  images: Map<string, CommonsImageFacts>;
  /** Files with no usable image, and why. */
  refused: Map<string, string>;
}

/**
 * The display facts of Commons files named by Wikidata (P18 values, without "File:"), each
 * file page pinned in the vault at the revision the API reports. Cached pages need no request.
 */
export async function fetchCommonsImages(
  deps: FetchImagesDeps,
  files: readonly string[],
): Promise<FetchImagesResult> {
  const result: FetchImagesResult = { images: new Map(), refused: new Map() };
  const pending: string[] = [];
  for (const file of new Set(files)) {
    const cached = await deps.vault.get("commons", fileKey(file));
    const raw = cached.status === "hit" ? JSON.parse(DECODER.decode(cached.bytes)) : undefined;
    if (raw !== undefined && hasUploader(raw)) record(result, file, raw);
    else pending.push(file);
  }
  for (let start = 0; start < pending.length; start += BATCH_SIZE) {
    await fetchBatch(deps, pending.slice(start, start + BATCH_SIZE), result);
  }
  return result;
}

async function fetchBatch(
  deps: FetchImagesDeps,
  batch: readonly string[],
  result: FetchImagesResult,
): Promise<void> {
  const response = ResponseSchema.parse(
    JSON.parse(DECODER.decode(await deps.http.getBytes(batchUrl(batch)))),
  );
  const byTitle = new Map<string, unknown>();
  for (const raw of response.query.pages) byTitle.set(PageSchema.parse(raw).title, raw);
  const normalized = new Map(response.query.normalized?.map((entry) => [entry.from, entry.to]));
  for (const file of batch) {
    const requested = fileKey(file);
    const raw = byTitle.get(normalized.get(requested) ?? requested);
    if (raw === undefined) {
      result.refused.set(file, `${requested} is absent from the Commons reply`);
      continue;
    }
    const unpinnable = await pinPage(deps, requested, raw);
    if (unpinnable !== undefined) result.refused.set(file, unpinnable);
    else record(result, file, raw);
  }
}

/** Pin an existing page at its revision; a missing page has nothing to pin and is not cached. */
async function pinPage(
  deps: FetchImagesDeps,
  key: string,
  raw: unknown,
): Promise<string | undefined> {
  const page = PageSchema.parse(raw);
  if (page.missing === true) return undefined;
  // A pin names an exact revision; a page without one cannot be pinned, so it is not used.
  if (page.lastrevid === undefined) return `${key} reports no revision`;
  // Pinned under the page's own title, the file name the dossier cites, so compile finds it.
  await deps.vault.put(
    {
      source: "commons",
      key: page.title,
      revision: String(page.lastrevid),
      retrieved: deps.today,
      licence: PAGE_LICENCE,
    },
    ENCODER.encode(JSON.stringify(raw)),
  );
  return undefined;
}

/** Pages pinned before uploaders were requested lack the field and are fetched again. */
function hasUploader(raw: unknown): boolean {
  const info = PageSchema.parse(raw).imageinfo?.[0];
  return info !== undefined && ("user" in info || "userhidden" in info);
}

function record(result: FetchImagesResult, file: string, raw: unknown): void {
  const parsed = parseCommonsPage(raw);
  if (parsed.ok) result.images.set(file, parsed.image);
  else result.refused.set(file, parsed.reason);
}

function fileKey(file: string): string {
  return `File:${file.replaceAll("_", " ")}`;
}

function batchUrl(files: readonly string[]): string {
  const params = new URLSearchParams({
    action: "query",
    titles: files.map(fileKey).join("|"),
    prop: "imageinfo|info",
    iiprop: "url|size|extmetadata|mime|user",
    iiurlwidth: String(THUMB_WIDTH),
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|AttributionRequired|NonFree",
    format: "json",
    formatversion: "2",
  });
  return `${COMMONS_API}?${params.toString()}`;
}
