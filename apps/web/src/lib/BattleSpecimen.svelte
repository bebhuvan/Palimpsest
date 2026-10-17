<script lang="ts">
  import type { Block } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import Glyph from "./Glyph.svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";
  import { datedLine, type RegisterEntry } from "./records";
  import {
    type BarGroup,
    type BarRows,
    barRows,
    evidenceLabel,
    formatQuantity,
    matchRows,
  } from "./specimen";

  type BattleBlock = Extract<Block, { kind: "battle" }>;
  type BattleSide = BattleBlock["sides"][number];

  let { entry }: { entry: RegisterEntry } = $props();

  function names(parties: readonly { readonly name: string }[]): string {
    return parties.map((party) => party.name).join(", ");
  }

  // The specimen is summoned only for a battle entry, so a mismatched block fails the build loudly
  // rather than render half a face-off.
  const block = $derived.by((): BattleBlock => {
    const candidate = entry.block;
    if (candidate?.kind !== "battle") {
      throw new Error(`BattleSpecimen needs a battle block, got ${candidate?.kind ?? "none"}`);
    }
    return candidate;
  });
  const sides = $derived.by((): [BattleSide, BattleSide] => {
    const first = block.sides[0];
    const second = block.sides[1];
    if (first === undefined || second === undefined) throw new Error("a battle needs two sides");
    return [first, second];
  });

  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
  const href = $derived(recordHref(entry.record, onPage));

  // Nothing counted on either side turns the block into a single typographic line, as the source's
  // own silence about numbers is worth showing.
  const counted = $derived(
    sides.some(
      (side) =>
        side.strength.length > 0 ||
        side.losses.length > 0 ||
        side.strengthText !== undefined ||
        side.lossesText !== undefined,
    ),
  );
  const groups = $derived.by((): BarGroup[] => {
    const [first, second] = sides;
    const result: BarGroup[] = [];
    if (first.strength.length > 0 && second.strength.length > 0) {
      result.push({ name: "Strength", rows: matchRows(first.strength, second.strength) });
    }
    if (first.losses.length > 0 && second.losses.length > 0) {
      result.push({ name: "Losses", rows: matchRows(first.losses, second.losses) });
    }
    return result;
  });
  const bars = $derived(
    groups.length > 0
      ? {
          wide: barRows(groups, block.winner, 932, 78, 118),
          narrow: barRows(groups, block.winner, 358, 52, 92),
        }
      : undefined,
  );
  const evidence = $derived.by(() => {
    const labels = new Set<string>();
    for (const side of sides) {
      for (const quantity of [...side.strength, ...side.losses]) labels.add(quantity.evidence);
    }
    if (block.result !== undefined) labels.add(block.result.evidence);
    return [...labels].sort();
  });
  const source = $derived(
    `As the source gives it: ${evidence.map(evidenceLabel).join("; ")}.${
      groups.length > 0 ? " Bars share one scale per kind of count (people, vessels)." : ""
    }`,
  );
</script>

{#snippet column(side: BattleSide, index: number)}
  {@const other = index === 0 ? sides[1] : sides[0]}
  <div class="side-col">
    <p class="parties"
      >{names(side.parties)}{#if block.winner === index}<span class="won">Prevailed</span>{/if}</p
    >
    {#if side.commanders.length > 0}
      <p class="cmd"><b>Led by</b> {names(side.commanders)}</p>
    {/if}
    {#if side.strength.length > 0 && other.strength.length === 0}
      <p class="verbatim"
        ><b>Strength</b>{side.strength
          .map((quantity) => `${formatQuantity(quantity)} ${quantity.unit}`)
          .join(" · ")}</p
      >
    {/if}
    {#if side.strengthText}
      <p class="verbatim"><b>Strength, as the source words it</b>“{side.strengthText.text}”</p>
    {/if}
    {#if side.losses.length > 0 && other.losses.length === 0}
      <p class="verbatim"
        ><b>Losses</b>{side.losses
          .map((quantity) => `${formatQuantity(quantity)} ${quantity.unit}`)
          .join(" · ")}</p
      >
    {/if}
    {#if side.lossesText}
      <p class="verbatim"><b>Losses, as the source words it</b>“{side.lossesText.text}”</p>
    {/if}
  </div>
{/snippet}

{#snippet chart(data: BarRows, cls: string)}
  <svg
    class={cls}
    viewBox={`0 0 ${data.width} ${data.height}`}
    role="img"
    aria-label="Strengths and losses as the source counts them, side by side"
  >
    {#each data.spines as spine}
      <line class="spine" x1={spine.x} x2={spine.x} y1={spine.y1} y2={spine.y2} />
    {/each}
    {#each data.drawables as drawable}
      {#if drawable.kind === "rect"}
        <rect
          class={drawable.cls}
          x={drawable.x}
          y={drawable.y}
          width={drawable.width}
          height={drawable.height}
        />
      {:else}
        <text class={drawable.cls} x={drawable.x} y={drawable.y} text-anchor={drawable.anchor}
          >{drawable.text}</text
        >
      {/if}
    {/each}
  </svg>
{/snippet}

<figure class="specimen wide" class:compact={!counted}>
  <div class="spec-head">
    <span class="label"><Glyph mark="event" /> Battle</span>
    <h3>{#if href}<a class="door" {href}>{entry.heading}</a>{:else}{entry.heading}{/if}</h3>
    <span class="meta">{datedLine(entry)}</span>
    {#if block.result}<span class="result">{block.result.text}</span>{/if}
  </div>
  <div class="faceoff">
    {@render column(sides[0], 0)}
    {#if !counted}<span class="vs">against</span>{/if}
    {@render column(sides[1], 1)}
    {#if bars}
      <div class="bars">
        {@render chart(bars.wide, "wide-only")}
        {@render chart(bars.narrow, "narrow-only")}
      </div>
    {/if}
  </div>
  {#if counted}
    <div class="spec-source">{source}</div>
  {:else}
    <div class="spec-source"
      >Parties and commanders as the source lists them; it gives no strengths or losses.</div
    >
  {/if}
</figure>
