<script lang="ts">
/**
 * One life from each other region, on the scale of the years this page is about. Sharing years is
 * not contact, and the note over the chart says so.
 */
import { formatYear, REGION_LABELS, type Year, yearsBetween } from "@palimpsest/schema";
import type { RecordYears } from "#lib/world-view.ts";

const { name, years }: { name: string; years: RecordYears } = $props();

const life = $derived(years.life);
const people = $derived([...years.contemporaries].sort((a, b) => a.from - b.from));
const from = $derived(life?.from ?? (Math.min(...people.map((p) => p.from), years.year) as Year));
const to = $derived(life?.to ?? (Math.max(...people.map((p) => p.to), years.year) as Year));
const at = (y: Year) => (yearsBetween(from, Math.min(Math.max(y, from), to) as Year) / Math.max(1, yearsBetween(from, to))) * 100;
</script>

<ol style:--now={`${at(years.year)}%`} class:moment={!life}>
  <li class="scale">
    {#if life}<i style:width="100%"></i>{/if}
    <span>{formatYear(from)}</span>{#if life}<span>{name}</span>{:else}<b>{formatYear(years.year)}</b>{/if}<span>{formatYear(to)}</span>
  </li>
  {#each people as p (p.href)}
    <li>
      <a href={p.href}>
        <i style:left={`${at(p.from)}%`} style:width={`${Math.max(0.8, at(p.to) - at(p.from))}%`}></i>
        <span class="name" style:margin-left={`${Math.min(at(p.from), 58)}%`}>
          <b>{p.name}</b>
          <small>{REGION_LABELS[p.region]}{#if p.shared !== null}, {life ? `${p.shared} years shared` : `aged ${p.circa ? "about " : ""}${p.shared}`}{/if}</small>
        </span>
      </a>
    </li>
  {/each}
</ol>

<style>
  ol {
    position: relative;
    display: grid;
    gap: 20px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .moment::before {
    content: "";
    position: absolute;
    top: 26px;
    bottom: 0;
    left: var(--now);
    width: 1.5px;
    background: var(--rubric);
  }
  li,
  a {
    position: relative;
    display: block;
    color: inherit;
    text-decoration: none;
  }
  i {
    position: absolute;
    top: 0;
    height: 3px;
    background: var(--deep);
  }
  .scale {
    display: flex;
    justify-content: space-between;
    padding-top: 12px;
    margin-bottom: 8px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.4;
  }
  .scale i {
    background: var(--rubric);
  }
  .moment .scale {
    padding-top: 0;
    color: var(--muted);
  }
  .scale b {
    position: absolute;
    left: clamp(4.5em, var(--now), calc(100% - 4.5em));
    transform: translateX(-50%);
    font-weight: 600;
    color: var(--rubric);
  }
  .name {
    display: block;
    padding-top: 10px;
  }
  .name b {
    font-family: var(--serif);
    font-size: var(--fs-item);
    font-weight: 420;
    line-height: 1.25;
    letter-spacing: -0.008em;
  }
  small {
    margin-left: 0.6em;
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  @media (max-width: 860px) {
    small {
      display: block;
      margin: 2px 0 0;
    }
  }
</style>
