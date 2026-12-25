<script lang="ts">
import { washOfTone } from "@palimpsest/schema";

/** One realm's outline in the colour the map gives it, as large as its frame. */
const { d, tone }: { d: string; tone: number } = $props();
const tint = $derived(washOfTone(tone));
</script>

<svg viewBox="0 0 480 400" aria-hidden="true"><path {d} fill={tint.pale} stroke={tint.strong} /></svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  path {
    fill-rule: evenodd;
    stroke-width: 1.3px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
</style>
