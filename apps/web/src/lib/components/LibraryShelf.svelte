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
import { iaCoverUrl, iaReadUrl, queryLibrary } from "#lib/library-client.ts";
import Band from "./Band.svelte";
import Choices from "./Choices.svelte";

interface Props {
  year: Year;
  windowYears: number;
}

const { year, windowYears }: Props = $props();

const PAGE_SIZE = 12;
const AXES: readonly { id: LibraryAxis; label: string }[] = [
  { id: "printed", label: "Printed then" },
  { id: "about", label: "About this time" },
];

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
const places = $derived([
  { id: "all" as const, label: "Everywhere" },
  ...WORLD_REGIONS.flatMap((id) => {
    const n = response?.regions[id] ?? 0;
    return n > 0 || region === id ? [{ id, label: `${REGION_LABELS[id]} ${n}` }] : [];
  }),
]);
// The next page starts at books.length, and the Worker serves no offset past LIBRARY_MAX_OFFSET.
const hasMore = $derived(
  response !== null && books.length < response.total && books.length <= LIBRARY_MAX_OFFSET,
);
</script>

{#if !unavailable}
  <Band name="On the shelf">
    <p class="library-intro">
      Books scanned by the great libraries, free to read at the Internet Archive. <em>Printed then</em> lists those printed around {formatYear(year)}; <em>About this time</em>, those whose
      library subjects concern these years, whenever printed. English titles and short notes are machine-written
      from each book's opening pages; the catalogue title stands beneath.
    </p>
    <Choices label="Which date puts a book on the shelf" options={AXES} bind:value={() => axis, chooseAxis} />
    <Choices label="Part of the world" options={places} bind:value={() => region, chooseRegion} />

    {#if response}
      <p class="library-count">
        {response.total.toLocaleString("en")} books{#if region === "all" && regionTotal < response.total}, of which
          {(response.total - regionTotal).toLocaleString("en")} have no place in their subject headings{/if}.
      </p>
    {/if}

    {#if !loading && books.length === 0}
      <p class="library-count">No scanned books on this shelf for these years yet.</p>
    {:else}
      <ol class="book-grid">
        {#each books as book (book.id)}
          <li class="book">
            <a class="cover" href={iaReadUrl(book.iaId)} rel="noopener" target="_blank" aria-hidden="true" tabindex="-1">
              <img class="gz-pic" src={iaCoverUrl(book.iaId)} alt="" loading="lazy" decoding="async" width="96" height="128" />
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
          <button type="button" class="text-link" disabled={loading} onclick={() => void load(true)}>
            {loading ? "Loading…" : "More from the shelf"}
          </button>
          {#if appendFailed}<p class="library-count" role="status">Could not load more books. Try again.</p>{/if}
        </div>
      {/if}
    {/if}
  </Band>
{/if}

<style>
  .library-intro {
    margin: 0 0 var(--s-4);
    max-width: 40em;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--muted);
  }
  .library-count {
    margin: 14px 0 4px;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .book-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr));
    gap: 40px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .book {
    display: grid;
    grid-template-columns: 96px 1fr;
    gap: 18px;
  }
  .cover img {
    display: block;
    width: 96px;
    height: 128px;
    object-fit: cover;
    background: var(--field);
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
    font-size: var(--fs-data);
    line-height: 1.35;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .book-creator {
    margin: 0 0 4px;
    font-family: var(--serif);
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
  .load-more-wrap {
    margin-top: 16px;
  }
</style>
