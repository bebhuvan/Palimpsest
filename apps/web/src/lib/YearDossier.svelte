<script lang="ts">
  import { LENSES, type LensId, type YearDossier } from "@palimpsest/contracts";

  let { dossier }: { dossier: YearDossier } = $props();

  const LENS_TITLES: Record<LensId, string> = {
    "power-conflict": "Power & conflict",
    "belief-meaning": "Belief & meaning",
    "knowledge-ideas": "Knowledge & ideas",
    "society-culture": "Society & culture",
    "exchange-movement": "Exchange & movement",
    "crisis-catastrophe": "Crisis & catastrophe",
  };

  const registerByLens = $derived(
    LENSES.map((lens) => ({ lens, entries: dossier.register.filter((e) => e.lens === lens) })).filter(
      (g) => g.entries.length > 0,
    ),
  );

  const doorHref = (door: string) => `/record/${door}`;
  // The parameter type is the schema-derived tuple (svelte-check instantiates zod's
  // conditional tuple type with optional slots; the schema guarantees both elements).
  const years = (reign: YearDossier["state"]["rulers"][number]["reign"]) =>
    `r. ${reign[0] as number}–${reign[1] as number}`;
</script>

<article class="dossier">
  <header>
    <p class="kicker">The year</p>
    <h1>{dossier.year}</h1>
    <p class="lede">{dossier.lede.text}</p>
    <p class="subjects">
      {#each dossier.lede.subjects as s, i}
        {#if i > 0}<span class="sep"> · </span>{/if}<a class="door" href={doorHref(s.door)}>{s.name}</a>
      {/each}
    </p>
  </header>

  {#if dossier.throughlines.length > 0}
    <section aria-label="Throughlines">
      {#each dossier.throughlines as t}
        <div class="throughline">
          <h2>{t.title}</h2>
          <p>{t.text}</p>
          <p class="cites">
            {#each t.cites as c, i}
              {#if i > 0}<span class="sep"> · </span>{/if}<a class="door small" href={doorHref(c.door)}>{c.name}</a>
            {/each}
          </p>
        </div>
      {/each}
    </section>
  {/if}

  {#if dossier.state}
    <section aria-label="The world at this year">
      <h2>The world at {dossier.year}</h2>
      {#if dossier.state.rulers.length > 0}
        <h3>Rulers</h3>
        <ul class="rulers">
          {#each dossier.state.rulers as r}
            <li>
              <a class="door" href={doorHref(r.door)}>{r.name}</a>
              <span class="quiet"
                >{r.title},{#if !r.title.includes(r.realm)} {r.realm},{/if}
                {years(r.reign)}</span
              >
            </li>
          {/each}
        </ul>
      {/if}
      {#if dossier.state.wars.length > 0}
        <h3>Wars in progress</h3>
        <ul class="wars">
          {#each dossier.state.wars as w}
            <li>
              <a class="door" href={doorHref(w.door)}>{w.name}</a> —
              <span class="quiet">{w.parties}. {w.status}.</span>
            </li>
          {/each}
        </ul>
      {/if}
      {#if dossier.state.plagues && dossier.state.plagues.length > 0}
        <h3>Plagues active</h3>
        <ul class="wars">
          {#each dossier.state.plagues as p}
            <li><a class="door" href={doorHref(p.door)}>{p.name}</a> — <span class="quiet">{p.note}.</span></li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}

  {#if registerByLens.length > 0}
    <section aria-label="The register">
      <h2>The register</h2>
      {#each registerByLens as group}
        <h3>{LENS_TITLES[group.lens]}</h3>
        <ul class="register">
          {#each group.entries as e}
            <li class:starred={e.starred}>
              <p class="entry">
                {#if e.starred}<span class="star" title="prominent">★</span>{/if}
                <a class="door" href={doorHref(e.door)}>{e.title}</a>
                <span class="line">{e.text}</span>
              </p>
              <p class="meta">
                {#if e.where}<span class="quiet">{e.where}</span>{/if}
                {#if e.where}<span class="why"> · why here: {e.whyHere}</span>{:else}<span class="why"
                    >why here: {e.whyHere}</span
                  >{/if}
              </p>
            </li>
          {/each}
        </ul>
      {/each}
    </section>
  {/if}

  {#if dossier.threads}
    <section aria-label="Threads out">
      <h2>Threads out</h2>
      {#if dossier.threads.born && dossier.threads.born.length > 0}
        <h3>Born this year</h3>
        <ul class="threads">
          {#each dossier.threads.born as p}
            <li>
              <a class="door" href={doorHref(p.door)}>{p.name}</a>
              <span class="quiet">{p.when}{p.where ? `, ${p.where}` : ""}{p.note ? ` — ${p.note}` : ""}.</span>
            </li>
          {/each}
        </ul>
      {/if}
      {#if dossier.threads.died && dossier.threads.died.length > 0}
        <h3>Died this year</h3>
        <ul class="threads">
          {#each dossier.threads.died as p}
            <li>
              <a class="door" href={doorHref(p.door)}>{p.name}</a>
              <span class="quiet">{p.when}{p.where ? `, ${p.where}` : ""}{p.note ? ` — ${p.note}` : ""}.</span>
            </li>
          {/each}
        </ul>
      {/if}
      {#if dossier.threads.places.length > 0}
        <h3>On the map</h3>
        <ul class="places">
          {#each dossier.threads.places as p}
            <li><a class="door" href={doorHref(p.door)}>{p.name}</a><span class="quiet"> — {p.note}</span></li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}
</article>

<style>
  .dossier {
    max-width: 44rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 5rem;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
    color: #1a1712;
  }
  .kicker {
    text-transform: uppercase;
    letter-spacing: 0.18em;
    font-size: 0.72rem;
    color: #8a7f6d;
    margin-bottom: 0.25rem;
  }
  h1 {
    font-size: 3.2rem;
    font-weight: normal;
    margin: 0 0 1.25rem;
  }
  h2 {
    font-weight: normal;
    font-size: 1.5rem;
    margin: 2.75rem 0 0.75rem;
    border-bottom: 1px solid #e3ddd0;
    padding-bottom: 0.35rem;
  }
  h3 {
    font-weight: normal;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: #8a7f6d;
    margin: 1.5rem 0 0.5rem;
  }
  .lede {
    font-size: 1.15rem;
    margin: 0 0 0.75rem;
  }
  .subjects {
    margin: 0;
  }
  section {
    margin-top: 0.5rem;
  }
  .throughline {
    margin-bottom: 1.5rem;
  }
  .throughline h2 {
    border-bottom: none;
    margin: 1.5rem 0 0.4rem;
    font-style: italic;
  }
  .throughline p {
    margin: 0;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0 0 0.5rem;
  }
  .register li {
    margin-bottom: 1rem;
  }
  .register .entry {
    margin: 0;
  }
  .register .meta {
    margin: 0.15rem 0 0;
    font-size: 0.85rem;
  }
  .star {
    color: #a3862d;
    margin-right: 0.3rem;
  }
  .why {
    font-style: italic;
    color: #8a7f6d;
  }
  .rulers li,
  .wars li,
  .threads li,
  .places li {
    margin-bottom: 0.4rem;
  }
  .places {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.25rem;
  }
  .quiet {
    color: #6d655a;
    font-size: 0.95rem;
  }
  .sep {
    color: #b3a992;
  }
  .door {
    color: #274c43;
    text-decoration: underline;
    text-decoration-color: #9db8b0;
    text-underline-offset: 3px;
  }
  .door:hover {
    text-decoration-color: #274c43;
  }
  .door.small {
    font-size: 0.9em;
  }
</style>
