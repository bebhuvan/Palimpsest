<script lang="ts">
import { LENS_META, MAP_LENSES } from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import Icon from "#lib/components/Icon.svelte";
import Ornament from "#lib/components/Ornament.svelte";
import { roman } from "#lib/dossier-view.ts";
import { LENS_COLOR } from "#lib/glaze.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const n = (v: number) => v.toLocaleString("en");

const PILLARS = [
  [
    "Who we are and where we come from",
    "Who walked the ground you stand on, and how your language, livelihood and customs came to be: the kings and poets, and the unnamed millions.",
  ],
  [
    "Citizens of one world",
    "Humanity has always been braided together, more connected than divided. The arcs on the globe are there to make you feel it.",
  ],
  [
    "The truth, beautiful and horrible",
    "Massacres and famines alongside poetry, science and love letters. The full human register, without varnish and without melodrama.",
  ],
  [
    "Change is not a straight line",
    "History is not a march from Athens to the modern West. Drop in at any place and any moment, and follow the links outward.",
  ],
  [
    "A fair world",
    "No region is silent because English Wikipedia is. Monsoon ports, African empires and peoples without states get first-class seats; gaps are shown honestly.",
  ],
  [
    "Let serendipity ambush you",
    "Discovery should not be luck. Every page hands you one more thread to pull.",
  ],
] as const;
</script>

<SeoHead
  title="About — Palimpsest"
  description="Why Palimpsest exists, what is in it, and how it is made: a time-scrubbed globe of connected world history where every claim carries its source."
  canonicalPath="/about"
  jsonLd={{ "@context": "https://schema.org", "@type": "AboutPage", name: "About Palimpsest", url: `${SITE_URL}/about` }}
/>

<SiteHeader current="about" />

