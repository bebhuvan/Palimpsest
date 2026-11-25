import type { MediaAsset } from "@palimpsest/schema";
import { z } from "zod";

const NO_ATTRIBUTION = /^(public domain|pd\b|cc0)/i;
const PLACEHOLDER = /^(own work|self[- ]made)$/i;
const UNNAMED_AUTHOR = "Author not named on Commons";
const MAX_CREDIT = 120;

const MetaValueSchema = z.object({ value: z.string() }).optional();
const PageSchema = z.looseObject({
  title: z.string(),
  missing: z.boolean().optional(),
  imageinfo: z
    .array(
      z.looseObject({
        thumburl: z.string().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
        thumbwidth: z.number().optional(),
        thumbheight: z.number().optional(),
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

export type ParsedCommonsPage =
  | { ok: true; media: Omit<MediaAsset, "alt"> }
  | { ok: false; reason: string };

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

function shortCredit(text: string): string {
  if (text.length <= MAX_CREDIT) return text;
  const cut = text.slice(0, MAX_CREDIT + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

function resolveCredit(
  artist: string,
  uploader: string | undefined,
  required: boolean,
): string | undefined {
  const text = plainText(artist).replace(/\s*\[\d+\]/g, "");
  const named = PLACEHOLDER.test(text) || text.length < 3 ? "" : text;
  if (required) return named === "" ? uploader : shortCredit(named);
  return named === "" ? UNNAMED_AUTHOR : shortCredit(named);
}

function positiveInt(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined;
}

function rejectReason(page: z.infer<typeof PageSchema>): string | undefined {
  const info = page.imageinfo?.[0];
  if (page.missing === true) return `${page.title} does not exist`;
  if (info === undefined) return `${page.title} has no image info`;
  if (info.mime === undefined || !info.mime.startsWith("image/")) {
    return `${page.title} is not an image`;
  }
  if (info.extmetadata?.NonFree?.value.trim().toLowerCase() === "true") {
    return `${page.title} is marked non-free`;
  }
  if (info.thumburl === undefined) return `${page.title} has no thumbnail`;
  return undefined;
}

function buildMediaAsset(
  thumburl: string,
  credit: string,
  license: string,
  info: {
    width?: number | undefined;
    height?: number | undefined;
    thumbwidth?: number | undefined;
    thumbheight?: number | undefined;
    extmetadata?: { LicenseUrl?: { value: string } | undefined } | undefined;
  },
): Omit<MediaAsset, "alt"> {
  const licenseUrl = plainText(info.extmetadata?.LicenseUrl?.value ?? "");
  const width = positiveInt(info.thumbwidth ?? info.width);
  const height = positiveInt(info.thumbheight ?? info.height);
  return {
    url: thumburl.split("?")[0] ?? thumburl,
    credit,
    license,
    ...(/^https?:\/\//.test(licenseUrl) ? { sourceUrl: licenseUrl } : {}),
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
  };
}

export function parseCommonsPage(raw: unknown): ParsedCommonsPage {
  const page = PageSchema.parse(raw);
  const failure = rejectReason(page);
  if (failure !== undefined) return { ok: false, reason: failure };
  const info = page.imageinfo?.[0];
  const thumburl = info?.thumburl;
  if (!info || !thumburl) return { ok: false, reason: `${page.title} has no image info` };

  const meta = info.extmetadata ?? {};
  const license = plainText(meta.LicenseShortName?.value ?? "");
  if (license === "") return { ok: false, reason: `${page.title} names no licence` };
  const required =
    meta.AttributionRequired === undefined
      ? !NO_ATTRIBUTION.test(license)
      : meta.AttributionRequired.value.trim().toLowerCase() === "true";
  const credit = resolveCredit(meta.Artist?.value ?? "", info.user, required);
  if (credit === undefined) {
    return { ok: false, reason: `${page.title} is ${license} but names no author` };
  }
  return { ok: true, media: buildMediaAsset(thumburl, credit, license, info) };
}
