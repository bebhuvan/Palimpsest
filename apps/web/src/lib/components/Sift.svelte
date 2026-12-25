<script lang="ts">
import type { Snippet } from "svelte";
import { PLACES, type Place } from "#lib/sift.ts";
import Choices from "./Choices.svelte";

/** Narrows a long list as it is read: by words, by part of the world, and by whatever else a page adds. */
interface Props {
  /** "a person": finishes "Find". */
  what: string;
  words: string;
  place: Place;
  /** How many are left, said aloud to those who cannot see the list shorten. */
  found: string;
  /** What to say when nothing is left. */
  empty?: string | false;
  field?: Snippet;
  more?: Snippet;
}

let { what, words = $bindable(), place = $bindable(), found, empty = false, field, more }: Props = $props();
</script>

<form role="search" onsubmit={(e) => e.preventDefault()}>
  <div class="fields" class:two={field}>
    <label>
      <span class="visually-hidden">Find {what}</span>
      <input type="search" bind:value={words} placeholder={`Find ${what}`} autocomplete="off" />
    </label>
    {@render field?.()}
  </div>
  {#if more}<div class="more">{@render more()}</div>{/if}
  <div class="places"><Choices label="Part of the world" options={PLACES} bind:value={place} /></div>
  <p class="visually-hidden" aria-live="polite">{found}</p>
</form>
{#if empty}<p class="none">{empty}</p>{/if}

<style>
  form {
    position: sticky;
    top: 0;
    z-index: 4;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    align-items: baseline;
    margin-top: clamp(48px, 5vw, 88px);
    padding: 18px var(--page-x) 14px;
    background: var(--paper);
  }
  .fields {
    grid-column: 1 / 4;
    display: flex;
    gap: var(--gap);
  }
  .fields > :global(label) {
    flex: 1;
    min-width: 0;
  }
  .fields.two {
    grid-column: 1 / 7;
  }
  .more {
    grid-column: 4 / 13;
  }
  .places {
    grid-column: 1 / 13;
    margin-top: 10px;
  }
  form :global(input) {
    width: 100%;
    min-height: var(--touch);
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--ink);
    border-radius: 0;
    background: none;
    font-family: var(--serif);
    font-size: var(--fs-lead);
    letter-spacing: -0.01em;
    color: var(--ink);
    appearance: none;
  }
  form :global(input::placeholder) {
    color: var(--muted);
    opacity: 1;
  }
  .none {
    margin: 64px var(--page-x);
    font-family: var(--serif);
    font-size: var(--fs-lead);
  }
  @media (max-width: 860px) {
    form {
      display: block;
      margin-top: 40px;
      padding-bottom: 4px;
    }
  }
</style>
