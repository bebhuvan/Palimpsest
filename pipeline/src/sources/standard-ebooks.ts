import type { Vault } from "../vault/index.ts";
import { isBannedTierDWork } from "./internet-archive.ts";

const USER_AGENT =
  "Palimpsest/3.0 (https://palimpsest-beta.workers.dev; atlas@palimpsest-beta.workers.dev)";
const ENCODER = new TextEncoder();

interface StandardEbooksCatalogItem {
  repoName: string;
  slugPath: string;
  title: string;
  description: string;
  ebookUrl: string;
  repoUrl: string;
  pushedAt: string;
}

function repoNameToEbookUrl(repoName: string): { slugPath: string; ebookUrl: string } | null {
  if (!repoName.includes("_") || repoName.startsWith(".") || repoName === "tools") return null;
  const slugPath = repoName.replace(/_/g, "/");
  return { slugPath, ebookUrl: `https://standardebooks.org/ebooks/${slugPath}` };
}

function repoNameToTitle(repoName: string): string {
  const parts = repoName.split("_");
  const titlePart = parts.slice(1).join(" ").replace(/-/g, " ");
  return titlePart
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Fetch Standard Ebooks catalog metadata from the public GitHub API (`standardebooks/repos`),
 * avoiding the OPDS feed that requires authentication.
 */
async function fetchStandardEbooksCatalog(
  limit = 60,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<StandardEbooksCatalogItem[]> {
  const perPage = Math.min(100, Math.max(10, limit));
  const res = await fetchImpl(
    `https://api.github.com/orgs/standardebooks/repos?per_page=${perPage}&sort=updated`,
    {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!res.ok) {
    throw new Error(`Standard Ebooks GitHub API HTTP ${res.status}`);
  }
  const repos = (await res.json()) as Array<{
    name?: string;
    description?: string | null;
    html_url?: string;
    pushed_at?: string;
  }>;
  const items: StandardEbooksCatalogItem[] = [];
  for (const repo of repos) {
    if (!repo.name || !repo.html_url) continue;
    const mapped = repoNameToEbookUrl(repo.name);
    if (!mapped) continue;
    const title = repoNameToTitle(repo.name);
    if (isBannedTierDWork(title, repo.name)) continue;
    items.push({
      repoName: repo.name,
      slugPath: mapped.slugPath,
      title,
      description: (repo.description ?? "").trim(),
      ebookUrl: mapped.ebookUrl,
      repoUrl: repo.html_url,
      pushedAt: repo.pushed_at ?? "",
    });
  }
  return items;
}

/**
 * Pin Standard Ebooks public-domain editions into Vault under `"standard-ebooks"` (`CC0-1.0` metadata/typesetting).
 */
export async function harvestStandardEbooksIntoVault(
  vault: Vault,
  limit = 40,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const today = new Date().toISOString().slice(0, 10);
  let items: StandardEbooksCatalogItem[];
  try {
    items = await fetchStandardEbooksCatalog(limit, fetchImpl);
  } catch (error) {
    return {
      pinned: 0,
      skipped: 0,
      failed: [error instanceof Error ? error.message : String(error)],
    };
  }
  let pinned = 0;
  let skipped = 0;
  for (const item of items) {
    if ((await vault.get("standard-ebooks", item.repoName)).status === "hit") {
      skipped += 1;
      continue;
    }
    await vault.put(
      {
        source: "standard-ebooks",
        key: item.repoName,
        revision: item.pushedAt || today,
        retrieved: today,
        licence: "CC0-1.0",
      },
      ENCODER.encode(JSON.stringify(item)),
    );
    pinned += 1;
  }
  return { pinned, skipped, failed: [] };
}
