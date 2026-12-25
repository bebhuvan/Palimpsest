<script lang="ts">
import type { Year } from "@palimpsest/schema";
import { yearLabel } from "#lib/time-bar.ts";
import Icon from "./Icon.svelte";

/**
 * The doorway to the year's cultural almanac: an engraved icon, "Culture in 1543" in the serif,
 * one plain line under it, an arrow that steps right on hover. It closes the stories list and
 * shares its two columns, so the icon stands where the years do.
 */
interface Props {
  year: Year;
  line: string;
}

const { year, line }: Props = $props();
</script>

<a class="culture-door" href={`/culture?year=${year}`}>
  <Icon name="beliefs" size={20} />
  <span class="door-words">
    <span class="door-name">Culture in {yearLabel(year)}</span>
    <span class="door-line">{line}</span>
  </span>
  <span class="door-go" aria-hidden="true">→</span>
</a>

<style>
  .culture-door {
    display: grid;
    align-items: center;
    column-gap: 12px;
    color: var(--ink-2);
    text-decoration: none;
  }
  .culture-door {
    grid-template-columns: 76px minmax(0, 1fr) auto;
    column-gap: var(--s-4);
    padding: var(--s-4) 0;
    border-top: 1px solid var(--line);
  }
  .door-words {
    display: flex;
    flex-direction: column;
  }
  .door-name {
    font: var(--type-item);
    color: var(--ink);
    transition: color var(--t-quick) ease;
  }
  .door-line {
    margin-top: 2px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .door-go {
    color: var(--ghost);
    transition:
      color var(--t-quick) ease,
      transform var(--t-quick) ease;
  }
  .culture-door:hover .door-name {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .culture-door:hover .door-go {
    color: var(--ink);
    transform: translateX(3px);
  }
</style>
