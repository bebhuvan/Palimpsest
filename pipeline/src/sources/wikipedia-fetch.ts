import type { SourcePin } from "@palimpsest/contracts";
import { z } from "zod";
import type { Vault } from "../vault/index";
import type { HttpClient } from "./http";

const LICENCE = "CC-BY-SA-4.0";
const LICENCE_MARKER = "creativecommons.org/licenses/by-sa/4.0";
// Wikimedia language codes are a short lowercase code, optionally with a script/variant suffix.
const LANG_PATTERN = /^[a-z]{2,3}(-[a-z]+)?$/;
const DECODER = new TextDecoder();

/** Reject a language code that could smuggle a host or path into a Wikipedia URL. */
export function requireWikipediaLanguage(lang: string): void {
  if (!LANG_PATTERN.test(lang)) {
    throw new Error(`invalid Wikipedia language code "${lang}"`);
  }
}

const LicenseSchema = z.object({
  url: z.string(),
  title: z.string(),
});
const LatestSchema = z.object({
  id: z.number().int(),
  timestamp: z.string(),
});
const ArticleSchema = z.looseObject({
  key: z.string(),
  title: z.string(),
  latest: LatestSchema,
  license: LicenseSchema,
  html: z.string(),
  redirect_target: z.string().optional(),
});

type ArticleResponse = z.infer<typeof ArticleSchema>;

export interface FetchArticleDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

export interface FetchArticleOptions {
  refresh?: boolean;
}

export interface FetchArticleResult {
  status: "fetched" | "cached";
  pin: SourcePin;
  resolvedTitle: string;
}

/**
 * Fetch one Wikipedia article, in any language, pinned to the revision the API returns.
 * A redirect is followed once and only its target is stored; a vault hit is returned
 * without a request unless `refresh` is set.
 */
export async function fetchArticle(
  deps: FetchArticleDeps,
  lang: string,
  title: string,
  options: FetchArticleOptions = {},
): Promise<FetchArticleResult> {
  requireWikipediaLanguage(lang);
  const requestedKey = `${lang}:${title}`;
  if (!options.refresh) {
    const cached = await deps.vault.get("wikipedia", requestedKey);
    if (cached.status === "hit") {
      return {
        status: "cached",
        pin: cached.pin,
        resolvedTitle: cached.pin.key.slice(lang.length + 1),
      };
    }
  }

  const page = await resolvePage(deps, lang, title);
  return {
    status: "fetched",
    pin: await storePage(deps, lang, page),
    resolvedTitle: page.response.title,
  };
}

interface Page {
  response: ArticleResponse;
  bytes: Uint8Array;
}

async function resolvePage(deps: FetchArticleDeps, lang: string, title: string): Promise<Page> {
  const page = await fetchPage(deps, lang, title, articleUrl(lang, title));
  const target = page.response.redirect_target;
  if (target === undefined) {
    verifyLicence(lang, page);
    return page;
  }
  const resolved = await fetchPage(deps, lang, title, redirectUrl(lang, target));
  if (resolved.response.redirect_target !== undefined) {
    throw new Error(`Wikipedia redirect ${lang}:${title} points at another redirect`);
  }
  verifyLicence(lang, resolved);
  return resolved;
}

async function fetchPage(
  deps: FetchArticleDeps,
  lang: string,
  title: string,
  url: string,
): Promise<Page> {
  const bytes = await deps.http.getBytes(url);
  let response: ArticleResponse;
  try {
    response = ArticleSchema.parse(JSON.parse(DECODER.decode(bytes)));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Wikipedia page ${lang}:${title} failed to parse from ${url}: ${reason}`);
  }
  return { response, bytes };
}

function verifyLicence(lang: string, page: Page): void {
  if (!page.response.license.url.includes(LICENCE_MARKER)) {
    throw new Error(
      `Wikipedia page ${lang}:${page.response.title} is not ${LICENCE}: ${page.response.license.url}`,
    );
  }
}

async function storePage(deps: FetchArticleDeps, lang: string, page: Page): Promise<SourcePin> {
  return deps.vault.put(
    {
      source: "wikipedia",
      key: `${lang}:${page.response.title}`,
      revision: String(page.response.latest.id),
      retrieved: deps.today,
      licence: LICENCE,
    },
    page.bytes,
  );
}

function articleUrl(lang: string, title: string): string {
  const path = encodeURIComponent(title.replaceAll(" ", "_"));
  return `https://${lang}.wikipedia.org/w/rest.php/v1/page/${path}/with_html?redirect=no`;
}

function redirectUrl(lang: string, target: string): string {
  if (!target.startsWith("/")) {
    throw new Error(`Wikipedia redirect target is not a path: ${target}`);
  }
  return `https://${lang}.wikipedia.org${target}`;
}
