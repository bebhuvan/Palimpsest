import type { GroundNearbyCity } from "@palimpsest/schema";

/**
 * A city's population over the years it was recorded, as a 96 by 28 sparkline: the line, the
 * shaded area under it, and the point of its peak. Shared by the Ground panel and realm pages.
 */
export function citySparkline(
  city: Pick<GroundNearbyCity, "samples" | "peakYear" | "peakPopulation">,
): { line: string; area: string; peakPt: [number, number] } {
  const samples = city.samples;
  const firstY = samples[0]?.[0] ?? city.peakYear;
  const lastY = samples[samples.length - 1]?.[0] ?? city.peakYear;
  const span = Math.max(1, lastY - firstY);
  const maxPop = Math.max(1, city.peakPopulation);

  const pts = samples.map(([sy, pop]): [number, number] => {
    const x = samples.length === 1 ? 48 : 4 + ((sy - firstY) / span) * 88;
    const y = 24 - (pop / maxPop) * 19;
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  });
  const line = pts.map(([x, y]) => `${x},${y}`).join(" ");
  const firstPt = pts[0] ?? [4, 24];
  const lastPt = pts[pts.length - 1] ?? [92, 24];
  const area = `M ${firstPt[0]},26 ${pts.map(([x, y]) => `L ${x},${y}`).join(" ")} L ${lastPt[0]},26 Z`;
  let peakPt: [number, number] = firstPt;
  for (const [idx, s] of samples.entries()) {
    if (s[0] === city.peakYear && pts[idx]) {
      peakPt = pts[idx];
      break;
    }
  }
  return { line, area, peakPt };
}
