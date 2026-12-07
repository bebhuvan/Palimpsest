<script lang="ts">
import { SITE_URL } from "#lib/api.ts";
import { PUBLISHER, WEBSITE } from "#lib/structured-data.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { roman } from "#lib/dossier-view.ts";

interface Credit {
  name: string;
  href?: string;
  gives: string;
  licence: string;
}

/* Everything the atlas stands on, grouped by what it gives the reader. Licences as the source states them. */
const GROUPS: readonly { title: string; note?: string; credits: readonly Credit[] }[] = [
  {
    title: "The map",
    credits: [
      {
        name: "Cliopatria, from the Seshat Global History Databank",
        href: "https://github.com/Seshat-Global-History-Databank/cliopatria",
        gives: "Every border on the globe: the shapes of more than twelve thousand polities through time.",
        licence: "CC BY 4.0",
      },
      {
        name: "Natural Earth",
        href: "https://www.naturalearthdata.com/",
        gives: "Coastlines, land and the shaded relief under the borders.",
        licence: "Public domain",
      },
      {
        name: "Glottolog 5.3",
        href: "https://glottolog.org/",
        gives: "Languages and the homelands of language families.",
        licence: "CC BY 4.0",
      },
      {
        name: "Reba, Reitsma and Seto, after Chandler and Modelski",
        href: "https://doi.org/10.1038/sdata.2016.34",
        gives: "Historical cities and their populations, from 3700 BCE onward.",
        licence: "CC BY 4.0",
      },
    ],
  },
  {
    title: "The words",
    credits: [
      {
        name: "Wikipedia, in many languages",
        href: "https://www.wikipedia.org/",
        gives: "The encyclopedic evidence behind most stories, read in several languages so English is not the only view.",
        licence: "CC BY-SA 4.0",
      },
      {
        name: "Wikidata",
        href: "https://www.wikidata.org/",
        gives: "Dates, rulers, places and the links between them.",
        licence: "CC0",
      },
      {
        name: "Wikisource and Wikiquote",
        href: "https://wikisource.org/",
        gives: "Primary texts and quotations in their own words.",
        licence: "CC BY-SA 4.0",
      },
    ],
  },
  {
    title: "The objects",
    note: "Every image names its maker and licence where it appears.",
    credits: [
      {
        name: "Wikimedia Commons and its photographers",
        href: "https://commons.wikimedia.org/",
        gives: "Most photographs of places, buildings and manuscripts.",
        licence: "Per image",
      },
      {
        name: "The Metropolitan Museum of Art",
        href: "https://www.metmuseum.org/about-the-met/policies-and-documents/open-access",
        gives: "Objects and their photographs from the Met's open-access collection.",
        licence: "CC0",
      },
      {
        name: "The Cleveland Museum of Art",
        href: "https://www.clevelandart.org/open-access",
        gives: "Objects, coins and their photographs from its open-access collection.",
        licence: "CC0",
      },
      {
        name: "The Art Institute of Chicago",
        href: "https://www.artic.edu/open-access",
        gives: "Objects from its public-domain collection.",
        licence: "CC0",
      },
      {
        name: "Nomisma.org",
        href: "https://nomisma.org/",
        gives: "The shared vocabulary that identifies coins, mints and rulers.",
        licence: "CC BY 3.0",
      },
    ],
  },
  {
    title: "The archives",
    credits: [
      {
        name: "Paper Lanterns",
        gives: "Our own digitisation of primary letters, from East India Company dispatches to scientists' correspondence.",
        licence: "Public domain sources",
      },
      {
        name: "Project Akshara",
        gives: "Our own digitisation of rare books and district handbooks on Indian history, and the tables drawn from them.",
        licence: "Public domain sources",
      },
      {
        name: "The Internet Archive",
        href: "https://archive.org/",
        gives: "The scans many of those letters and books were transcribed from.",
        licence: "Per item",
      },
    ],
  },
  {
    title: "The tools",
    credits: [
      { name: "MapLibre GL", href: "https://maplibre.org/", gives: "Draws the globe.", licence: "BSD 3-Clause" },
      { name: "PMTiles", href: "https://protomaps.com/", gives: "Serves the map from plain files.", licence: "BSD 3-Clause" },
      { name: "Svelte and SvelteKit", href: "https://svelte.dev/", gives: "Builds the pages.", licence: "MIT" },
      { name: "Vite", href: "https://vite.dev/", gives: "Bundles the site.", licence: "MIT" },
      { name: "Zod", href: "https://zod.dev/", gives: "Checks every record before it is published.", licence: "MIT" },
      {
        name: "Bodoni Moda, by Owen Earl (indestructible type*)",
        href: "https://fonts.google.com/specimen/Bodoni+Moda",
        gives: "The titles and the large years.",
        licence: "SIL Open Font License",
      },
      {
        name: "Source Serif 4, by Frank Grießhammer for Adobe",
        href: "https://fonts.google.com/specimen/Source+Serif+4",
        gives: "The reading face.",
        licence: "SIL Open Font License",
      },
      {
        name: "Archivo, by Omnibus-Type",
        href: "https://fonts.google.com/specimen/Archivo",
        gives: "Labels, figures and the lettering on the map.",
        licence: "SIL Open Font License",
      },
    ],
  },
];
</script>

