<script lang="ts">
import { formatYear } from "@palimpsest/schema";
import { onMount } from "svelte";
import { SITE_URL } from "#lib/api.ts";
import IndexHead from "#lib/components/IndexHead.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import {
  changeNotebook,
  type ExportFormat,
  exportNotebook,
  type KeptPage,
  loadNotebook,
  watchNotebook,
} from "#lib/notebook.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";

const FORMATS: readonly { id: ExportFormat; label: string; mime: string }[] = [
  { id: "md", label: "Text with notes", mime: "text/markdown" },
  { id: "bib", label: "BibTeX", mime: "application/x-bibtex" },
  { id: "ris", label: "RIS, for Zotero and EndNote", mime: "application/x-research-info-systems" },
];

let pages = $state.raw<KeptPage[]>([]);
let ready = $state(false);
let removed = $state.raw<KeptPage | null>(null);
let unsaved = $state(false);

onMount(() => {
  const stop = watchNotebook((next) => (pages = next));
  ready = true;
  return stop;
});

function setNote(path: string, note: string) {
  unsaved = !changeNotebook((all) => all.map((p) => (p.path === path ? { ...p, note } : p)));
}

function remove(page: KeptPage) {
  if (changeNotebook((all) => all.filter((p) => p.path !== page.path))) removed = page;
}

function putBack() {
  const page = removed;
  if (page && changeNotebook((all) => [...all.filter((p) => p.path !== page.path), page])) removed = null;
}

function download(format: (typeof FORMATS)[number]) {
  const text = exportNotebook(loadNotebook(), format.id, SITE_URL);
  const url = URL.createObjectURL(new Blob([text], { type: `${format.mime};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `palimpsest-notebook.${format.id}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [breadcrumbLd([{ name: "Palimpsest", path: "/" }, { name: "Notebook", path: "/notebook" }])],
};
</script>

<SeoHead
  title="Your notebook — Palimpsest"
  description="Keep pages of the atlas with your own notes, and take their sources away as citations."
  canonicalPath="/notebook"
  {jsonLd}
/>

<SiteHeader current="notebook" />

<main class="notebook">
  <IndexHead title="Your notebook" dek="Pages you keep, in order of time, with your notes and their sources. It stays in this browser and is sent nowhere." />

  {#if removed}
    <p class="undo" role="status">
      Removed {removed.title}. <button type="button" class="act" onclick={putBack}>Put it back</button>
    </p>
  {/if}

  {#if ready && pages.length === 0}
    <div class="gz-empty">
      <h2>Nothing kept yet</h2>
      <p>Press Keep on any dossier, realm, person, trail or year, and it waits here with its sources.</p>
      <a href="/world">Start with a year →</a>
    </div>
  {:else if pages.length > 0}
    <div class="exports">
      <span class="label">Take away the sources</span>
      {#each FORMATS as f (f.id)}<button type="button" class="act" onclick={() => download(f)}>{f.label}</button>{/each}
    </div>
    {#if unsaved}<p class="undo" role="alert">This browser would not save that note. Copy it somewhere safe.</p>{/if}
    <ol>
      {#each pages as p, i (p.path)}
        <li>
          <span class="year">{formatYear(p.year)}</span>
          <div class="what">
            <h2><a href={p.path}>{p.title}</a></h2>
            <p class="meta">{p.kind}{#if p.sources.length > 0}, {p.sources.length} {p.sources.length === 1 ? "source" : "sources"}{/if}</p>
          </div>
          <div class="write">
            <label class="visually-hidden" for={`note-${i}`}>Your note on {p.title}</label>
            <textarea
              id={`note-${i}`}
              rows="2"
              placeholder="Your note"
              value={p.note}
              oninput={(ev) => setNote(p.path, ev.currentTarget.value)}
            ></textarea>
          </div>
          <button type="button" class="act" onclick={() => remove(p)}>Remove<span class="visually-hidden"> {p.title}</span></button>
        </li>
      {/each}
    </ol>
  {/if}
</main>

<SiteFooter />

<style>
  .notebook {
    max-width: var(--frame);
    min-height: 60vh;
    margin: 0 auto;
    padding: 72px var(--page-x) 40px;
  }
  .exports {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--s-6);
    margin-top: var(--s-9);
  }
  .label {
    color: var(--muted);
  }
  .undo {
    margin: var(--s-6) 0 0;
    font: var(--type-label);
    color: var(--ink-2);
  }
  ol {
    list-style: none;
    margin: var(--s-4) 0 0;
    padding: 0;
    border-top: 1px solid var(--ink);
  }
  li {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--s-3) var(--s-6);
    padding: var(--s-5) 0;
    border-bottom: 1px solid var(--line);
  }
  .year {
    font: var(--type-item);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  h2 {
    margin: 0;
    font: var(--type-heading);
  }
  .meta {
    margin: var(--s-1) 0 0;
    font: var(--type-label);
    color: var(--muted);
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 72px;
    padding: 0 0 var(--s-2);
    border: 0;
    border-bottom: 1px solid var(--line-2);
    border-radius: 0;
    background: none;
    color: var(--ink);
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    field-sizing: content;
    resize: vertical;
  }
  textarea::placeholder {
    color: var(--muted);
    font-style: italic;
  }
  li .act {
    align-self: start;
    min-height: 28px;
  }
  @media (max-width: 900px) {
    .notebook {
      padding-top: 40px;
    }
    li {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .what,
    .write {
      grid-column: 1 / -1;
    }
    .year {
      grid-row: 1;
    }
    li .act {
      grid-row: 1;
      grid-column: 2;
      min-height: var(--touch);
    }
  }
  @media print {
    .exports,
    li .act {
      display: none;
    }
  }
</style>
