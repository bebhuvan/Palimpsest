<script lang="ts">
import { LENS_META, MAP_LENSES } from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import { PUBLISHER, WEBSITE } from "#lib/structured-data.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { roman } from "#lib/dossier-view.ts";
import { LENS_COLOR } from "#lib/glaze.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const n = (v: number) => v.toLocaleString("en");

/* The promises the atlas keeps, each one something a reader can check on any page. */
const PROMISES = [
  [
    "Every claim carries its source.",
    "Each story lists what it was built from, and the build refuses to publish a passage whose citations point anywhere else.",
  ],
  [
    "No invented connections.",
    "A trade route, a letter or an embassy is drawn only when the record shows it. When two things merely happened at once, we call it the same sky, not a link.",
  ],
  [
    "The whole register of being human.",
    "Massacres, famines and follies sit beside mysticism, finance, chemistry, amber fossils, poems, coins and household letters, without varnish and without melodrama.",
  ],
  [
    "Competing views, doubt and clear doors.",
    "Where chronicles, languages or archaeologists disagree, rival interpretations and surviving doubts are shown as they stand, with inline links so you can inspect the sources yourself.",
  ],
  [
    "Gaps are shown as gaps.",
    "An empty stretch of the map means the sources have not been integrated yet, never that nothing happened there.",
  ],
] as const;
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

