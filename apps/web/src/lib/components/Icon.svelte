<script lang="ts" module>
/**
 * The atlas's engraved icon set: one 24-unit grid, one 1.5 px line, rounded ends, and at most one
 * pale tinted area per mark, like hand-colouring on an engraving. Lens marks are the six lenses.
 */
interface Glyph {
  line: string;
  tint?: string;
  dots?: string;
}

export const ICONS = {
  peoples: {
    line: "M4.5 17.5 3.5 8l5 4L12 5l3.5 7 5-4-1 9.5zM5 20.5h14",
    tint: "M4.5 17.5 3.5 8l5 4L12 5l3.5 7 5-4-1 9.5z",
  },
  routes: {
    line: "M12 3.5v13M13.2 4.6c3.6 2.4 6 6.4 6.6 10.9h-6.6zM10.8 7.4c-2.3 2.2-3.8 5-4.3 8.1h4.3zM3.5 17.5h17l-2 3h-13z",
    tint: "M13.2 4.6c3.6 2.4 6 6.4 6.6 10.9h-6.6z",
  },
  beliefs: {
    line: "M12 6.6C9.6 5.1 6.6 4.7 3.5 5.3v13.2c3.1-.6 6.1-.2 8.5 1.3 2.4-1.5 5.4-1.9 8.5-1.3V5.3c-3.1-.6-6.1-.2-8.5 1.3zM12 6.6v13.2",
    tint: "M12 6.6C9.6 5.1 6.6 4.7 3.5 5.3v13.2c3.1-.6 6.1-.2 8.5 1.3z",
  },
  shocks: { line: "M5 4.5l11.5 11.5M19 4.5 7.5 16M14 18.5l4.5-4.5M5.5 14 10 18.5M17.6 17.6l2.4 2.4M6.4 17.6 4 20" },
  craft: {
    line: "M9 3.5h6M10 3.5V6c0 1.5-4 3-4 7.5 0 4 2.7 7 6 7s6-3 6-7C18 9 14 7.5 14 6V3.5M6.2 12h11.6",
    tint: "M6.2 12h11.6c.1.5.2 1 .2 1.5 0 4-2.7 7-6 7s-6-3-6-7c0-.5.1-1 .2-1.5z",
  },
  voices: { line: "M3.5 6.5h17v11h-17zM3.5 6.5 12 13l8.5-6.5", tint: "M3.5 6.5 12 13l8.5-6.5z" },
  globe: {
    line: "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M3.5 12h17M12 3.5c-2.4 2.3-3.6 5.1-3.6 8.5s1.2 6.2 3.6 8.5M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5",
    tint: "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0",
  },
  flat: {
    line: "M3.5 6.5 8.5 4.5l7 2 5-2v13l-5 2-7-2-5 2zM8.5 4.5v13M15.5 6.5v13",
    tint: "M8.5 4.5l7 2v13l-7-2z",
  },
  plus: { line: "M12 6v12M6 12h12" },
  minus: { line: "M6 12h12" },
  north: {
    line: "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 5.5l2 6.5-2 6.5-2-6.5z",
    tint: "M12 5.5l2 6.5h-4z",
  },
  beneath: {
    line: "M4 12c2.7-1.2 5.3-1.2 8 0s5.3 1.2 8 0M4 16c2.7-1.2 5.3-1.2 8 0s5.3 1.2 8 0M4 20c2.7-1.2 5.3-1.2 8 0s5.3 1.2 8 0M12 3v5.5M9.8 6.5 12 8.7l2.2-2.2",
    tint: "M4 16c2.7-1.2 5.3-1.2 8 0s5.3 1.2 8 0v4c-2.7 1.2-5.3 1.2-8 0s-5.3-1.2-8 0z",
  },
  close: { line: "M7 7l10 10M17 7 7 17" },
  tools: {
    line: "M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    tint: "M7 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  },
  expand: { line: "M14 5h5v5M19 5l-7 7M10.5 6.5H5v12.5h12.5v-5.5" },
  cite: {
    line: "",
    dots: "M6 17.8a2.6 2.6 0 1 0 0-5.2c-.3 0-.5 0-.8.1.4-2 1.6-3.6 3.5-4.6l-.7-1.2C5 8.4 3.4 11.3 3.4 15.2c0 1.5 1.2 2.6 2.6 2.6zM15 17.8a2.6 2.6 0 1 0 0-5.2c-.3 0-.5 0-.8.1.4-2 1.6-3.6 3.5-4.6l-.7-1.2c-3 1.5-4.6 4.4-4.6 8.3 0 1.5 1.2 2.6 2.6 2.6z",
  },
  share: { line: "M5.5 13v6.5h13V13M12 15V4.5M8 8.5l4-4 4 4" },
  play: { line: "M8.5 6 18 12l-9.5 6z", tint: "M8.5 6 18 12l-9.5 6z" },
  pause: { line: "M9 6.5v11M15 6.5v11" },
  quill: {
    line: "M19.5 4C13 5 8.5 9.3 7.3 16.3L5.5 20l3.3-2.1c6.4-1.5 10.4-6.1 10.7-13.9zM7.3 16.3 14.6 9",
    tint: "M19.5 4C13 5 8.5 9.3 7.3 16.3l1.5 1.6c6.4-1.5 10.4-6.1 10.7-13.9z",
  },
  arrow: { line: "M4.5 12h15M14 6.5l5.5 5.5-5.5 5.5" },
  // Lens and handle together are centred in the box; the old lens sat high-left and its handle
  // ran to the corner, so beside other glyphs it looked off-centre.
  search: { line: "M10.8 4.5a6.3 6.3 0 1 0 0 12.6a6.3 6.3 0 1 0 0-12.6M15.3 15.3l4.2 4.2" },
  wander: {
    line: "M12 2.5l1.7 8 8 1.5-8 1.7-1.7 8-1.7-8-8-1.7 8-1.5z",
    tint: "M12 2.5l1.7 8h-3.4zM12 21.7l-1.7-8h3.4z",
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

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" class="icon">
  {#if glyph.tint}<path d={glyph.tint} class="tint" />{/if}
  {#if glyph.line}<path d={glyph.line} class="line" />{/if}
  {#if glyph.dots}<path d={glyph.dots} class="dots" />{/if}
</svg>

<style>
  .icon {
    display: block;
    overflow: visible;
  }
  .tint {
    fill: currentColor;
    opacity: 0.18;
  }
  .line {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .dots {
    fill: currentColor;
  }
</style>
