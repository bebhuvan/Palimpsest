<script lang="ts">
import { LENS_META, MAP_LENSES } from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import { PUBLISHER, WEBSITE } from "#lib/structured-data.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import Acts from "#lib/components/Acts.svelte";
import Chapter from "#lib/components/Chapter.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import Part from "#lib/components/Part.svelte";
import Prose from "#lib/components/Prose.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import Terms from "#lib/components/Terms.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const n = (v: number) => v.toLocaleString("en");

/* The promises the atlas keeps, each one something a reader can check on any page. */
const PROMISES = [
  {
    name: "Every claim carries its source",
    text: "Each story lists what it was built from, and the build refuses to publish a passage whose citations point anywhere else.",
  },
  {
    name: "No invented connections",
    text: "A trade route, a letter or an embassy is drawn only when the record shows it. When two things merely happened at once, we call it the same sky, not a link.",
  },
  {
    name: "The whole register of being human",
    text: "Massacres, famines and follies sit beside mysticism, finance, chemistry, amber fossils, poems, coins and household letters, without varnish and without melodrama.",
  },
  {
    name: "Competing views, doubt and clear doors",
    text: "Where chronicles, languages or archaeologists disagree, rival interpretations and surviving doubts are shown as they stand, with inline links so you can inspect the sources yourself.",
  },
  {
    name: "Gaps are shown as gaps",
    text: "An empty stretch of the map means the sources have not been integrated yet, never that nothing happened there.",
  },
];
const LENSES = MAP_LENSES.map((id) => ({ name: LENS_META[id].label, text: LENS_META[id].question }));
</script>

<SeoHead
  title="About — Palimpsest"
  description="Why Palimpsest exists, how to read it, and what it promises: a globe of connected world history where every claim carries its source."
  canonicalPath="/about"
  ogCard="about"
  jsonLd={{
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About Palimpsest",
    url: `${SITE_URL}/about`,
    inLanguage: "en",
    publisher: PUBLISHER,
    isPartOf: WEBSITE,
  }}
/>

<SiteHeader current="about" />
<main>
  <ListHead title="Every place is written over">What Palimpsest is, and what it promises.</ListHead>

  <Chapter id="what" name="What it is">
    <Part><Prose><p class="first">
    A palimpsest is a page that was scraped clean and written on again, with the older writing still
    showing through. Every city, every language, every plate of food is like that. Underneath what you
    see now are the traders who passed through, the scripts that were borrowed, the gods who were
    renamed, the armies, the plagues and the marriages. This atlas is a way of reading the older writing.
  </p></Prose></Part>
    <!-- The site's argument in one line, in someone else's words. Quoted briefly: the letter is still in
         copyright, so the full text is linked rather than reproduced. -->
    <Part>
<figure>
    <blockquote>We are caught in an inescapable network of mutuality, tied in a single garment of destiny.</blockquote>
    <figcaption>
      Martin Luther King Jr.,
      <a href="https://kinginstitute.stanford.edu/letter-birmingham-jail" rel="noopener noreferrer" target="_blank"
        ><cite>Letter from Birmingham Jail</cite></a
      >, 1963
    </figcaption>
  </figure>
    </Part>
  </Chapter>

  <Chapter id="why" name="Why it exists"><Prose><p>
      If we do not know where we come from, we can never truly understand where we are. Yet across the
      world today, history is routinely abused by political entrepreneurs to sow discord, draw false
      us-versus-them lines, and claim civilizational purity in the service of power. Look closely at any
      place across time and those myths fall apart. Coffee reached Europe through Yemen and Istanbul; zero
      reached your keyboard through India and Baghdad; the chilli in a curry came from Mexico. Nobody is
      immaculate. Far more binds humanity together than separates us apart.
    </p><p>
      Palimpsest is built as a gateway to history, not a replacement encyclopedia. It spans not only crowns
      and wars, but philosophy, economics, finance, religion, spirituality, mysticism, Gnosticism, paganism,
      chemistry, biology, archaeology, paleoentomology and cultural anthropology — the wonder and the
      mystery alongside the horrors, the evil and the everyday banal. Drop in anywhere, read competing
      perspectives and doubts as they stand, and follow the linked doors outward into primary archives,
      digitised books and deeper scholarship.
    </p></Prose></Chapter>

  <Chapter id="how" name="How to read it">
    <Part><Prose><p>
      Start on the globe. Slide the ruler at the bottom to any year from 3400 BCE to today and the borders
      redraw themselves. Choose a lens to change what the map shows; each asks a different question of the
      same ground.
    </p></Prose></Part>
    <Part><Terms terms={LENSES} /></Part>
    <Part><Prose><p>
      Click a place and a story opens beside the map: a briefing, the people involved, the connections
      drawn across the globe as you read. Origin trails follow one everyday thing, such as coffee, cotton
      or paper, across the centuries. Realms give each kingdom and empire its own almanac of rulers, wars
      and turning points. Every name is a door to the next.
    </p></Prose></Part>
  </Chapter>

  <Chapter id="holds" name="What it holds"><Prose><p>
      <strong>{n(data.stats.dossiersCount)}</strong> stories and <strong>{n(data.stats.trailsCount)}</strong>
      origin trails, built on <strong>{n(data.stats.entitiesCount)}</strong> records of people, places and
      things. Beneath them, <strong>{n(data.stats.politiesCount)}</strong> borders through time,
      <strong>{n(data.stats.citiesCount)}</strong> historical cities and
      <strong>{n(data.stats.languagesCount)}</strong> languages. From the archives,
      <strong>{n(data.stats.lettersCount)}</strong> <a href="https://paperlanterns.ink/" target="_blank" rel="noreferrer">letters (Paper Lanterns)</a> in their writers' own words,
      <strong>{n(data.stats.aksharaBooksCount)}</strong> <a href="https://akshara.ink/" target="_blank" rel="noreferrer">rare books (Project Akshara)</a> with
      <strong>{n(data.stats.aksharaTablesCount)}</strong> tables drawn from them, and
      <strong>{n(data.stats.museumCount)}</strong> museum objects and coins.
    </p></Prose></Chapter>

  <Chapter id="promises" name="What it promises"><Terms terms={PROMISES} /></Chapter>

  <Chapter id="who" name="Who made it">
    <Prose><p>
      One person, a great deal of open data, and a great deal of help from AI. The borders, dates,
      letters and objects come straight from historians, cartographers, museums and archives who shared
      their work; language models drafted much of the reading from that evidence, and say so where they
      did. It would not exist otherwise.
    </p></Prose>
    <Acts>
      <a class="act" href="/credits">Credits and licences</a>
      <a class="act" href="/ai">How AI is used</a>
      <a class="act" href="/api/v1/manifest.json">The open data</a>
    </Acts>
  </Chapter>
</main>
<SiteFooter />

<style>
  strong {
    font-weight: 500;
  }
  .first {
    font-size: var(--fs-lead);
    line-height: 1.42;
  }
  figure {
    margin: 0;
  }
  blockquote {
    max-width: 17em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-title);
    font-weight: 340;
    line-height: 1.14;
    letter-spacing: -0.026em;
    text-wrap: balance;
  }
  figcaption {
    margin-top: 18px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  main a {
    color: inherit;
    text-decoration-color: var(--underline);
    text-underline-offset: 3px;
  }
</style>