<main class="gz-page about">
  <!-- The site's argument in one line, in someone else's words. Quoted briefly: the letter is still in
       copyright, so the full text is linked rather than reproduced. -->
  <figure class="epigraph">
    <blockquote>We are caught in an inescapable network of mutuality, tied in a single garment of destiny.</blockquote>
    <figcaption>
      Martin Luther King Jr.,
      <a href="https://kinginstitute.stanford.edu/letter-birmingham-jail" rel="noopener noreferrer" target="_blank"
        ><cite>Letter from Birmingham Jail</cite></a
      >, 1963
    </figcaption>
  </figure>
  <p class="gz-kicker">About</p>
  <h1 class="gz-display">Every place is written over.</h1>
  <p class="lede">
    A palimpsest is a page that was scraped clean and written on again, with the older writing still
    showing through. Every city, every language, every plate of food is like that. Underneath what you
    see now are the traders who passed through, the scripts that were borrowed, the gods who were
    renamed, the armies, the plagues and the marriages. This atlas is a way of reading the older writing.
  </p>

  <section>
    <span class="gz-numeral">{roman(1)}</span>
    <h2>Why it exists</h2>
    <p>
      If we do not know where we come from, we can never truly understand where we are. Yet across the
      world today, history is routinely abused by political entrepreneurs to sow discord, draw false
      us-versus-them lines, and claim civilizational purity in the service of power. Look closely at any
      place across time and those myths fall apart. Coffee reached Europe through Yemen and Istanbul; zero
      reached your keyboard through India and Baghdad; the chilli in a curry came from Mexico. Nobody is
      immaculate. Far more binds humanity together than separates us apart.
    </p>
    <p>
      Palimpsest is built as a gateway to history, not a replacement encyclopedia. It spans not only crowns
      and wars, but philosophy, economics, finance, religion, spirituality, mysticism, Gnosticism, paganism,
      chemistry, biology, archaeology, paleoentomology and cultural anthropology — the wonder and the
      mystery alongside the horrors, the evil and the everyday banal. Drop in anywhere, read competing
      perspectives and doubts as they stand, and follow the linked doors outward into primary archives,
      digitised books and deeper scholarship.
    </p>
  </section>

  <section>
    <span class="gz-numeral">{roman(2)}</span>
    <h2>How to read it</h2>
    <p>
      Start on the globe. Slide the ruler at the bottom to any year from 3400 BCE to today and the borders
      redraw themselves. Choose a lens to change what the map shows; each asks a different question of the
      same ground.
    </p>
    <dl class="lenses">
      {#each MAP_LENSES as id (id)}
        <div>
          <dt><span class="stroke" style:background={LENS_COLOR[id]} aria-hidden="true"></span>{LENS_META[id].label}</dt>
          <dd>{LENS_META[id].question}</dd>
        </div>
      {/each}
    </dl>
    <p>
      Click a place and a story opens beside the map: a briefing, the people involved, the connections
      drawn across the globe as you read. Origin trails follow one everyday thing, such as coffee, cotton
      or paper, across the centuries. Realms give each kingdom and empire its own almanac of rulers, wars
      and turning points. Every name is a door to the next.
    </p>
  </section>

  <section>
    <span class="gz-numeral">{roman(3)}</span>
    <h2>What it holds</h2>
    <p>
      <strong>{n(data.stats.dossiersCount)}</strong> stories and <strong>{n(data.stats.trailsCount)}</strong>
      origin trails, built on <strong>{n(data.stats.entitiesCount)}</strong> records of people, places and
      things. Beneath them, <strong>{n(data.stats.politiesCount)}</strong> borders through time,
      <strong>{n(data.stats.citiesCount)}</strong> historical cities and
      <strong>{n(data.stats.languagesCount)}</strong> languages. From the archives,
      <strong>{n(data.stats.lettersCount)}</strong> <a class="text-link" href="https://paperlanterns.ink/" target="_blank" rel="noreferrer">letters (Paper Lanterns)</a> in their writers' own words,
      <strong>{n(data.stats.aksharaBooksCount)}</strong> <a class="text-link" href="https://akshara.ink/" target="_blank" rel="noreferrer">rare books (Project Akshara)</a> with
      <strong>{n(data.stats.aksharaTablesCount)}</strong> tables drawn from them, and
      <strong>{n(data.stats.museumCount)}</strong> museum objects and coins.
    </p>
  </section>

  <section>
    <span class="gz-numeral">{roman(4)}</span>
    <h2>What it promises</h2>
    <dl class="promises">
      {#each PROMISES as [title, body] (title)}
        <div>
          <dt>{title}</dt>
          <dd>{body}</dd>
        </div>
      {/each}
    </dl>
  </section>

  <section>
    <span class="gz-numeral">{roman(5)}</span>
    <h2>Who made it</h2>
    <p>
      One person, a great deal of open data, and a great deal of help from AI. The borders, dates,
      letters and objects come straight from historians, cartographers, museums and archives who shared
      their work; language models drafted much of the reading from that evidence, and say so where they
      did. It would not exist otherwise.
    </p>
    <p class="links">
      <a class="text-link" href="/credits">Credits and licences</a>
      <a class="text-link" href="/ai">How AI is used</a>
      <a class="text-link" href="/api/v1/manifest.json">The open data</a>
    </p>
  </section>
</main>

<SiteFooter />

<style>
  .about strong {
    font-weight: 500;
    font-variant-numeric: lining-nums;
    color: var(--ink);
  }
  dl {
    margin: 26px 0 30px;
  }
  dl > div {
    padding: 14px 0 15px;
    border-top: 1px solid var(--line);
  }
  dl > div:first-child {
    border-top-color: var(--ink);
  }
  dt {
    font: var(--type-heading);
    display: flex;
    align-items: center;
    gap: 14px;
    color: var(--ink);
  }
  dd {
    margin: 4px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.55;
    color: var(--ink-2);
  }
  .lenses dd {
    margin-left: 38px;
    font-style: italic;
  }
  .stroke {
    flex: none;
    width: 24px;
    height: 3px;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 28px;
    margin-top: 28px;
  }
  .epigraph {
    margin: 0 0 64px;
    padding: 0 0 28px;
    border-bottom: 1px solid var(--line);
  }
  .epigraph blockquote {
    font: var(--type-title);
    margin: 0;
    max-width: 24em;
    font-style: italic;
    line-height: 1.32;
    color: var(--ink);
  }
  .epigraph blockquote::before {
    content: "“";
    margin-left: -0.45em;
    padding-right: 0.05em;
    color: var(--rubric-ink);
  }
  .epigraph blockquote::after {
    content: "”";
    color: var(--rubric-ink);
  }
  .epigraph figcaption {
    margin-top: 14px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    color: var(--ink-2);
  }
  .epigraph figcaption a {
    color: inherit;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
</style>
