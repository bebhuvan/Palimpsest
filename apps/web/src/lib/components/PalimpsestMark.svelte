<script lang="ts">
/**
 * The mark: one globe written twice. Faintly underneath, turned aside, the T-O map (the way the
 * medieval world drew itself); over it in ink, the modern meridian and equator; and one vermilion
 * point, "you are here", the same point that dots the i in the wordmark. Line weights are tuned to
 * the drawn size (from the Mark board), so the small mark is not spidery and the large one not
 * heavy. `ground` is the colour behind it: the point's ring cuts the globe in that colour.
 */
interface Props {
  size?: number;
  ground?: string;
}

const { size = 24, ground = "var(--paper)" }: Props = $props();
// [circle, meridian/equator, under] stroke widths in 24-unit space, per drawn size.
const w = $derived(
  size >= 80 ? [0.75, 0.45, 0.54] : size >= 48 ? [1, 0.6, 0.72] : size >= 28 ? [1.25, 0.75, 0.9] : [1.38, 0.83, 0.99],
);
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <g class="under" stroke-width={w[2]} stroke-linecap="round" transform="rotate(-62 12 12)">
    <path d="M3.2 12h17.6M12 12v8.8" />
  </g>
  <g class="over" stroke-linecap="round">
    <circle cx="12" cy="12" r="8.8" stroke-width={w[0]} />
    <path d="M12 3.2c-3.6 2.6-3.6 15 0 17.6" stroke-width={w[1]} />
    <path d="M3.2 12h17.6" stroke-width={w[1]} />
  </g>
  <circle cx="17.4" cy="6.9" r="1.85" class="here" style:stroke={ground} stroke-width="0.9" />
</svg>

<style>
  svg {
    display: block;
    flex: none;
    overflow: visible;
  }
  .under {
    stroke: light-dark(#b4bbc4, #5a616b);
  }
  .over {
    stroke: var(--ink);
  }
  .here {
    fill: var(--rubric);
  }
</style>
