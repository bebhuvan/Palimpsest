<script lang="ts">
import PalimpsestMark from "./PalimpsestMark.svelte";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/polity", label: "Realm Almanac" },
  { href: "/explore#trails", label: "Origin trails" },
  { href: "/explore#dossiers", label: "Dossiers" },
  { href: "/world", label: "Years side by side" },
  { href: "/entity", label: "People" },
  { href: "/culture", label: "Cultural almanac" },
  { href: "/about", label: "How it is made" },
  { href: "/credits", label: "Credits & licences" },
  { href: "/ai", label: "How AI is used" },
  { href: "/api/v1/manifest.json", label: "Open data" },
  { href: "https://github.com/bebhuvan/Palimpsest", label: "Source code" },
] as const;
</script>

<!-- The page foot on the night ground: wordmark, motto, one line of links, the colophon. -->
<footer class="site-footer night">
  <div class="inner">
    <a href="/" class="brand">
      <span class="mark"><PalimpsestMark /></span>
      <span class="wordmark">Palimpsest</span>
      <span class="tagline">an atlas of when</span>
    </a>
    <p class="motto">The world's history is braided together. Every claim here carries its source.</p>
    <nav aria-label="Footer">
      <ul>
        {#each LINKS as l (l.href)}<li><a href={l.href}>{l.label}</a></li>{/each}
      </ul>
    </nav>
    <p class="set-in">
      Set in Newsreader and Geist. Code MIT, content
      <a class="licence" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
    </p>
  </div>
</footer>

<style>
  .site-footer {
    margin-top: 56px;
  }
  /* After a night ending ("Where next", a record's sources) the night runs straight on into the
     foot, divided by one hairline. */
  :global(body:has(.night-end)) .site-footer {
    margin-top: 0;
    border-top: 1px solid var(--line);
  }
  .inner {
    max-width: 760px;
    margin: 0 auto;
    /* The home indicator on a notched phone sits over the last lines unless the page clears it. */
    padding: 48px 24px calc(56px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    color: var(--ink);
  }
  .mark {
    display: block;
    width: 36px;
    height: 36px;
  }
  .wordmark {
    font: var(--type-title);
    line-height: 1;
  }
  .tagline {
    margin-top: -4px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .motto {
    max-width: 26em;
    margin: 18px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink-2);
    text-wrap: balance;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 28px;
    list-style: none;
    margin: 28px 0 0;
    padding: 0;
  }
  /* Links in words with space between them; separator dots were left hanging where a line wrapped. */
  li a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
  a:not(.brand) {
    font-family: var(--serif);
    font-size: var(--fs-text);
    color: var(--ink);
    transition: color 180ms ease;
  }
  a:not(.brand):hover {
    color: var(--rubric-ink);
  }
  .set-in a.licence {
    font: inherit;
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .set-in {
    margin: 26px 0 0;
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--muted);
  }
</style>
