<script lang="ts" module>
import type { MapLens } from "@palimpsest/schema";

/** The six ways of looking at a year, each drawn in one fine line on a 24-unit grid. */
const DRAWN: Record<MapLens, string> = {
  peoples: "M4 19h16M4.6 16 3 7.5l5 3.8L12 5l4 6.3 5-3.8L19.4 16z",
  routes: "M3 15.5h18l-2.8 4.5H5.8zM12 15.5V3.5M12 5c4.6 1.6 6 4.6 6 8h-6M12 6.5C9 8 7.5 10 7.2 13H12",
  beliefs:
    "M12 3c.6 4 5.2 5.6 5.2 11A5.2 5.2 0 0 1 12 20.5a5.2 5.2 0 0 1-5.2-6.5c.4-1.8 1.6-2.7 2-4.5 1.2.8 1.7 1.8 1.7 3C12.2 10 12.6 7 12 3z",
  shocks:
    "M5 4l11.5 12.5M19 4 7.5 16.5M4.5 14l5.2 5.2M19.5 14l-5.2 5.2M6.5 17.3 3.7 20.3M17.5 17.3l2.8 3",
  craft:
    "M12 6.2 6 20.5M12 6.2l6 14.3M8.6 14.3c2.2 1 4.6 1 6.8 0M12 6.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z",
  voices: "M4 20.5C6 13 10 5.5 20 3.5c.2 8-5 12.5-13 12.2M9.5 15.6l5-5.6",
};
</script>

<script lang="ts">
const { lens, size = 22 }: { lens: MapLens; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={DRAWN[lens]} /></svg>

<style>
  svg {
    display: block;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
