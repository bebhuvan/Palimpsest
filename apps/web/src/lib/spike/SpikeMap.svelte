<script lang="ts">
  // The spike's map: the published land backdrop at the ④ projection, with
  // per-treatment overlays — theater washes, flow arcs, place nodes. SVG only;
  // no map runtime (I6/I9) — this is a design artifact for the owner's pick.
  import type { SpikeTreatment } from "./types";

  let { treatment }: { treatment: SpikeTreatment } = $props();

  // Must match static/map/land-110m.svg: equirectangular, lon −180..180 / lat −56..88.
  const W = 1000;
  const H = 400;
  const K = W / 360;
  const LAT_TOP = 88;
  const X = (lon: number) => (lon + 180) * K;
  const Y = (lat: number) => (LAT_TOP - lat) * K;

  const ringToPath = (ring: Array<[number, number]>) =>
    ring
      .map(
        (p, i) => `${i === 0 ? "M" : "L"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`,
      )
      .join(" ") + " Z";

  const KIND_GLYPH: Record<SpikeTreatment["nodes"][number]["kind"], string> = {
    battle: "✕",
    city: "●",
    court: "◆",
    press: "⬗",
    port: "⚓",
    ban: "✋",
    birth: "✦",
    death: "✚",
  };
</script>

<figure>
  <svg viewBox="0 0 {W} {H}" role="img" aria-label="1543 through the {treatment.lens} lens: {treatment.idea}">
    <image href="/map/land-110m.svg" x="0" y="0" width={W} height={H} />
    <g class="areas">
      {#each treatment.areas as area}
        <path d={ringToPath(area.ring)}>
          <title>{area.name} — {area.phase}</title>
        </path>
      {/each}
    </g>
    <g class="flows">
      {#each treatment.flows as flow}
        {@const [fx, fy] = flow.from}
        {@const [tx, ty] = flow.to}
        {@const mx = flow.via ? X(flow.via[0]) : (X(fx) + X(tx)) / 2}
        {@const my = flow.via ? Y(flow.via[1]) : (Y(fy) + Y(ty)) / 2 - 30}
        <path
          d="M{X(fx).toFixed(1)},{Y(fy).toFixed(1)} Q{mx.toFixed(1)},{my.toFixed(1)} {X(tx).toFixed(1)},{Y(ty).toFixed(1)}"
        >
          <title>{flow.label}</title>
        </path>
      {/each}
    </g>
    <g class="nodes">
      {#each treatment.nodes as node}
        <g transform="translate({X(node.lon).toFixed(1)},{Y(node.lat).toFixed(1)})">
          <title>{node.name} — {node.label}</title>
          <text class="glyph">{KIND_GLYPH[node.kind]}</text>
        </g>
        <text
          class="nodelabel"
          x={X(node.lon).toFixed(1)}
          y={(Y(node.lat) + (node.labelDy ?? 14)).toFixed(1)}
        >{node.label}</text>
      {/each}
    </g>
  </svg>
  <figcaption>{treatment.idea}</figcaption>
</figure>
