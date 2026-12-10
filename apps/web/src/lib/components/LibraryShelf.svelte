<script lang="ts">
import {
  formatYear,
  LIBRARY_MAX_OFFSET,
  type LibraryAxis,
  type LibraryBook,
  type LibraryQueryResponse,
  libraryBookLine,
  REGION_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import { untrack } from "svelte";
import { REGION_TONE } from "#lib/glaze.ts";
import { iaCoverUrl, iaReadUrl, queryLibrary } from "#lib/library-client.ts";

interface Props {
  year: Year;
  windowYears: number;
}

const { year, windowYears }: Props = $props();

const PAGE_SIZE = 12;
const AXIS_LABELS: Record<LibraryAxis, string> = {
  printed: "Printed then",
  about: "About this time",
};

let axis = $state<LibraryAxis>("printed");
let region = $state<WorldRegion | "all">("all");
let response = $state<LibraryQueryResponse | null>(null);
let books = $state<LibraryBook[]>([]);
let unavailable = $state(false);
// Starts true so the prerendered page shows no "no books" message before the first answer.
let loading = $state(true);
let appendFailed = $state(false);
let seq = 0;

async function load(append: boolean): Promise<void> {
  const mine = ++seq;
  loading = true;
  const res = await queryLibrary({
    year,
    window: windowYears,
    axis,
    region,
    limit: PAGE_SIZE,
    offset: append ? books.length : 0,
  });
  if (mine !== seq) return;
  loading = false;
  if (res === null) {
    // A failed "More" keeps the books already shown; only a failed first page hides the shelf.
    if (append) appendFailed = true;
    else unavailable = true;
    return;
  }
  unavailable = false;
  appendFailed = false;
  response = res;
  books = append ? [...books, ...res.books.filter((b) => !books.some((x) => x.id === b.id))] : res.books;
}

$effect(() => {
  // Reload whenever the page's year or window changes; axis and region reload from their buttons.
  void year;
  void windowYears;
  untrack(() => void load(false));
});

function chooseAxis(next: LibraryAxis): void {
  axis = next;
  void load(false);
}

function chooseRegion(next: WorldRegion | "all"): void {
  region = next;
  void load(false);
}

function lifeLabel(book: LibraryBook): string {
  if (book.creatorBorn === undefined && book.creatorDied === undefined) return "";
  return `(${book.creatorBorn !== undefined ? formatYear(book.creatorBorn) : "?"}–${book.creatorDied !== undefined ? formatYear(book.creatorDied) : ""})`;
}

function aboutLabel(book: LibraryBook): string | undefined {
  if (book.aboutFrom === undefined || book.aboutTo === undefined) return undefined;
  return `About ${formatYear(book.aboutFrom)}–${formatYear(book.aboutTo)}`;
}

const regionTotal = $derived(
  response ? Object.values(response.regions).reduce((sum, n) => sum + n, 0) : 0,
);
// The next page starts at books.length, and the Worker serves no offset past LIBRARY_MAX_OFFSET.
const hasMore = $derived(
  response !== null && books.length < response.total && books.length <= LIBRARY_MAX_OFFSET,
);
</script>

{#if !unavailable}
  <section class="library" aria-labelledby="library-heading">
    <header class="library-head">
      <p class="gz-kicker">From the great libraries</p>
      <h2 id="library-heading">Books on the shelf around {formatYear(year)}</h2>
      <p class="library-intro">
        Scanned by university and research libraries and read free at the Internet Archive.
        <strong>Printed then</strong> shows books printed in these years; <strong>About this time</strong>
        shows books whose library subject headings are about these years, whenever they were printed.
        Short notes and English display titles are machine-written from each book's opening pages, with the original catalogue title underneath.
      </p>
    </header>

    <div class="library-controls">
      <div class="axis-switch" role="group" aria-label="Which date puts a book on the shelf">
        {#each ["printed", "about"] as const as a (a)}
          <button type="button" class="gz-tab" aria-pressed={axis === a} onclick={() => chooseAxis(a)}>
            {AXIS_LABELS[a]}
          </button>
        {/each}
      </div>
      <nav class="region-strip" aria-label="Library books by world region">
        <button type="button" class="region-pill" aria-pressed={region === "all"} onclick={() => chooseRegion("all")}>
          All regions
        </button>
        {#each WORLD_REGIONS as r (r)}
          {#if (response?.regions[r] ?? 0) > 0 || region === r}
            <button type="button" class="region-pill" aria-pressed={region === r} onclick={() => chooseRegion(r)}>
              {REGION_LABELS[r]} <span class="count tabular">{response?.regions[r]}</span>
            </button>
          {/if}
        {/each}
      </nav>
    </div>

    {#if response}
      <p class="library-count">
        {response.total.toLocaleString("en")} books{#if region === "all" && regionTotal < response.total}, of which
          {(response.total - regionTotal).toLocaleString("en")} have no place in their subject headings{/if}.
      </p>
    {/if}

    {#if !loading && books.length === 0}
      <p class="gz-empty">No scanned books on this shelf for these years yet.</p>
    {:else}
      <ol class="book-grid">
        {#each books as book (book.id)}
          <li class="book" style:--deep={book.region ? REGION_TONE[book.region].deep : "var(--muted)"}>
            <a class="cover" href={iaReadUrl(book.iaId)} rel="noopener" target="_blank" aria-hidden="true" tabindex="-1">
              <img src={iaCoverUrl(book.iaId)} alt="" loading="lazy" decoding="async" width="96" height="128" />
            </a>
            <div class="book-body">
              <p class="book-kicker">
                <span>Printed {formatYear(book.printedYear)}</span>
                {#if book.printedPlace}<span>· {book.printedPlace}</span>{/if}
                {#if book.volumes > 1}<span>· {book.volumes} scans</span>{/if}
              </p>
              <h3 class="book-title">
                <a href={iaReadUrl(book.iaId)} rel="noopener" target="_blank">
                  {book.englishTitle ?? book.title}
                </a>
              </h3>
              {#if book.englishTitle && book.englishTitle.trim().toLowerCase() !== book.title.trim().toLowerCase()}
                <p class="book-orig-title">{book.title}</p>
              {/if}
              {#if book.creator}
                <p class="book-creator">{book.creator} {lifeLabel(book)}</p>
              {/if}
              {#if book.description}
                <p class="book-desc">{book.description}</p>
              {/if}
              {#if libraryBookLine(book)}
                <p class="book-line">{libraryBookLine(book)}</p>
              {/if}
              <p class="book-meta">
                {#if aboutLabel(book)}<span>{aboutLabel(book)}</span>{/if}
                {#if book.region}<span class="region-tag">{REGION_LABELS[book.region]}</span>{/if}
                <span class="holder">{book.library}</span>
              </p>
            </div>
          </li>
        {/each}
      </ol>
      {#if hasMore}
        <div class="load-more-wrap">
          <button type="button" class="gz-btn" disabled={loading} onclick={() => void load(true)}>
            {loading ? "Loading…" : "More from the shelf"}
          </button>
          {#if appendFailed}<p class="gz-empty" role="status">Could not load more books. Try again.</p>{/if}
        </div>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .library {
    margin-top: 48px;
    padding-top: 28px;
    border-top: 1px solid var(--line-strong);
  }
  .library-head h2 {
    font: var(--type-title);
    margin: 8px 0 10px;
    line-height: 1.1;
  }
  .library-head .gz-kicker {
    margin: 0;
    color: var(--rubric-ink);
  }
  .library-intro {
    margin: 0 0 16px;
    max-width: 44em;
    color: var(--ink-2);
  }
  .library-controls {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .axis-switch,
  .region-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .region-pill {
    min-height: 44px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    font: inherit;
    font-size: var(--fs-data);
    cursor: pointer;
  }
  .region-pill[aria-pressed="true"] {
    border-color: var(--ink);
    color: var(--ink);
  }
  .library-count {
    margin: 14px 0 4px;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .book-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    gap: 0 28px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .book {
    display: grid;
    grid-template-columns: 72px 1fr;
    gap: 14px;
    padding: 16px 0;
    border-top: 1px solid var(--line);
  }
  .cover img {
    display: block;
    width: 72px;
    height: 96px;
    object-fit: cover;
    background: var(--line);
    border: 1px solid var(--line);
  }
  .book-body {
    min-width: 0;
  }
  .book-kicker,
  .book-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 8px;
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .book-title {
    margin: 4px 0 2px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 450;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .book-title a {
    color: var(--ink);
    text-decoration: none;
  }
  .book-title a:hover {
    text-decoration: underline;
  }
  .book-orig-title {
    margin: 0 0 4px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-data);
    line-height: 1.35;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .book-creator {
    margin: 0 0 4px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .book-desc {
    margin: 2px 0 6px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--reading);
  }
  .book-line {
    margin: 0 0 6px;
    font-size: var(--fs-data);
    line-height: 1.45;
    color: var(--ink-2);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .region-tag {
    font-weight: 600;
    color: var(--deep);
  }
  .holder {
    font-style: italic;
  }
  .load-more-wrap {
    margin-top: 16px;
  }
</style>