<main class="about">
  <section class="hero">
    <p class="gz-kicker">About the atlas</p>
    <h1 class="gz-display">A map is the gateway to serendipity.</h1>
    <p class="lede">
      Land on a globe that spans all of recorded history. Drag through time, click a place, and within
      seconds you are reading: people, letters, trade routes, plagues, poems. Every name is a door. An
      hour later you have crossed three centuries and four continents, and you know things you didn't
      know you didn't know.
    </p>
  </section>

  <section class="block">
    <span class="gz-numeral">{roman(1)}</span>
    <h2>There is no pure people.</h2>
    <p class="intro">
      Everywhere, history is weaponised through myths of purity and sectarian revisionism. Look at any
      place across time, at its trade, migrations, borrowed scripts, shared plagues, translations and
      marriages, and one thing becomes undeniable: every culture is a palimpsest of encounters. This
      atlas exists to make those links visible.
    </p>
    <ol class="pillars">
      {#each PILLARS as [title, body], i (title)}
        <li>
          <div class="num">{roman(i + 1)}</div>
          <h3>{title}</h3>
          <p>{body}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section class="block">
    <span class="gz-numeral">{roman(2)}</span>
    <h2>Six lenses, six questions</h2>
    <p class="intro">Each lens changes what the globe draws.</p>
    <div class="lenses">
      {#each MAP_LENSES as id (id)}
        <div class="lens">
          <div class="lens-name">
            <span class="gz-medal on" style:--medal-fill={LENS_COLOR[id]}><Icon name={id} size={20} /></span>{LENS_META[id].label}
          </div>
          <p>{LENS_META[id].question}</p>
        </div>
      {/each}
    </div>
  </section>

  <section class="block">
    <span class="gz-numeral">{roman(3)}</span>
    <h2>What is in the atlas today</h2>
    <p class="counts">
      <strong>{n(data.stats.dossiersCount)}</strong> dossiers and <strong>{n(data.stats.trailsCount)}</strong>
      everyday origin trails, built on <strong>{n(data.stats.entitiesCount)}</strong> records of people,
      places and things. Underneath them: <strong>{n(data.stats.politiesCount)}</strong> polity shapes
      through time, <strong>{n(data.stats.citiesCount)}</strong> historical cities and
      <strong>{n(data.stats.languagesCount)}</strong> languages. From the archives:
      <strong>{n(data.stats.lettersCount)}</strong> primary letters,
      <strong>{n(data.stats.aksharaBooksCount)}</strong> rare books with
      <strong>{n(data.stats.aksharaTablesCount)}</strong> tables drawn from them, and
      <strong>{n(data.stats.museumCount)}</strong> open-access museum objects and coins.
    </p>
  </section>

  <section class="block honest">
    <span class="gz-numeral">{roman(4)}</span>
    <h2>How it is made, honestly</h2>
    <p>
      Most of the atlas is assembled by code straight from structured evidence: borders, coordinates,
      dates, dynasty trees, city populations, languages, museum objects and the verbatim text of
      letters.
    </p>
    <p>
      The historian's briefings and some connection notes are drafted by a language model from the
      cited evidence. Those passages say so where they appear, and each one cites its sources. The
      build refuses to publish a passage whose citations do not point to a source in the evidence it
      was given.
    </p>
    <p>
      We use AI heavily, and the atlas would not exist without it.
      <a class="text-link" href="/ai">How AI is used, and how it is checked</a>.
    </p>
    <p>
      Where the record is thin, the atlas says so. An empty region means we have not found the
      sources yet, never that nothing happened.
    </p>
  </section>

  <div class="about-ornament"><Ornament /></div>
  <section id="sources" class="block sources">
    <h2>Sources and licences</h2>
    <div class="source-grid">
      <div>
        <h3>Original digitisation</h3>
        <p>
          Paper Lanterns: primary letters, including East India Company dispatches. Project Akshara:
          rare books and district handbooks on Indian history.
        </p>
      </div>
      <div>
        <h3>Maps and people</h3>
        <p>
          Cliopatria / Seshat polity borders v0.2.0 (CC BY 4.0) · Natural Earth (public domain) ·
          Glottolog 5.3 languages (CC BY 4.0) · Reba / Chandler historical city populations (CC BY 4.0).
        </p>
      </div>
      <div>
        <h3>Encyclopaedias and museums</h3>
        <p>
          Wikidata (CC0) · Wikipedia in several languages, Wikisource and Wikiquote (CC BY-SA 4.0) ·
          Wikimedia Commons (licence per image) · The Met, Cleveland Museum of Art, Art Institute of
          Chicago (CC0) · Nomisma.org (CC BY 3.0).
        </p>
      </div>
      <div>
        <h3>Type</h3>
        <p>Newsreader and Figtree, both under the SIL Open Font License, served from this site.</p>
      </div>
    </div>
  </section>
</main>

<SiteFooter />

<style>
  .about {
    max-width: 1080px;
    margin: 0 auto;
    padding: 72px 32px 80px;
  }
  .hero .gz-kicker {
    color: var(--rubric);
  }
  h1 {
    margin: 20px 0 26px;
    max-width: 14em;
    font-size: clamp(40px, 5.6vw, 88px);
    font-weight: 380;
    line-height: 0.98;
    letter-spacing: -0.034em;
  }
  .lede {
    margin: 0;
    max-width: 32em;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums;
  }
  .lede::first-letter {
    float: left;
    margin: 0.07em 0.1em 0 0;
    font-size: 4.6em;
    line-height: 0.78;
    color: var(--rubric);
  }
  .block {
    margin-top: 96px;
  }
  .block h2 {
    margin: 0 0 12px;
    max-width: 22em;
    font-size: 36px;
    font-weight: 380;
    line-height: 1.1;
    letter-spacing: -0.026em;
  }
  .intro {
    margin: 0 0 44px;
    max-width: 40em;
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .pillars {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 36px 48px;
  }
  .pillars li {
    padding-top: 14px;
    border-top: 1px solid var(--ink);
  }
  .num {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    letter-spacing: 0.06em;
    color: var(--rubric);
  }
  .pillars h3 {
    margin: 8px 0 10px;
    font-size: 24px;
    font-weight: 380;
    line-height: 1.25;
  }
  .pillars p {
    margin: 0;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.65;
    color: var(--ink-2);
  }
  .lenses {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 32px 48px;
  }
  .lens {
    padding-top: 16px;
    border-top: 1px solid var(--ink);
  }
  .lens-name {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .lens-name .gz-medal {
    --medal-size: 28px;
  }
  .about-ornament {
    margin-top: 96px;
  }
  .about-ornament + .block {
    margin-top: 36px;
    padding-top: 0;
    border-top: 0;
  }
  .lens p {
    margin: 12px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.45;
    color: var(--ink-2);
  }
  .counts {
    margin: 8px 0 0;
    max-width: 34em;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.75;
    color: var(--reading);
  }
  .counts strong {
    font-weight: 380;
    font-size: 1.35em;
    color: var(--ink);
    font-variant-numeric: lining-nums;
  }
  .honest p {
    margin: 0 0 18px;
    max-width: 40em;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.75;
    color: var(--reading);
  }
  .sources {
    padding-top: 40px;
    scroll-margin-top: 24px;
  }
  .sources h2 {
    font-size: 36px;
    font-weight: 380;
    margin-bottom: 22px;
  }
  .source-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 28px 40px;
  }
  .source-grid > div {
    padding-top: 12px;
    border-top: 1px solid var(--ink);
  }
  .source-grid h3 {
    margin: 0 0 8px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--ink);
  }
  .source-grid p {
    margin: 0;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    line-height: 1.6;
  }
  @media (max-width: 900px) {
    .about {
      padding: 40px 20px 56px;
    }
    .lede {
      font-size: 17px;
    font-weight: 400;
    }
    .block {
      margin-top: 64px;
    }
    .block h2 {
      font-size: 28px;
    font-weight: 380;
    }
    .intro {
      font-size: 17px;
    font-weight: 400;
    }
    .counts {
      font-size: 20px;
    font-weight: 400;
    }
  }
</style>
