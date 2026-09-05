<script lang="ts">
  // The design spike's menu (P3 ㉔): six treatments of 1543 for the owner's
  // pick. Prerendered — the pages are static design artifacts.
  let { data } = $props();
</script>

<svelte:head>
  <title>Lens design spike — 1543 six ways — Palimpsest</title>
  <meta
    name="description"
    content="Six map grammars for the same year, rendered on real data. The owner picks; the winner becomes the production grammar."
  />
</svelte:head>

<main>
  <h1>Lens design spike — 1543, six ways</h1>
  <p class="note">{data.note}</p>
  <p class="pick">
    <strong>To pick:</strong> open a treatment, then reply with its lens name
    (power-conflict, belief-meaning, knowledge-ideas, society-culture,
    exchange-movement, crisis-catastrophe). The winner becomes the production
    grammar; this spike then retires.
  </p>
  <ul class="menu">
    {#each data.treatments as t}
      <li>
        <a href="/lens/spike/{t.lens}" style="border-left-color: {t.hue}">
          <strong>{t.name}</strong>
          <span>{t.idea}</span>
          <span class="quiet">{t.lines} register line{t.lines === 1 ? "" : "s"} · {t.nodes} mapped place{t.nodes === 1 ? "" : "s"}</span>
        </a>
      </li>
    {/each}
  </ul>
</main>

<style>
  main {
    max-width: 44rem;
    margin: 0 auto;
    padding: 2rem 1.5rem;
  }
  .note {
    background: rgba(255, 255, 253, 0.9);
    padding: 0.75rem 1rem;
    border-radius: 6px;
  }
  .menu {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 0.75rem;
  }
  .menu a {
    display: grid;
    gap: 0.25rem;
    padding: 0.75rem 1rem;
    border: 1px solid #d8d2c4;
    border-left-width: 4px;
    border-radius: 6px;
    text-decoration: none;
    color: inherit;
  }
  .menu a:hover {
    border-color: #8c8172;
  }
  .quiet {
    color: #6b675e;
    font-size: 0.85rem;
  }
</style>
