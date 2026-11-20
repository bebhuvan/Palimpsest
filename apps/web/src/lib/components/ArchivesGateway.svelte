<script lang="ts">
import {
  type ArchivesIndex,
  formatYear,
  formatYearSpan,
  MUSEUM_PROVIDER_LABELS,
  type PaperLanternsCollection,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";

interface Props {
  archives: ArchivesIndex | null;
}

type GatewayTab = "museum" | "lanterns" | "akshara";
type BadgeTone = "blue" | "gold" | "violet" | "green" | "neutral";

interface GatewayEntry {
  id: string;
  searchText: string;
  badges: { label: string; tone: BadgeTone }[];
  thumbUrl: string | undefined;
  title: string;
  byline: string;
  meta: string;
  summary: string;
  tags: string[];
  links: { label: string; href: string; external?: boolean; primary?: boolean }[];
}

const COLLECTION_LABELS: Record<PaperLanternsCollection, string> = {
  "indian-epistolary-heritage": "Indian Epistolary Heritage",
  "scientific-and-philosophical-letters": "Scientific & Philosophical Letters",
  "world-correspondence": "World Correspondence",
};

const { archives }: Props = $props();

let activeTab = $state<GatewayTab>("museum");
let query = $state("");

function clampGlobeYear(raw: number): Year {
  const nonZero = raw === 0 ? 1 : raw;
  return Math.max(-3400, Math.min(2024, nonZero)) as Year;
}

const allTabsData = $derived.by((): Record<GatewayTab, GatewayEntry[]> => {
  if (!archives) return { museum: [], lanterns: [], akshara: [] };

  const museum: GatewayEntry[] = archives.museumArtifacts.map((a) => {
    const providerLabel = MUSEUM_PROVIDER_LABELS[a.provider];
    const links: GatewayEntry["links"] = [
      { label: "Inspect on Globe ↗", href: `/?year=${a.focalYear}&lens=craft`, primary: true },
    ];
    if (a.dossierSlug) links.push({ label: "Open Dossier →", href: `/dossier/${a.dossierSlug}` });
    if (a.entitySlug) links.push({ label: "Entity Record →", href: `/entity/${a.entitySlug}` });
    links.push({ label: "Museum Record ↗", href: a.museumUrl, external: true });
    return {
      id: a.id,
      searchText: `${a.title} ${a.creatorOrCulture} ${a.origin.name} ${a.repository} ${providerLabel} ${a.kind} ${a.medium} ${a.dateLabel}`.toLowerCase(),
      badges: [
        { label: providerLabel, tone: a.provider === "nomisma" ? "gold" : "blue" },
        { label: a.kind.toUpperCase(), tone: "neutral" },
        { label: REGION_LABELS[a.region], tone: "neutral" },
      ],
      thumbUrl: a.media?.url,
      title: a.title,
      byline: `${a.creatorOrCulture} · ${a.dateLabel} · ${a.origin.name}`,
      meta: `${a.medium} · ${a.repository}`,
      summary: a.description,
      tags: [`ID ${a.objectId}`],
      links,
    };
  });

  const lanterns: GatewayEntry[] = archives.paperLanternsVolumes.map((v) => {
    const collectionLabel = COLLECTION_LABELS[v.collection];
    const targetYear = clampGlobeYear(v.yearSpan?.[0] ?? v.publicationYear);
    const links: GatewayEntry["links"] = [
      { label: "Explore Voices on Globe ↗", href: `/?year=${targetYear}&lens=voices`, primary: true },
    ];
    if (v.linkedDossierSlug) {
      links.push({ label: "Open Dossier →", href: `/dossier/${v.linkedDossierSlug}` });
    }
    if (v.archiveUrl) links.push({ label: "Archive Volume ↗", href: v.archiveUrl, external: true });
    return {
      id: v.bookId,
      searchText: `${v.title} ${v.authorOrEditor} ${collectionLabel} ${REGION_LABELS[v.region]} ${v.sampleSenders.join(" ")}`.toLowerCase(),
      badges: [
        { label: collectionLabel, tone: "violet" },
        { label: REGION_LABELS[v.region], tone: "neutral" },
        { label: `Rubric ${v.rubricScore}`, tone: "green" },
      ],
      thumbUrl: undefined,
      title: v.title,
      byline: `${v.authorOrEditor} · Published ${v.publicationYear}`,
      meta: `${v.letterCount.toLocaleString()} letters (${v.geolocatedLetterCount} geolocated)${v.yearSpan ? ` · ${formatYearSpan(v.yearSpan[0], v.yearSpan[1])}` : ""}`,
      summary:
        v.sampleSenders.length > 0
          ? `Correspondents include ${v.sampleSenders.slice(0, 5).join(", ")}.`
          : "Digitized primary correspondence volume.",
      tags: [v.pdBasis.toUpperCase(), `${v.datedLetterCount} dated`],
      links,
    };
  });

  const akshara: GatewayEntry[] = archives.aksharaBooks.map((b) => {
    const links: GatewayEntry["links"] = [
      { label: "Locate on Globe ↗", href: `/?year=${b.focalYear}&lens=craft`, primary: true },
    ];
    if (b.linkedDossierSlug) {
      links.push({ label: "Open Dossier →", href: `/dossier/${b.linkedDossierSlug}` });
    }
    if (b.archiveUrl) links.push({ label: "Archive Book ↗", href: b.archiveUrl, external: true });
    return {
      id: b.bookId,
      searchText: `${b.title} ${b.subtitle ?? ""} ${b.authors.join(" ")} ${b.collection} ${REGION_LABELS[b.region]} ${b.sampleTableCaptions.join(" ")}`.toLowerCase(),
      badges: [
        { label: b.collection, tone: "blue" },
        { label: REGION_LABELS[b.region], tone: "neutral" },
        {
          label: `${b.verifiedTablesCount}/${b.tablesCount} tables verified`,
          tone: b.verifiedTablesCount > 0 ? "green" : "neutral",
        },
      ],
      thumbUrl: undefined,
      title: b.title,
      byline: `${b.authors.join(", ")} · ${b.publicationYear} · ${b.pages.toLocaleString()} pp.`,
      meta: `Focal ${formatYear(b.focalYear)} · Rubric ${b.rubricScore} · ${b.pdBasis.toUpperCase()}`,
      summary:
        b.subtitle ??
        (b.sampleTableCaptions.length > 0
          ? `Verified tables include ${b.sampleTableCaptions.slice(0, 2).join("; ")}.`
          : "Digitized primary archival monograph."),
      tags: b.sampleTableCaptions.slice(0, 2),
      links,
    };
  });

  return { museum, lanterns, akshara };
});

const filteredByTab = $derived.by((): Record<GatewayTab, GatewayEntry[]> => {
  const q = query.trim().toLowerCase();
  if (q === "") return allTabsData;
  const match = (entries: GatewayEntry[]) => entries.filter((e) => e.searchText.includes(q));
  return {
    museum: match(allTabsData.museum),
    lanterns: match(allTabsData.lanterns),
    akshara: match(allTabsData.akshara),
  };
});

const activeEntries = $derived(filteredByTab[activeTab]);
</script>

<section class="gateway-shell" aria-label="Digitized Primary Archives and Museum Cabinet">
  <div class="gateway-head">
    <div>
      <h2 class="serif gateway-heading">Primary Archives & CC0 Museum Cabinet</h2>
      {#if archives}
        <p class="gateway-stats tabular">
          <span class="mode-tag">
            {archives.sourceMode === "live-local-archives" ? "Live Local Archives" : "Pinned Fallback Corpus"}
          </span>
          <span>{archives.totals.museumArtifacts.toLocaleString()} museum & mint works</span>
          <span>·</span>
          <span>
            {archives.totals.paperLanternsVolumes.toLocaleString()} letter volumes ({archives.totals.paperLanternsLetters.toLocaleString()} letters, {archives.totals.postmarkDispatches.toLocaleString()} postmarks)
          </span>
          <span>·</span>
          <span>
            {archives.totals.aksharaBooks.toLocaleString()} Akshara volumes ({archives.totals.aksharaTables.toLocaleString()} tables)
          </span>
        </p>
      {/if}
    </div>

    {#if archives}
      <input
        bind:value={query}
        type="search"
        class="gateway-filter"
        placeholder="Filter archives, senders, museums, places..."
        aria-label="Filter digitized archives"
      />
    {/if}
  </div>

  {#if !archives}
    <div class="gateway-empty">
      Archive index (<code>/api/v1/archives.json</code>) is not yet generated in this workspace. Run
      <code>npm run seed</code> to compile CC0 Museum, Paper Lanterns, and Project Akshara records.
    </div>
  {:else}
    <div class="gateway-tabs" role="tablist" aria-label="Archive collections">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "museum"}
        class="gw-tab"
        class:active={activeTab === "museum"}
        onclick={() => (activeTab = "museum")}
      >
        CC0 Museum & Mint Cabinet
        <span class="gw-count tabular">{filteredByTab.museum.length}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "lanterns"}
        class="gw-tab"
        class:active={activeTab === "lanterns"}
        onclick={() => (activeTab = "lanterns")}
      >
        Paper Lanterns (Volumes)
        <span class="gw-count tabular">{filteredByTab.lanterns.length}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "akshara"}
        class="gw-tab"
        class:active={activeTab === "akshara"}
        onclick={() => (activeTab = "akshara")}
      >
        Project Akshara (Books & Tables)
        <span class="gw-count tabular">{filteredByTab.akshara.length}</span>
      </button>
    </div>

    {#if activeEntries.length === 0}
      <div class="gateway-empty">No archive records match “{query.trim()}”.</div>
    {:else}
      <div class="gw-grid">
        {#each activeEntries as entry (entry.id)}
          <article class="gw-card">
            {#if entry.thumbUrl}
              <div class="gw-thumb-wrap">
                <img src={entry.thumbUrl} alt={entry.title} loading="lazy" />
              </div>
            {/if}
            <div class="gw-badges">
              {#each entry.badges as b (`${entry.id}-${b.label}`)}
                <span class={`gw-badge tone-${b.tone}`}>{b.label}</span>
              {/each}
            </div>
            <h3 class="serif gw-title">{entry.title}</h3>
            <div class="gw-byline">{entry.byline}</div>
            <div class="gw-meta tabular">{entry.meta}</div>
            <p class="gw-summary">{entry.summary}</p>
            {#if entry.tags.length > 0}
              <div class="gw-tags">
                {#each entry.tags as tag, i (i)}
                  <span>{tag}</span>
                {/each}
              </div>
            {/if}
            <div class="gw-links">
              {#each entry.links as link (link.label + link.href)}
                <a
                  href={link.href}
                  class:gw-primary={link.primary}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                >
                  {link.label}
                </a>
              {/each}
            </div>
          </article>
        {/each}
      </div>
    {/if}
  {/if}
</section>

<style>
  .gateway-shell {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .gateway-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
  }
  .gateway-heading {
    margin: 0 0 4px;
    font-size: 22px;
  }
  .gateway-stats {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--ink-muted);
  }
  .mode-tag {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    background: #eef4fa;
    color: var(--accent-peoples);
  }
  .gateway-filter {
    min-width: min(290px, 100%);
    padding: 7px 11px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 13px;
    color: var(--ink);
  }
  .gateway-filter:focus {
    outline: none;
    border-color: var(--accent-voices);
  }
  .gateway-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    border-bottom: 1px solid var(--border);
    padding-bottom: 10px;
  }
  .gw-tab {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 12px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink-secondary);
  }
  .gw-tab.active {
    background: var(--ink);
    border-color: var(--ink);
    color: #ffffff;
  }
  .gw-count {
    font-size: 11px;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(100, 116, 139, 0.16);
  }
  .gw-tab.active .gw-count {
    background: rgba(255, 255, 255, 0.22);
  }
  .gateway-empty {
    padding: 16px;
    border-radius: 9px;
    background: var(--bg-canvas);
    border: 1px dashed var(--border-strong);
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .gw-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(285px, 1fr));
    gap: 12px;
  }
  .gw-card {
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 13px 14px;
    background: var(--bg-canvas);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .gw-thumb-wrap {
    aspect-ratio: 16 / 10;
    border-radius: 7px;
    overflow: hidden;
    border: 1px solid var(--border);
    margin-bottom: 3px;
    background: #eef2f6;
  }
  .gw-thumb-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .gw-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .gw-badge {
    font-size: 10.5px;
    font-weight: 700;
    padding: 1px 7px;
    border-radius: 999px;
  }
  .tone-blue {
    background: #eff6ff;
    color: var(--accent-craft);
  }
  .tone-gold {
    background: #fef3c7;
    color: var(--accent-beliefs);
  }
  .tone-violet {
    background: #ede9fe;
    color: var(--accent-voices);
  }
  .tone-green {
    background: #dcfce7;
    color: #166534;
  }
  .tone-neutral {
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .gw-title {
    margin: 0;
    font-size: 17px;
    line-height: 1.24;
  }
  .gw-byline {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink);
  }
  .gw-meta {
    font-size: 11.5px;
    color: var(--ink-muted);
  }
  .gw-summary {
    margin: 2px 0 0;
    font-size: 12.5px;
    line-height: 1.48;
    color: var(--ink-secondary);
  }
  .gw-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .gw-tags span {
    font-size: 11px;
    color: var(--ink-muted);
    background: var(--bg-surface);
    border: 1px solid var(--border);
    padding: 1px 6px;
    border-radius: 5px;
  }
  .gw-links {
    margin-top: auto;
    padding-top: 7px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    font-size: 12px;
    font-weight: 600;
    align-items: center;
  }
  .gw-primary {
    color: var(--accent-voices);
  }
</style>
