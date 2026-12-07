<script lang="ts">
import type { ArchivalTable } from "@palimpsest/schema";
import type { Snippet } from "svelte";

interface Props {
  table: ArchivalTable;
  sourceTitle?: string | undefined;
  compact?: boolean | undefined;
  maxRows?: number | undefined;
  fullHref?: string | undefined;
  cites?: Snippet<[readonly string[]]> | undefined;
}

const {
  table,
  sourceTitle,
  compact = false,
  maxRows,
  fullHref,
  cites,
}: Props = $props();

const metaText = $derived(
  [
    table.subtitle && sourceTitle?.includes(table.subtitle) ? null : table.subtitle,
    sourceTitle,
    table.printedFolio,
  ]
    .filter(Boolean)
    .join(" · "),
);
const visibleRows = $derived(maxRows ? table.rows.slice(0, maxRows) : table.rows);
const remainingCount = $derived(Math.max(0, table.rows.length - visibleRows.length));
</script>

<div class="archival-table" class:compact>
  {#if metaText || cites}
    <p class="table-meta">
      {metaText}{#if cites}{@render cites([table.citationId])}{/if}
    </p>
  {/if}
  <div class="table-scroll">
    <table>
      <thead>
        <tr>{#each table.columns as col, i (i)}<th scope="col">{col}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each visibleRows as row, r (r)}
          <tr>{#each row as cell, c (c)}<td>{cell}</td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if remainingCount > 0 && fullHref}
    <p class="table-more">
      <span>Showing {visibleRows.length} of {table.rows.length} rows.</span>
      <a href={fullHref} class="text-link">Full table →</a>
    </p>
  {/if}
  {#if table.arithmeticVerified === false}
    <p class="quiet">The totals in this table have not been checked against its own figures.</p>
  {/if}
</div>

<style>
  .table-meta {
    margin: 0 0 22px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--ink-2);
  }
  .compact .table-meta {
    margin: 0 0 12px;
    font-size: var(--fs-data);
  }
  .table-scroll {
    overflow-x: auto;
    border-top: 2px solid var(--ink);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.5;
    font-variant-numeric: oldstyle-nums proportional-nums;
  }
  .compact table {
    font-size: var(--fs-small);
    line-height: 1.4;
  }
  th {
    font: var(--type-label);
    padding: 12px 18px 10px 0;
    text-align: left;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--ink);
    border-bottom: 1px solid var(--ink);
  }
  .compact th {
    padding: 8px 12px 7px 0;
    font-size: var(--fs-data);
    letter-spacing: 0.085em;
  }
  td {
    padding: 13px 18px 13px 0;
    border-top: 1px solid var(--line);
    vertical-align: top;
    color: var(--ink-2);
  }
  .compact td {
    padding: 8px 12px 8px 0;
  }
  td:first-child {
    font-style: italic;
    color: var(--ink);
  }
  tbody tr:hover td {
    color: var(--ink);
  }
  .table-more {
    margin: 10px 0 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .quiet {
    margin: 10px 0 0;
    font-size: var(--fs-data);
    color: var(--muted);
  }
</style>
