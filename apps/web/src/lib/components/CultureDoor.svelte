<script lang="ts">
import type { Year } from "@palimpsest/schema";
import { yearLabel } from "#lib/time-bar.ts";
import Icon from "./Icon.svelte";

/**
 * The doorway to the year's cultural almanac: an engraved icon, "Culture in 1543" in the serif,
 * one plain line under it, an arrow that steps right on hover. `column` sits under the lenses in
 * the year column; `list` lines up with the stories list's rail.
 */
interface Props {
  year: Year;
  line: string;
  variant: "column" | "list";
}

const { year, line, variant }: Props = $props();
</script>

<a class={`culture-door ${variant}`} href={`/culture?year=${year}`}>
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
  .column {
    grid-template-columns: 20px minmax(0, 1fr) auto;
    margin-top: var(--s-6);
    padding: 12px 0;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }
  .list {
    grid-template-columns: 84px 18px minmax(0, 1fr) auto;
    padding: 14px 0;
    border-top: 1px solid var(--line);
  }
  .list > :global(svg) {
    grid-column: 2;
    justify-self: center;
  }
  .door-words {
    display: flex;
    flex-direction: column;
  }
  .door-name {
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink);
    transition: color var(--t-quick) ease;
  }
  .list .door-name {
    font: var(--type-item);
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
    color: var(--rubric-ink);
  }
  .culture-door:hover .door-go {
    color: var(--ink);
    transform: translateX(3px);
  }
</style>
