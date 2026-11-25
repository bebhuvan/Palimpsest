<script lang="ts">
import { formatYear, type GroundNearbyCity } from "@palimpsest/schema";
import { citySparkline } from "#lib/city-growth.ts";

interface Props {
  city: Pick<GroundNearbyCity, "samples" | "peakYear" | "peakPopulation">;
}

const { city }: Props = $props();
const curve = $derived(citySparkline(city));
</script>

<!-- A city's recorded population over time, its peak marked in vermilion. -->
<svg
  class="gz-spark"
  viewBox="0 0 96 28"
  role="img"
  aria-label={`Population from ${formatYear(city.samples[0]?.[0] ?? city.peakYear)} to ${formatYear(city.samples.at(-1)?.[0] ?? city.peakYear)}`}
>
  <path d={curve.area} class="gz-spark-area" />
  <polyline points={curve.line} class="gz-spark-line" />
  <circle cx={curve.peakPt[0]} cy={curve.peakPt[1]} r="2.3" class="gz-spark-peak" />
</svg>
