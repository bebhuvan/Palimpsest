<script lang="ts" module>
/**
 * The atlas's engraved icon set, drawn on a 32-unit grid with a fine line and, where it helps, a
 * pale tint like hand-colouring on an engraving. Lens icons are specific to the six lenses.
 */
const C = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

interface Glyph {
  line: string;
  tint?: string;
  dots?: string;
}

export const ICONS = {
  peoples: {
    line: "M7.2 23.2 5.6 12.4l5.6 4.6L16 8.9l4.8 8.1 5.6-4.6-1.6 10.8M7.2 23.2c5.8-1.4 11.8-1.4 17.6 0M7.6 26.4c5.5-1.2 11.3-1.2 16.8 0M7.2 23.2l.4 3.2M24.8 23.2l-.4 3.2",
    tint: "M7.2 23.2 5.6 12.4l5.6 4.6L16 8.9l4.8 8.1 5.6-4.6-1.6 10.8c-5.8-1.4-11.8-1.4-17.6 0z",
    dots: `${C(5.6, 11, 1.3)}${C(16, 7.4, 1.4)}${C(26.4, 11, 1.3)}${C(16, 21.4, 1.1)}${C(11.4, 21.9, 0.7)}${C(20.6, 21.9, 0.7)}`,
  },
  routes: {
    line: "M15.6 4.8v18M16.6 5.6c4.8 3.4 8.2 8.6 9.2 14.4h-9.2M14.4 8.8c-3 3-5 6.6-5.6 11.2h5.6M4.6 22.8h22.8c-1.4 3-4.2 4.4-7.6 4.4h-7.6c-3.4 0-6.2-1.4-7.6-4.4zM3.6 29.4c1.6-.9 3.2-.9 4.8 0s3.2.9 4.8 0 3.2-.9 4.8 0 3.2.9 4.8 0 3.2-.9 4.8 0",
    tint: "M16.6 5.6c4.8 3.4 8.2 8.6 9.2 14.4h-9.2zM14.4 8.8c-3 3-5 6.6-5.6 11.2h5.6z",
  },
  beliefs: {
    line: "M16 9.4c-3.2-2.3-7.2-2.8-11.2-1.6v16.4c4-1.2 8-.7 11.2 1.6 3.2-2.3 7.2-2.8 11.2-1.6V7.8C23.2 6.6 19.2 7.1 16 9.4zM16 9.4v16.4M8 13.2c1.8-.4 3.6-.2 5 .6M8 17.2c1.8-.4 3.6-.2 5 .6M24 13.2c-1.8-.4-3.6-.2-5 .6M24 17.2c-1.8-.4-3.6-.2-5 .6",
    tint: "M16 9.4c-3.2-2.3-7.2-2.8-11.2-1.6v16.4c4-1.2 8-.7 11.2 1.6z",
  },
  shocks: {
    line: "M6.4 5.6 20.8 20M25.6 5.6 11.2 20M6.4 5.6l.4 2.6 2.2-.2M25.6 5.6l-.4 2.6-2.2-.2M17.6 23.2l5.6-5.6M14.4 23.2l-5.6-5.6M21.6 21.6l3.2 3.2M10.4 21.6l-3.2 3.2",
    dots: `${C(25.8, 25.8, 1.3)}${C(6.2, 25.8, 1.3)}`,
  },
  craft: {
    line: `${C(16, 13.6, 9)}M16 4.6a3.2 9 0 1 0 0 18a3.2 9 0 1 0 0-18M7.9 17.4A9 2.4 -26 1 0 24.1 9.8A9 2.4 -26 1 0 7.9 17.4M16 22.6v4M11.6 27.4h8.8`,
    tint: "M7.9 17.4A9 2.4 -26 1 0 24.1 9.8A9 2.4 -26 1 0 7.9 17.4z",
    dots: `${C(16, 13.6, 1.2)}`,
  },
  voices: {
    line: "M4.8 9.6h22.4v15.2H4.8zM4.8 9.6 16 18l11.2-8.4M4.8 24.8l8.4-7.2M27.2 24.8l-8.4-7.2",
    tint: "M4.8 9.6 16 18l11.2-8.4z",
    dots: `${C(16, 18.4, 2.6)}`,
  },
  globe: {
    line: `${C(16, 16, 11.2)}M4.8 16h22.4M6.4 10.4h19.2M6.4 21.6h19.2M16 4.8c-3.4 3-5 6.8-5 11.2s1.6 8.2 5 11.2M16 4.8c3.4 3 5 6.8 5 11.2s-1.6 8.2-5 11.2`,
    tint: `${C(16, 16, 11.2)}`,
  },
  flat: {
    line: "M4.8 8.8 11.6 6l8.8 2.8L27.2 6v17.2l-6.8 2.8-8.8-2.8-6.8 2.8zM11.6 6v17.2M20.4 8.8V26M7.6 18.4c2.4-3.2 5.6-4 9.2-2.4s6.4 1 8-1.6",
    tint: "M11.6 6l8.8 2.8V26l-8.8-2.8z",
  },
  plus: { line: "M16 8.8v14.4M8.8 16h14.4" },
  minus: { line: "M8.8 16h14.4" },
  north: {
    line: `${C(16, 16, 11.2)}M16 6.4l2.4 9.6L16 25.6l-2.4-9.6zM6.4 16h3M22.6 16h3`,
    tint: "M16 6.4l2.4 9.6h-4.8z",
  },
  beneath: {
    line: "M5.6 14.4c3.5-1.6 7-1.6 10.4 0s6.9 1.6 10.4 0M5.6 19.2c3.5-1.6 7-1.6 10.4 0s6.9 1.6 10.4 0M5.6 24c3.5-1.6 7-1.6 10.4 0s6.9 1.6 10.4 0M16 4v7.2M13.2 8.4 16 11.2l2.8-2.8",
    tint: "M5.6 19.2c3.5-1.6 7-1.6 10.4 0s6.9 1.6 10.4 0V24c-3.5 1.6-7 1.6-10.4 0s-6.9-1.6-10.4 0z",
  },
  close: { line: "M10 10l12 12M22 10 10 22" },
  expand: { line: "M18.4 7.2h6.4v6.4M24.8 7.2 15.2 16.8M13.6 9.6H7.2v15.2h15.2v-6.4" },
  cite: {
    line: "M8 21.6c0-5.2 2-8.8 6-11.2M18 21.6c0-5.2 2-8.8 6-11.2",
    dots: `${C(10.4, 21.2, 2.6)}${C(20.4, 21.2, 2.6)}`,
  },
  share: { line: "M8 17.6v7.2h16v-7.2M16 19.2V6.4M11.2 11.2 16 6.4l4.8 4.8" },
  play: { line: "M11.6 8.4 23.6 16l-12 7.6z", tint: "M11.6 8.4 23.6 16l-12 7.6z" },
  pause: { line: "M12 8.8v14.4M20 8.8v14.4" },
  quill: {
    line: "M25.6 5.6C17.2 6.8 11.2 12.4 9.6 21.6l-2.4 4.8 4.4-2.8c8.4-2 13.6-8 14-18zM9.6 21.6l9.6-9.6M14.4 10.8l2.4 3M18.8 8.4l1.6 3.2M12 15.2l3 1.6",
    tint: "M25.6 5.6C17.2 6.8 11.2 12.4 9.6 21.6l2 2c8.4-2 13.6-8 14-18z",
  },
  arrow: { line: "M6.4 16h19.2M19.2 9.6l6.4 6.4-6.4 6.4" },
  search: { line: `${C(14, 14, 7.6)}M19.6 19.6l6.4 6.4` },
  wander: {
    line: "M16 3.2l2.2 10.6L28.8 16l-10.6 2.2L16 28.8l-2.2-10.6L3.2 16l10.6-2.2zM10.4 10.4l3.4 3.4M21.6 10.4l-3.4 3.4M10.4 21.6l3.4-3.4M21.6 21.6l-3.4-3.4",
    tint: "M16 3.2l2.2 10.6h-4.4zM16 28.8l-2.2-10.6h4.4z",
  },
} satisfies Record<string, Glyph>;

export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
interface Props {
  name: IconName;
  size?: number;
}

const { name, size = 20 }: Props = $props();
const glyph = $derived<Glyph>(ICONS[name]);
</script>

<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" class="icon">
  {#if glyph.tint}<path d={glyph.tint} class="tint" />{/if}
  <path d={glyph.line} class="line" />
  {#if glyph.dots}<path d={glyph.dots} class="dots" />{/if}
</svg>

<style>
  .icon {
    display: block;
    overflow: visible;
  }
  .tint {
    fill: currentColor;
    opacity: 0.14;
  }
  .line {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.3;
    vector-effect: non-scaling-stroke;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .dots {
    fill: currentColor;
  }
</style>