<SeoHead
  title="Credits — Palimpsest"
  description="The open datasets, encyclopedias, museums, archives and tools Palimpsest is built on, with their licences."
  canonicalPath="/credits"
  ogCard="credits"
  jsonLd={{
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Credits — Palimpsest",
    url: `${SITE_URL}/credits`,
    inLanguage: "en",
    publisher: PUBLISHER,
    isPartOf: WEBSITE,
  }}
/>

<SiteHeader />

<main class="gz-page">
  <p class="gz-kicker">Credits</p>
  <h1 class="gz-display">Whose work this is.</h1>
  <p class="lede">
    Nothing here was possible alone. Palimpsest is assembled from the patient public work of historians,
    cartographers, linguists, museum staff, archivists, photographers and thousands of volunteer editors,
    who chose to share what they made. This page thanks them by name. Where a licence asks for credit,
    this is it; where it does not, we give it anyway.
  </p>

  {#each GROUPS as group, i (group.title)}
    <section>
      <span class="gz-numeral">{roman(i + 1)}</span>
      <h2>{group.title}</h2>
      {#if group.note}<p class="note">{group.note}</p>{/if}
      <dl>
        {#each group.credits as c (c.name)}
          <div class="credit">
            <dt>{#if c.href}<a href={c.href} rel="noopener noreferrer" target="_blank">{c.name}</a>{:else}{c.name}{/if}</dt>
            <dd class="gives">{c.gives}</dd>
            <dd class="licence">{c.licence}</dd>
          </div>
        {/each}
      </dl>
    </section>
  {/each}

  <p class="after">
    Our own text and code are open too. If you spot a missing credit or a wrong licence, it is a bug, and
    we want to fix it. <a class="text-link" href="/ai">How AI is used</a>
  </p>
</main>

<SiteFooter />

<style>
  .note {
    margin: -6px 0 18px;
    font-style: italic;
    font-size: var(--fs-text);
    color: var(--ink-2);
  }
  dl {
    margin: 0;
  }
  .credit {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 24px;
    padding: 14px 0 15px;
    border-top: 1px solid var(--line);
  }
  .credit:first-child {
    border-top-color: var(--ink);
  }
  dt {
    font: var(--type-heading);
    grid-column: 1;
    line-height: 1.3;
  }
  dt a {
    color: var(--ink);
    text-decoration: none;
    transition: color 160ms ease;
  }
  dt a:hover {
    color: var(--rubric-ink);
  }
  dd {
    margin: 0;
  }
  .gives {
    grid-column: 1;
    margin-top: 4px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .licence {
    grid-column: 2;
    grid-row: 1;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
    white-space: nowrap;
  }
  .after {
    margin-top: 72px;
    font-size: var(--fs-text);
  }
  @media (max-width: 600px) {
    .credit {
      grid-template-columns: 1fr;
    }
    .licence {
      grid-column: 1;
      grid-row: auto;
      margin-top: 4px;
    }
  }
</style>
