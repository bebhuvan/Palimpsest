<script lang="ts">
  import { onMount } from "svelte";
  import type { Walk, WalkIndex } from "@palimpsest/contracts";
  import { loadWalkIndex } from "$lib/release";

  // The serendipity landing (P4 ㉗ §5.4): the curated walks, rendered from the
  // published release chain (checksum-verified, fail-closed). Every step opens
  // a page this build ships — that closure is enforced at publish time.
  let index = $state<WalkIndex | null>(null);
  let error = $state<string | null>(null);

  onMount(async () => {
    try {
      index = await loadWalkIndex();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
  });

  // The front door rotates by the visitor's day: ten trails, one of them
  // today's, deterministic and hosted static (no server, no randomness).
  const DAY_MS = 86_400_000;

  const ordered = $derived.by((): Walk[] => {
    if (!index) return [];
    const start = Math.floor(Date.now() / DAY_MS) % index.walks.length;
    return [...index.walks.slice(start), ...index.walks.slice(0, start)];
  });

  const featuredId = $derived(ordered[0]?.id ?? null);

  const doorLabel = (href: string): string =>
    href.startsWith("/record/") ? "record" : href.startsWith("/place/") ? "place" : "year";
</script>

<svelte:head>
  <title>Follow a trail — Palimpsest</title>
  <meta
    name="description"
    content="Curated walks through the collection: every step a door, every door a page that exists. A place to stand when you have no place in mind."
  />
</svelte:head>

<main>
  <header>
    <p class="kicker">Explore</p>
    <h1>Follow a trail</h1>
    <p class="promise">
      {index ? `${index.walks.length} hand-pinned walks` : "Hand-pinned walks"} through the
      collection — a city's last morning, a year of new books, a capital and its ghosts. Open a
      step, read its page, come back for the next; every door opens onto a page this build
      actually ships.
    </p>
  </header>

  {#if error}
    <p class="honest">
      The trails failed their integrity check and refused to render — that is the contract,
      not a bug.
    </p>
    <p class="fail-detail">{error}</p>
  {:else if index}
    {#each ordered as walk (walk.id)}
      <section class="walk" class:today={walk.id === featuredId}>
        {#if walk.id === featuredId}
          <p class="kicker today-kicker">Today's trail</p>
        {/if}
        <h2>{walk.title}</h2>
        <p class="standfirst">{walk.standfirst}</p>
        <ol class="steps">
          {#each walk.steps as step (step.href)}
            <li>
              <a class="step-door" href={step.href}>{step.name}</a>
              <span class="step-kind">{doorLabel(step.href)}</span>
              <p class="step-line">{step.line}</p>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
    <p class="rotates">
      Today's trail rotates daily through the {index.walks.length}. More walks join as
      the collection grows.
    </p>
  {:else}
    <p class="honest">
      The trails render only from checksum-verified published bytes, and verifying
      them requires JavaScript.
    </p>
  {/if}
</main>

<style>
  main {
    max-width: 44rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 5rem;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
    color: #1a1712;
  }
  header {
    margin-bottom: 2.5rem;
  }
  .kicker {
    text-transform: uppercase;
    letter-spacing: 0.18em;
    font-size: 0.72rem;
    color: #8a7f6d;
    margin: 0 0 0.25rem;
  }
  h1 {
    font-size: 2.6rem;
    font-weight: normal;
    margin: 0 0 0.75rem;
  }
  .promise {
    font-size: 1.08rem;
    color: #3d372e;
    margin: 0;
  }
  .walk {
    border-top: 1px solid #e3ddd0;
    padding-top: 2rem;
    margin-top: 2.5rem;
  }
  .walk.today {
    background: #f4f0e8;
    border: 1px solid #e3ddd0;
    padding: 1.5rem 1.5rem 0.5rem;
    margin-top: 0;
  }
  .today-kicker {
    color: #274c43;
  }
  h2 {
    font-weight: normal;
    font-size: 1.6rem;
    margin: 0 0 0.4rem;
  }
  .standfirst {
    color: #6b6255;
    margin: 0 0 1.25rem;
    max-width: 60ch;
  }
  .steps {
    padding-left: 1.4rem;
    margin: 0;
  }
  .steps li {
    margin: 0 0 1.1rem;
  }
  .steps li::marker {
    color: #8a7f6d;
    font-size: 0.85rem;
  }
  .step-door {
    color: #274c43;
    text-decoration-color: #9db8b0;
    font-size: 1.05rem;
  }
  .step-kind {
    margin-left: 0.5rem;
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: #8a7f6d;
  }
  .step-line {
    margin: 0.15rem 0 0;
    color: #4a443a;
  }
  .honest {
    max-width: 60ch;
    color: #6b6255;
  }
  .fail-detail {
    max-width: 60ch;
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
    color: #6b6255;
  }
  .rotates {
    margin-top: 3rem;
    border-top: 1px solid #e3ddd0;
    padding-top: 0.75rem;
    font-size: 0.85rem;
    color: #8a7f6d;
  }
</style>
