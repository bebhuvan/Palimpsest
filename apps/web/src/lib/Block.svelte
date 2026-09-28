<script lang="ts">
  import type { Block } from "@palimpsest/contracts";
  import { formatHistoricalDate } from "@palimpsest/contracts";

  // Every field here comes from data (infobox fields, Wikidata); the block's shape is its kind.
  let { block, heading }: { block: Block; heading: string } = $props();
  const fmt = (value: number) => value.toLocaleString("en");
  const hedge = { about: "about ", "at-least": "at least ", over: "over ", "at-most": "at most " };
</script>

<figure class={`block ${block.kind}`}>
  <figcaption>{heading}</figcaption>
  {#if block.kind === "battle"}
    <div class="sides">
      {#each block.sides as side, index}
        <div class="side" class:won={block.winner === index}>
          <p class="parties">{side.parties.map((party) => party.name).join(" and ")}</p>
          {#if side.commanders.length > 0}
            <p class="cmd">Led by {side.commanders.map((c) => c.name).join(", ")}</p>
          {/if}
          <ul class="figs">
            {#each side.strength as q}
              <li><span class="n">{q.bound ? hedge[q.bound] : ""}{fmt(q.value)}</span> {q.unit}</li>
            {/each}
          </ul>
          {#if side.strengthText}<p class="words">{side.strengthText.text}</p>{/if}
          {#if side.losses.length > 0 || side.lossesText}
            <p class="loss">
              Losses: {[
                ...side.losses.map((q) => `${q.bound ? hedge[q.bound] : ""}${fmt(q.value)} ${q.unit}`),
                ...(side.lossesText ? [side.lossesText.text] : []),
              ].join("; ")}
            </p>
          {/if}
        </div>
      {/each}
    </div>
    {#if block.result}<p class="result">{block.result.text}</p>{/if}
  {:else if block.kind === "work"}
    <p class="wtitle">{block.title}</p>
    {#if block.author}<p class="wauthor">{block.author.name}</p>{/if}
    {#if block.form || block.language}
      <p class="wmeta">{[block.form, block.language].filter(Boolean).join(", ")}</p>
    {/if}
    {#if block.incipit}<blockquote lang={block.incipit.lang}>{block.incipit.text}</blockquote>{/if}
  {:else if block.kind === "treaty"}
    <p class="parties">{block.parties.map((party) => party.name).join(" · ")}</p>
    {#if block.place}<p class="wmeta">Signed at {block.place.name}</p>{/if}
  {:else if block.kind === "disaster"}
    <p class="parties">{block.hazard}{block.place ? `, ${block.place.name}` : ""}</p>
    {#if block.deaths}<p class="figs"><span class="n">{fmt(block.deaths.value)}</span> {block.deaths.unit}</p>{/if}
    {#if block.deathsText}<p class="words">{block.deathsText.text}</p>{/if}
  {:else if block.kind === "discovery"}
    <p class="parties">{block.subject}</p>
    {#if block.by.length > 0}<p class="cmd">By {block.by.map((p) => p.name).join(", ")}</p>{/if}
  {:else if block.kind === "reign"}
    <p class="parties">{block.ruler.name}, {block.title ?? "ruler"} of {block.polity.name}</p>
    <p class="wmeta">
      {block.reign.start ? formatHistoricalDate(block.reign.start) : "?"}–{block.reign.end ? formatHistoricalDate(block.reign.end) : ""}
    </p>
  {/if}
</figure>
