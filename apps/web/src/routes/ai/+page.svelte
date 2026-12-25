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

/* What the machines did and did not do, stated plainly so readers can weigh every page. */
const DID = [
  {
    name: "Drafting the reading",
    text: "Historian's briefings, realm almanacs, portraits of people and objects, and the notes on connections are drafted by language models from evidence we gathered first.",
  },
  {
    name: "Writing the code",
    text: "The pipeline that compiles the sources and the site you are reading were written with AI coding assistants, directed and checked by a person.",
  },
  {
    name: "Reading in other languages",
    text: "Models helped compare what Wikipedia says about the same subject in several languages, so English is not the only point of view.",
  },
];

const DID_NOT = [
  "Borders, coordinates, dates, dynasties, city populations and languages come from published datasets, compiled by code.",
  "Letters and inscriptions are quoted from their sources, not rewritten.",
  "Museum objects and their images come from the museums that hold them, with their licences.",
] as const;
</script>

<SeoHead
  title="How AI is used — Palimpsest"
  description="Palimpsest is built with AI, heavily. What the models draft, what they never touch, and how their work is checked."
  canonicalPath="/ai"
  ogCard="ai"
  jsonLd={{
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "How AI is used on Palimpsest",
    url: `${SITE_URL}/ai`,
    inLanguage: "en",
    publisher: PUBLISHER,
    isPartOf: WEBSITE,
  }}
/>

<SiteHeader />
<main>
  <ListHead title="This atlas was made with AI">
    We use AI heavily, and we would rather you knew. Palimpsest is the work of one person and a great
    deal of machine help: it would not have been possible without it. Thousands of realms, people and
    places could never have been written up by hand. So we let the machines draft, and we built the
    site to check them.
  </ListHead>
  <Chapter id="does" name="What AI does here"><Terms terms={DID} /></Chapter>
  <Chapter id="never" name="What AI never touches">
    <Prose>{#each DID_NOT as line (line)}<p>{line}</p>{/each}</Prose>
  </Chapter>
  <Chapter id="checked" name="How its work is checked">
    <Prose><p>
      A model only writes from evidence we hand it: the encyclopedia pages, datasets and archive records
      listed as sources. Every drafted passage must cite that evidence, and the build refuses to publish a
      passage whose citations point anywhere else. Each drafted section is marked with a small quill and
      names the model that wrote it, at the end of the page or panel.
    </p><p>
      That keeps the machines honest about where a claim comes from. It does not make them infallible: a
      model can still misread a good source. Treat drafted text as a well-referenced first reading, and
      follow the sources when it matters.
    </p><p><a href="/about">More on how the atlas is made</a></p></Prose>
  </Chapter>
</main>
<SiteFooter />
