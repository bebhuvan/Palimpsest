<script lang="ts">
import { onMount } from "svelte";
import { SITE_URL } from "#lib/api.ts";
import Acts from "#lib/components/Acts.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import YearTick from "#lib/components/YearTick.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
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
<main>
  <ListHead title="Your notebook">
    Pages you keep, in order of time, with your notes and their sources. It stays in this browser and is sent nowhere.
  </ListHead>

  <section aria-label="Kept pages">
    {#if removed}
      <p class="said" role="status">Removed {removed.title}. <button type="button" class="text-link" onclick={putBack}>Put it back</button></p>
    {/if}
    {#if unsaved}<p class="said" role="alert">This browser would not save that note. Copy it somewhere safe.</p>{/if}

    {#if ready && pages.length === 0}
      <p class="blank">Nothing kept yet. Press Keep on any story, realm, person, trail or year, and it waits here with its sources.</p>
      <Acts><a class="act" href="/world">Start with a year</a><a class="act" href="/dossier">Start with a story</a></Acts>
    {:else if pages.length > 0}
      <ol>
        {#each pages as p, i (p.path)}
          <li>
            <YearTick year={p.year} />
            <div>
              <h2><a href={p.path}>{p.title}</a></h2>
              <p class="kind">{p.kind}{#if p.sources.length > 0}, {p.sources.length} {p.sources.length === 1 ? "source" : "sources"}{/if}. <button type="button" onclick={() => remove(p)}>Remove<span class="visually-hidden"> {p.title}</span></button></p>
            </div>
            <div>
              <label class="visually-hidden" for={`note-${i}`}>Your note on {p.title}</label>
              <textarea id={`note-${i}`} rows="1" placeholder="Your note" value={p.note} oninput={(ev) => setNote(p.path, ev.currentTarget.value)}></textarea>
            </div>
          </li>
        {/each}
      </ol>
      <div class="exports">
        <p>Take away the sources</p>
        <Acts>{#each FORMATS as f (f.id)}<button type="button" class="act" onclick={() => download(f)}>{f.label}</button>{/each}</Acts>
      </div>
    {/if}
  </section>
</main>
<SiteFooter />

<style>
  section {
    min-height: 34vh;
    margin: 0 var(--page-x);
  }
  .said,
  .kind,
  .exports p {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
  .said {
    margin-bottom: 22px;
  }
  .blank {
    max-width: 26em;
    margin: 0 0 14px;
    font-family: var(--serif);
    font-size: var(--fs-lead);
    line-height: 1.42;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 8em minmax(0, 1fr) minmax(0, 1fr);
    column-gap: var(--gap);
    align-items: baseline;
    padding: 16px 0;
  }
  h2 {
    margin: 0 0 4px;
    font-family: var(--serif);
    font-size: var(--fs-next);
    font-weight: 380;
    line-height: 1.16;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
  h2 a {
    color: inherit;
    text-decoration: none;
  }
  h2 a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  .kind button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-decoration: underline 1px var(--underline);
    text-underline-offset: 4px;
    cursor: pointer;
  }
  .kind button:hover {
    color: var(--ink);
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 40px;
    padding: 0 0 6px;
    border: 0;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink);
    field-sizing: content;
    resize: none;
  }
  textarea::placeholder {
    color: var(--muted);
    opacity: 1;
  }
  .exports {
    margin-top: 48px;
  }
  @media (max-width: 860px) {
    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      row-gap: 6px;
      padding: 20px 0;
    }
    .kind button {
      min-height: var(--touch);
    }
  }
  @media print {
    .exports,
    .kind button {
      display: none;
    }
  }
</style>
