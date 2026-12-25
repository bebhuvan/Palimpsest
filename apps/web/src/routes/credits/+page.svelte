<script lang="ts">
import { SITE_URL } from "#lib/api.ts";
import { PUBLISHER, WEBSITE } from "#lib/structured-data.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import Chapter from "#lib/components/Chapter.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import Prose from "#lib/components/Prose.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import Terms from "#lib/components/Terms.svelte";

interface Credit {
  name: string;
  href?: string;
  text: string;
  note: string;
}

/* Everything the atlas stands on, grouped by what it gives the reader. Licences as the source states them. */
const GROUPS: readonly { title: string; said?: string; credits: readonly Credit[] }[] = [
  {
    title: "The map",
    credits: [
      {
        name: "Cliopatria, from the Seshat Global History Databank",
        href: "https://github.com/Seshat-Global-History-Databank/cliopatria",
        text: "Every border on the globe: the shapes of more than twelve thousand polities through time.",
        note: "CC BY 4.0",
      },
      {
        name: "Natural Earth",
        href: "https://www.naturalearthdata.com/",
        text: "Coastlines, land and the shaded relief under the borders.",
        note: "Public domain",
      },
      {
        name: "Glottolog 5.3",
        href: "https://glottolog.org/",
        text: "Languages and the homelands of language families.",
        note: "CC BY 4.0",
      },
      {
        name: "Reba, Reitsma and Seto, after Chandler and Modelski",
        href: "https://doi.org/10.1038/sdata.2016.34",
        text: "Historical cities and their populations, from 3700 BCE onward.",
        note: "CC BY 4.0",
      },
    ],
  },
  {
    title: "The words",
    credits: [
      {
        name: "Wikipedia, in many languages",
        href: "https://www.wikipedia.org/",
        text: "The encyclopedic evidence behind most stories, read in several languages so English is not the only view.",
        note: "CC BY-SA 4.0",
      },
      {
        name: "Wikidata",
        href: "https://www.wikidata.org/",
        text: "Dates, rulers, places and the links between them.",
        note: "CC0",
      },
      {
        name: "Wikisource and Wikiquote",
        href: "https://wikisource.org/",
        text: "Primary texts and quotations in their own words.",
        note: "CC BY-SA 4.0",
      },
    ],
  },
  {
    title: "The objects",
    said: "Every image names its maker and licence where it appears.",
    credits: [
      {
        name: "Wikimedia Commons and its photographers",
        href: "https://commons.wikimedia.org/",
        text: "Most photographs of places, buildings and manuscripts.",
        note: "Per image",
      },
      {
        name: "The Metropolitan Museum of Art",
        href: "https://www.metmuseum.org/about-the-met/policies-and-documents/open-access",
        text: "Objects and their photographs from the Met's open-access collection.",
        note: "CC0",
      },
      {
        name: "The Cleveland Museum of Art",
        href: "https://www.clevelandart.org/open-access",
        text: "Objects, coins and their photographs from its open-access collection.",
        note: "CC0",
      },
      {
        name: "The Art Institute of Chicago",
        href: "https://www.artic.edu/open-access",
        text: "Objects from its public-domain collection.",
        note: "CC0",
      },
      {
        name: "Nomisma.org",
        href: "https://nomisma.org/",
        text: "The shared vocabulary that identifies coins, mints and rulers.",
        note: "CC BY 3.0",
      },
    ],
  },
  {
    title: "The archives",
    credits: [
      {
        name: "Paper Lanterns",
        text: "Our own digitisation of primary letters, from East India Company dispatches to scientists' correspondence.",
        note: "Public domain sources",
      },
      {
        name: "Project Akshara",
        text: "Our own digitisation of rare books and district handbooks on Indian history, and the tables drawn from them.",
        note: "Public domain sources",
      },
      {
        name: "The Internet Archive",
        href: "https://archive.org/",
        text: "The scans many of those letters and books were transcribed from.",
        note: "Per item",
      },
    ],
  },
  {
    title: "The tools",
    credits: [
      { name: "MapLibre GL", href: "https://maplibre.org/", text: "Draws the globe.", note: "BSD 3-Clause" },
      { name: "PMTiles", href: "https://protomaps.com/", text: "Serves the map from plain files.", note: "BSD 3-Clause" },
      { name: "Svelte and SvelteKit", href: "https://svelte.dev/", text: "Builds the pages.", note: "MIT" },
      { name: "Vite", href: "https://vite.dev/", text: "Bundles the site.", note: "MIT" },
      { name: "Zod", href: "https://zod.dev/", text: "Checks every record before it is published.", note: "MIT" },
      {
        name: "Source Serif 4, by Frank Grießhammer",
        href: "https://github.com/adobe-fonts/source-serif",
        text: "The titles, the large years and the reading text.",
        note: "SIL Open Font License",
      },
      {
        name: "Mona Sans, by GitHub",
        href: "https://github.com/github/mona-sans",
        text: "Labels, figures and the lettering on the map.",
        note: "SIL Open Font License",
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
<main>
  <ListHead title="Whose work this is">
    Nothing here was possible alone. Palimpsest is assembled from the patient public work of historians,
    cartographers, linguists, museum staff, archivists, photographers and thousands of volunteer editors,
    who chose to share what they made. This page thanks them by name. Where a licence asks for credit,
    this is it; where it does not, we give it anyway.
  </ListHead>
  {#each GROUPS as group (group.title)}
    <Chapter id={group.title.toLowerCase().replaceAll(" ", "-")} name={group.title}>
      {#if group.said}<Prose><p>{group.said}</p></Prose>{/if}
      <Terms terms={group.credits} />
    </Chapter>
  {/each}
  <Chapter id="missing" name="Something missing"><Prose><p>
    Our own text and code are open too. If you spot a missing credit or a wrong licence, it is a bug, and
    we want to fix it. <a href="/ai">How AI is used</a>
  </p></Prose></Chapter>
</main>
<SiteFooter />
