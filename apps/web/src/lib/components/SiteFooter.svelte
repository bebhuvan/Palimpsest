<script lang="ts">
const LINKS = [
  { href: "/stories", label: "Short histories" },
  { href: "/world", label: "The world in a year" },
  { href: "/notebook", label: "Notebook" },
  { href: "/about", label: "About" },
  { href: "/ai", label: "How AI is used" },
  { href: "/credits", label: "Sources and credits" },
  { href: "/api/v1/manifest.json", label: "Open data" },
  { href: "https://github.com/bebhuvan/Palimpsest", label: "Source code" },
] as const;
</script>

<footer>
  <p class="line">Every place is written over.</p>
  <nav aria-label="Footer">
    {#each LINKS as l (l.href)}<a href={l.href}>{l.label}</a>{/each}
  </nav>
  <p class="licence">
    Code is MIT, words are <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Every claim carries its source.
  </p>
</footer>

<style>
  footer {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 20px 48px;
    margin-top: var(--space);
    padding: 0 var(--page-x) calc(40px + env(safe-area-inset-bottom));
  }
  /* After a band of colour the foot follows at once. */
  :global(body:has(.where-next)) footer {
    margin-top: var(--s-10);
  }
  .line {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-wordmark);
    letter-spacing: -0.018em;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0 26px;
    font-size: var(--fs-ui);
    font-weight: 500;
  }
  nav a {
    display: inline-flex;
    align-items: center;
    min-height: var(--touch);
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 6px;
  }
  .licence {
    flex-basis: 100%;
    margin: 0;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .licence a {
    color: inherit;
    text-decoration: underline 1px;
    text-underline-offset: 3px;
  }
</style>
