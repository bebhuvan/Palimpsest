<script lang="ts">
import { SITE_URL } from "#lib/api.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { roman } from "#lib/dossier-view.ts";

/* What the machines did and did not do, stated plainly so readers can weigh every page. */
const DID = [
  [
    "Drafting the reading",
    "Historian's briefings, realm almanacs, portraits of people and objects, and the notes on connections are drafted by language models from evidence we gathered first.",
  ],
  [
    "Writing the code",
    "The pipeline that compiles the sources and the site you are reading were written with AI coding assistants, directed and checked by a person.",
  ],
  [
    "Reading in other languages",
    "Models helped compare what Wikipedia says about the same subject in several languages, so English is not the only point of view.",
  ],
] as const;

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
  jsonLd={{ "@context": "https://schema.org", "@type": "WebPage", name: "How AI is used on Palimpsest", url: `${SITE_URL}/ai` }}
/>

<SiteHeader />

<main class="ai">
  <p class="gz-kicker">Disclosure</p>
  <h1 class="gz-display">This atlas was made with AI.</h1>
  <p class="lede">
    We use AI heavily, and we would rather you knew. Palimpsest is the work of one person and a great
    deal of machine help: it would not have been possible without it. Thousands of realms, people and
    places could never have been written up by hand. So we let the machines draft, and we built the
    site to check them.
  </p>

  <section>
    <span class="gz-numeral">{roman(1)}</span>
    <h2>What AI does here</h2>
    <dl>
      {#each DID as [term, text] (term)}
        <dt>{term}</dt>
        <dd>{text}</dd>
      {/each}
    </dl>
  </section>

  <section>
    <span class="gz-numeral">{roman(2)}</span>
    <h2>What AI never touches</h2>
    <ul>
      {#each DID_NOT as line (line)}<li>{line}</li>{/each}
    </ul>
  </section>

  <section>
    <span class="gz-numeral">{roman(3)}</span>
    <h2>How its work is checked</h2>
    <p>
      A model only writes from evidence we hand it: the encyclopedia pages, datasets and archive records
      listed as sources. Every drafted passage must cite that evidence, and the build refuses to publish a
      passage whose citations point anywhere else. Each drafted section is marked with a small quill and
      names the model that wrote it, at the end of the page or panel.
    </p>
    <p>
      That keeps the machines honest about where a claim comes from. It does not make them infallible: a
      model can still misread a good source. Treat drafted text as a well-referenced first reading, and
      follow the sources when it matters.
    </p>
  </section>

  <p class="back"><a class="text-link" href="/about">More on how the atlas is made</a></p>
</main>

<SiteFooter />

<style>
  .ai {
    max-width: 760px;
    margin: 0 auto;
    padding: 72px 32px 80px;
  }
  .ai > .gz-kicker {
    color: var(--rubric);
  }
  h1 {
    margin: 20px 0 26px;
    font-size: clamp(40px, 5.6vw, 76px);
    font-weight: 380;
    line-height: 1;
    letter-spacing: -0.034em;
  }
  .lede,
  p,
  dd,
  li {
    font-family: var(--serif);
    font-size: 19px;
    line-height: 1.6;
    color: var(--reading);
  }
  .lede {
    margin: 0;
    font-size: 21px;
  }
  section {
    margin-top: 72px;
  }
  h2 {
    margin: 6px 0 18px;
    font-size: 34px;
    font-weight: 380;
    letter-spacing: -0.024em;
  }
  dl {
    margin: 0;
  }
  dt {
    margin-top: 22px;
    padding-top: 12px;
    border-top: 1px solid var(--ink);
    font-family: var(--serif);
    font-size: 21px;
  }
  dd {
    margin: 6px 0 0;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .back {
    margin-top: 64px;
  }
  @media (max-width: 600px) {
    .ai {
      padding: 48px 16px 64px;
    }
  }
</style>
