<script lang="ts">
  import type { Block } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import Glyph from "./Glyph.svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";
  import { datedLine, type RegisterEntry } from "./records";

  type WorkBlock = Extract<Block, { kind: "work" }>;

  let { entry }: { entry: RegisterEntry } = $props();

  // The specimen is summoned only for a work entry, so a mismatched block fails the build loudly.
  const block = $derived.by((): WorkBlock => {
    const candidate = entry.block;
    if (candidate?.kind !== "work") {
      throw new Error(`WorkSpecimen needs a work block, got ${candidate?.kind ?? "none"}`);
    }
    return candidate;
  });

  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
  const href = $derived(recordHref(entry.record, onPage));

  // Only the rows the record actually carries; a missing language is not a blank line.
  const rows = $derived.by((): [string, string][] => {
    const result: [string, string][] = [];
    if (block.language !== undefined) result.push(["Language", block.language]);
    if (block.form !== undefined) result.push(["Form", block.form]);
    if (entry.date !== undefined) result.push(["Date", datedLine(entry)]);
    if (entry.image !== undefined) {
      result.push(["Picture", `${entry.image.author}, ${entry.image.licenceName}`]);
    }
    return result;
  });
</script>

<figure class="specimen wide">
  <div class="spec-head"><span class="label"><Glyph mark="work" /> Work</span></div>
  <div class="work">
    {#if entry.image}
      <img src={entry.image.thumbUrl} alt={entry.image.alt} loading="lazy" width="168" />
    {/if}
    <div class="tp">
      {#if block.author}<div class="by">{block.author.name}</div>{/if}
      <h3>{#if href}<a class="door" {href}>{block.title}</a>{:else}{block.title}{/if}</h3>
      <dl>
        {#each rows as [term, value]}
          <dt>{term}</dt>
          <dd>{value}</dd>
        {/each}
      </dl>
    </div>
  </div>
</figure>
