<script lang="ts">
import Wordmark from "./Wordmark.svelte";

const GROUPS = [
  {
    title: "Read",
    links: [
      { href: "/", label: "The atlas" },
      { href: "/explore#dossiers", label: "Dossiers" },
      { href: "/polity", label: "Realm almanac" },
      { href: "/explore#trails", label: "Origin trails" },
      { href: "/world", label: "Years side by side" },
      { href: "/entity", label: "People by lifetime" },
      { href: "/culture", label: "Cultural almanac" },
      { href: "/notebook", label: "Your notebook" },
    ],
  },
  {
    title: "How it is made",
    links: [
      { href: "/about", label: "About" },
      { href: "/ai", label: "How AI is used" },
      { href: "/credits", label: "Credits & licences" },
      { href: "/api/v1/manifest.json", label: "Open data" },
      { href: "https://github.com/bebhuvan/Palimpsest", label: "Source code" },
    ],
  },
] as const;
</script>

<!-- The page foot: the wordmark and motto on the page's left margin, the links in two columns at its right. -->
<footer class="site-footer night">
  <div class="inner">
    <div class="sign">
      <a href="/" class="brand"><Wordmark size="header" /></a>
      <p class="motto">The world's history is braided together. Every claim here carries its source.</p>
    </div>
    <nav aria-label="Footer">
      {#each GROUPS as g (g.title)}
        <div>
          <h2>{g.title}</h2>
          <ul>
            {#each g.links as l (l.href)}<li><a href={l.href}>{l.label}</a></li>{/each}
          </ul>
        </div>
      {/each}
    </nav>
    <p class="set-in">
      Set in Newsreader and Geist. Code MIT, content
      <a class="licence" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
    </p>
  </div>
</footer>

<style>
  .site-footer {
    margin-top: var(--s-10);
  }
  /* After a night ending ("Where next", a record's sources) the night runs straight on into the
     foot, divided by one hairline. */
  :global(body:has(.night-end)) .site-footer {
    margin-top: 0;
    border-top: 1px solid var(--line-2);
  }
  .inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--s-9) var(--s-8);
    max-width: var(--frame);
    margin: 0 auto;
    /* The home indicator on a notched phone sits over the last lines unless the page clears it. */
    padding: var(--s-10) var(--page-x) calc(var(--s-8) + env(safe-area-inset-bottom));
  }
  .brand {
    display: inline-block;
    text-decoration: none;
  }
  .motto {
    max-width: 24em;
    margin: var(--s-4) 0 0;
    font: var(--type-dek);
    color: var(--ink-2);
    text-wrap: balance;
  }
  nav {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 200px));
    column-gap: var(--s-8);
  }
  h2 {
    margin: 0 0 var(--s-2);
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--faint);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li a {
    display: flex;
    align-items: center;
    min-height: 34px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink);
    text-decoration: none;
    transition: color var(--t-quick) ease;
  }
  li a:hover {
    color: var(--rubric-ink);
  }
  .set-in {
    grid-column: 1 / -1;
    margin: 0;
    padding-top: var(--s-4);
    border-top: 1px solid var(--line-2);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .licence {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  @media (max-width: 860px) {
    .inner {
      grid-template-columns: minmax(0, 1fr);
      padding-top: var(--s-9);
    }
    nav {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: var(--s-5);
    }
    li a {
      min-height: var(--touch);
    }
  }
</style>
