<script lang="ts" module>
import type { MapLens } from "@palimpsest/schema";

/**
 * The six lens icons (Daylight round 2): a 20-unit grid, one 1.35 ink line with round ends, and the
 * lens colour only in the small solid accent (a jewel, a pennant, a flame, two pommels, a bob, a
 * drop of ink). `line` is stroked, `rings` stroked thinner, `accent` filled in the lens colour,
 * `wash` filled in the lens colour at a third.
 */
interface LensGlyph {
  line: string;
  rings?: string;
  accent: string;
  wash?: string;
}

const C = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const GLYPHS: Record<MapLens, LensGlyph> = {
  peoples: {
    line: "M3.5 15.5h13M4.2 15.5 3.2 7.2l3.9 3L10 5l2.9 5.2 3.9-3-1 8.3",
    accent: `${C(10, 3.6, 1.7)}${C(3.1, 6.3, 1.1)}${C(16.9, 6.3, 1.1)}`,
  },
  routes: {
    line: "M3 12.8h14l-2.2 3.4H5.2zM10 3v9.8M10 4.6c2.9 1.3 4.4 4 4.4 7.2H10",
    accent: "M10 3l3.4 1.1L10 5.2z",
    wash: "M8.3 6.2C6.6 7.6 5.9 9.4 5.9 11.8h2.4z",
  },
  beliefs: {
    line: "M3.5 17h13M5.2 17V9.2a4.8 4.8 0 019.6 0V17",
    accent: "M10 9.1c1.2 1.3 1.6 2.2 1.6 3a1.6 1.6 0 01-3.2 0c0-.8.4-1.7 1.6-3z",
  },
  shocks: {
    line: "M4.3 3.6l8.8 8.8M15.7 3.6l-8.8 8.8M11 14.8l4.2-4.2M4.8 10.6 9 14.8",
    accent: `${C(15.6, 15.4, 1.6)}${C(4.4, 15.4, 1.6)}`,
  },
  craft: {
    line: `${C(10, 11, 5.8)}M10 5.2V3.4M4.6 13.6l10.8-5.2`,
    rings: C(10, 2.6, 1),
    accent: C(10, 11, 1.9),
  },
  voices: {
    line: "M16.6 3C11.4 3.9 7.7 8 6.2 14.2M6.2 14.2 4.6 15.8M8.3 10.6c2.6.2 5-1.3 6.1-4.1",
    accent: C(3.7, 16.8, 1.5),
  },
};
</script>

<script lang="ts">
import { LENS_COLOR } from "#lib/glaze.ts";

interface Props {
  lens: MapLens;
  size?: number;
}

const { lens, size = 18 }: Props = $props();
const g = $derived(GLYPHS[lens]);
</script>

<svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" class="lens-icon">
  {#if g.wash}<path d={g.wash} fill={LENS_COLOR[lens]} opacity="0.35" />{/if}
  <path d={g.line} class="line" />
  {#if g.rings}<path d={g.rings} class="line ring" />{/if}
  <path d={g.accent} fill={LENS_COLOR[lens]} />
</svg>

<style>
  .lens-icon {
    display: block;
    flex: none;
    overflow: visible;
  }
  .line {
    fill: none;
    stroke: light-dark(#2a2f36, #d5d9de);
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ring {
    stroke-width: 1.2;
  }
</style>
