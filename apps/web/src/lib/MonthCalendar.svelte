<script lang="ts">
  import { getContext } from "svelte";
  import Glyph from "./Glyph.svelte";
  import { axisX, dayMark, monthBar, softHyphens, whenLabel, type CalendarItem } from "./calendar";
  import { recordHref, RECORDS_ON_PAGE } from "./prose";
  import { markOf, type RegisterEntry } from "./records";

  // The year's dated records under one fine axis: marks on the days the sources give, a bar
  // across a month when that is all it gives, and the twelve columns listing their records so
  // labels never collide. A faithful port of the mockup's month_strip + month_list.
  let {
    items,
    yearOnly,
    year,
  }: { items: readonly CalendarItem[]; yearOnly: readonly RegisterEntry[]; year: number } =
    $props();

  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();

  const MONTHS3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const byMonth = $derived(
    MONTHS3.map((label, index) => ({
      label,
      entries: items
        .filter((item) => item.month === index + 1)
        .sort((a, b) => (a.day ?? 0) - (b.day ?? 0)),
    })),
  );

  const marks = $derived(
    items.map((item) =>
      item.day === undefined
        ? { shape: "bar" as const, ...monthBar(item.month, item.mark) }
        : { shape: "use" as const, ...dayMark(item.month, item.day, item.mark) },
    ),
  );

  const title = $derived(`The dated records of ${year}, month by month`);
</script>

<figure class="atlas" style="margin-top:40px">
  <div class="wide-only">
    <div class="cal" role="figure" aria-label={title}>
      <svg viewBox="0 0 1124 24" aria-hidden="true">
        <line class="cal-axis" x1="0" x2="1124" y1="14.5" y2="14.5" />
        {#each MONTHS3 as _, index}
          {@const x = axisX(index + 1, 1).toFixed(1)}
          <line class="cal-tick" x1={x} x2={x} y1="8" y2="21" />
        {/each}
        {#each marks as mark}
          {#if mark.shape === "use"}
            <use
              href={`#g-${mark.mark}`}
              class={`m m-${mark.mark}`}
              x={mark.x}
              y={mark.y}
              width={mark.size}
              height={mark.size}
            />
          {:else}
            <rect class={`m-${mark.mark}`} x={mark.x} y="13" width={mark.width} height="3" />
          {/if}
        {/each}
      </svg>
      <div class="cal-cols">
        {#each byMonth as col}
          <div class="cal-m" class:empty={col.entries.length === 0}>
            <h4>{col.label}</h4>
            <ol>
              {#each col.entries as item}
                <li><time>{whenLabel(item)}</time>{softHyphens(item.text)}</li>
              {/each}
            </ol>
          </div>
        {/each}
      </div>
    </div>
  </div>
  <div class="month-list">
    {#each byMonth as col}
      {#if col.entries.length > 0}
        <div class="ml-m">
          <b>{col.label}</b>
          <ul>
            {#each col.entries as item}
              <li>
                <Glyph mark={item.mark} /> <span>{item.text}</span>
                <small>{item.dated}</small>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    {/each}
  </div>
  <figcaption>
    <span class="label" style="color:var(--ink-2)">Month by month</span>
    <span
      >Placed on the day the source gives, or across the month when that is all it gives. Dates
      as the sources give them, mostly Julian.</span
    >
  </figcaption>
  <p class="fig-note" style="margin-top:10px">
    <span style="color:var(--ink-2)">Dated only to the year:</span>
    {#each yearOnly as entry}
      {@const href = recordHref(entry.record, onPage)}
      <span>
        <Glyph mark={markOf(entry.kind)} />
        {#if href}
          <a class="door" {href}>{entry.heading}</a>
        {:else}
          {entry.heading}
        {/if}
      </span>
    {/each}
  </p>
</figure>
