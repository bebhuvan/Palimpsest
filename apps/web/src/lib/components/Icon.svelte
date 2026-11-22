<script lang="ts" module>
/**
 * The atlas's own engraved icon set: one 1.5 px line on a 24 px grid, round caps, drawn in the
 * idiom of old instruments and maps. Lens icons are specific to the six lenses, not generic UI.
 */
const C = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

export const ICONS = {
  globe: `${C(12, 12, 8.5)}M3.5 12h17M12 3.5c-2.6 2.4-3.8 5.2-3.8 8.5s1.2 6.1 3.8 8.5M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5`,
  flat: "M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13",
  plus: "M12 6v12M6 12h12",
  minus: "M6 12h12",
  north: `${C(12, 12, 8.5)}M12 6.5l2.2 5.5h-4.4zM12 17.5l-2.2-5.5h4.4`,
  beneath: `${C(12, 12, 8.5)}${C(12, 12, 3)}M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3`,
  close: "M7 7l10 10M17 7L7 17",
  expand: "M13.5 4.5h6v6M19.5 4.5l-8 8M10 6.5H5.5v12h12V14",
  cite: "M6 15.5c0-4 1.5-6.5 4.5-8M6 15.5a2 2 0 1 0 0-.01M14 15.5c0-4 1.5-6.5 4.5-8M14 15.5a2 2 0 1 0 0-.01",
  share: "M5 13v5.5h14V13M12 15V4.5M8 8.5l4-4 4 4",
  play: "M9 6.5l9 5.5-9 5.5z",
  pause: "M8.5 6.5v11M15.5 6.5v11",
  quill: "M19.5 4.5c-7 .8-11.5 5.5-13 12.5l-1.5 2.5 2.5-1.5c7-1.5 11.7-6 12-13.5zM7.5 17.5l6.5-6.5",
  arrow: "M5 12h14M14 7l5 5-5 5",
  wander: "M12 2.5l1.9 7.6 7.6 1.9-7.6 1.9-1.9 7.6-1.9-7.6-7.6-1.9 7.6-1.9zM12 10.5v3M10.5 12h3",
  search: `${C(10.5, 10.5, 6)}M15 15l4.5 4.5`,
  peoples: "M4.5 18.5h15M5.5 18.5l-1-9 4 3 3.5-6 3.5 6 4-3-1 9",
  routes: "M3.5 16.5h17l-2.5 3h-12zM12 4v12.5M12 5l6.5 9.5H12M11 7.5l-5 7h5",
  beliefs: "M3.5 6.5c3-1.2 6-1 8.5 1 2.5-2 5.5-2.2 8.5-1v11c-3-1.2-6-1-8.5 1-2.5-2-5.5-2.2-8.5-1zM12 7.5v11",
  shocks: "M2.5 12.5h4l2-5.5 3.5 11 2.5-8 2 4.5h5",
  craft: `${C(12, 12, 8)}${C(12, 12, 2.5)}M12 4v5.5M12 14.5V20M4 12h5.5M14.5 12H20M6.5 6.5l3.7 3.7`,
  voices: `M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z${C(12, 12, 2.6)}`,
} as const;

export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
interface Props {
  name: IconName;
  size?: number;
}

const { name, size = 18 }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"><path d={ICONS[name]} /></svg
>
