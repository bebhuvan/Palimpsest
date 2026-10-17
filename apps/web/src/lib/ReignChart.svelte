<script lang="ts">
  import type { Dossier, DossierUnit } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { DOORS, type Doors, NO_DOORS } from "./prose";
  import { reignSection } from "./reign-chart";

  let { rulers, unit }: { rulers: Dossier["rulers"]; unit: DossierUnit } = $props();

  const section = $derived(reignSection(rulers, unit));
  const doors: Doors = getContext(DOORS) ?? NO_DOORS;
  const spanWord = $derived(unit.kind === "year" ? "reign spanning" : "reign within");
</script>

{#if section}
  <section class="section" id="ground">
    <div class="grid section-head">
      <div class="rail">Who held the ground</div>
      <h2 class="main">{section.polities} polities, {section.ruled} with a named ruler</h2>
      <div class="side"></div>
    </div>
    <div class="grid">
      <div class="reign-key full" style="margin-top:14px">
        <span><svg width="26" height="10" aria-hidden="true"><rect y="1" width="26" height="8" style="fill:var(--ink-2)" /></svg>{spanWord} {section.keyLabel}</span>
        <span>
          <svg width="14" height="14" aria-hidden="true">
            {#if unit.kind === "year"}
              <line x1="7" x2="7" y1="0" y2="14" style="stroke:var(--now);stroke-width:1.5" />
            {:else}
              <rect class="now-band" x="2" width="10" height="14" />
            {/if}
          </svg>{section.keyLabel}
        </span>
        <span><svg width="10" height="14" aria-hidden="true"><rect x="3.5" width="3" height="14" style="fill:var(--ink)" /></svg>changed hands</span>
        <span><svg width="26" height="10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" style="stroke:var(--rule-2);stroke-width:6;stroke-dasharray:2 3" /></svg>end not in the evidence</span>
        <span>Regions in the fairness grid's order.</span>
      </div>
    </div>
    <div class="reigns">
      {#each section.groups as group}
        <div class="region">
          <h3>
            {#if group.region === "elsewhere"}<i style="background:var(--rule-2)"></i>{:else}<i style={`background:var(--region-${group.region})`}></i>{/if}{group.label}<small>{group.count} {group.count === 1 ? "polity" : "polities"}</small>
          </h3>
          {#if group.svg}
            {@const svg = group.svg}
            <svg viewBox={`0 0 ${svg.width} ${svg.height}`} role="img" aria-label={svg.aria}>
              {#each svg.ticks as tick}
                <path class="tick" d={`M${tick.px} ${svg.top - 6}V${svg.height}`} opacity=".55" />
                <text class="axis-label num" x={tick.px} y={svg.top - 10} text-anchor={tick.anchor}>{tick.label}</text>
              {/each}
              {#if svg.marker.kind === "band"}
                <rect class="now-band" x={svg.marker.px} y={svg.top - 4} width={svg.marker.width} height={svg.height - svg.top + 4} />
              {/if}
              {#each svg.bars as bar}
                {@const href = bar.rulerRecord === undefined ? undefined : doors.href(bar.rulerRecord)}
                <text class="r-polity" x="0" y={bar.y + 15}>{bar.polity}</text>
                <text class="r-ruler" x="0" y={bar.y + 30}>{#if href}<a {href}>{bar.ruler}</a>{:else}{bar.ruler}{/if} · <tspan class="yrs">{bar.label}</tspan>{bar.changed ? " · changed hands" : ""}</text>
                {#if bar.open}
                  <line class="r-open" x1={bar.open.x1} x2={bar.open.x2} y1={bar.y + 16} y2={bar.y + 16} />
                {/if}
                {#if bar.shape}
                  <rect class={bar.shape.cls} x={bar.shape.px} y={bar.y + 12} width={bar.shape.width} height="8" />
                {/if}
                {#if bar.notch}
                  <rect class="r-new" x={bar.notch.px} y={bar.y + 9} width="3" height="14" />
                {/if}
              {/each}
              {#if svg.marker.kind === "line"}
                <line class="now-line" x1={svg.marker.px} x2={svg.marker.px} y1={svg.top - 4} y2={svg.height} />
              {/if}
            </svg>
          {/if}
          {#if group.others.length > 0}
            <p class="also"><b>Also standing, ruler not in the evidence:</b> {group.others.join(", ")}.</p>
          {/if}
        </div>
      {/each}
    </div>
  </section>
{/if}
