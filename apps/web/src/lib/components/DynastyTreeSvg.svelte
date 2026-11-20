<script lang="ts">
import type { DynastyNode } from "@atlas/schema";

interface Props {
  nodes: DynastyNode[];
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { nodes, onPeekEntity }: Props = $props();

const EDGE_LABELS: Record<DynastyNode["edgeKind"], string> = {
  parent: "direct lineage",
  sibling: "sibling / collateral",
  consort: "royal consort",
  predecessor: "succession",
  usurper: "dynastic seizure",
};

const layout = $derived.by(() => {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depthOf = new Map<string, number>();

  function getDepth(id: string, seen = new Set<string>()): number {
    const cached = depthOf.get(id);
    if (cached !== undefined) return cached;
    if (seen.has(id)) return 0;
    seen.add(id);
    const node = byId.get(id);
    if (!node || node.parentIds.length === 0) {
      depthOf.set(id, 0);
      return 0;
    }
    const maxParent = Math.max(...node.parentIds.map((pid) => getDepth(pid, seen)));
    const depth = maxParent + 1;
    depthOf.set(id, depth);
    return depth;
  }

  for (const node of nodes) getDepth(node.id);

  const byCol = new Map<number, DynastyNode[]>();
  for (const node of nodes) {
    const d = depthOf.get(node.id) ?? 0;
    const list = byCol.get(d) ?? [];
    list.push(node);
    byCol.set(d, list);
  }

  const maxDepth = Math.max(0, ...depthOf.values());
  const maxRows = Math.max(1, ...[...byCol.values()].map((list) => list.length));
  const colW = 186;
  const rowH = 82;
  const padX = 16;
  const padY = 16;

  const placed = new Map<string, { node: DynastyNode; x: number; y: number }>();
  for (const [col, list] of byCol.entries()) {
    list.forEach((node, idx) => {
      const yOffset = ((maxRows - list.length) * rowH) / 2;
      placed.set(node.id, { node, x: padX + col * colW, y: padY + yOffset + idx * rowH });
    });
  }

  const edges: { key: string; d: string; highlight: boolean; edgeKind: DynastyNode["edgeKind"] }[] = [];
  for (const node of nodes) {
    const child = placed.get(node.id);
    if (!child) continue;
    for (const pid of node.parentIds) {
      const parent = placed.get(pid);
      if (!parent) continue;
      const x1 = parent.x + 152;
      const y1 = parent.y + 30;
      const x2 = child.x;
      const y2 = child.y + 30;
      const midX = (x1 + x2) / 2;
      edges.push({
        key: `${pid}->${node.id}`,
        d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
        highlight: Boolean(node.highlight),
        edgeKind: node.edgeKind,
      });
    }
  }

  return {
    width: Math.max(360, padX * 2 + (maxDepth + 1) * colW - 22),
    height: Math.max(120, padY * 2 + maxRows * rowH - 12),
    items: [...placed.values()],
    edges,
  };
});

let selectedId = $state<string | null>(null);
const selectedNode = $derived(
  nodes.find((n) => n.id === selectedId) ?? nodes.find((n) => n.highlight) ?? nodes[0] ?? null,
);
</script>

<div class="dynasty-wrap">
  <div class="svg-scroll">
    <svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`}>
      {#each layout.edges as edge (edge.key)}
        <path
          d={edge.d}
          fill="none"
          stroke={edge.edgeKind === "consort"
            ? "#b45309"
            : edge.edgeKind === "usurper" || edge.highlight
              ? "#c83e2b"
              : "#94a3b8"}
          stroke-width={edge.highlight ? 2.2 : 1.6}
          stroke-dasharray={edge.edgeKind === "usurper"
            ? "5 3"
            : edge.edgeKind === "consort"
              ? "3 2"
              : edge.edgeKind === "sibling"
                ? "2 3"
                : undefined}
        />
      {/each}

      {#each layout.items as item (item.node.id)}
        {@const active = selectedNode?.id === item.node.id}
        <g
          transform={`translate(${item.x}, ${item.y})`}
          class="node-g"
          role="button"
          tabindex="0"
          onclick={() => (selectedId = item.node.id)}
          onkeydown={(e) => {
            if (e.key === "Enter" || e.key === " ") selectedId = item.node.id;
          }}
        >
          <rect
            width="154"
            height="62"
            rx="8"
            fill={item.node.highlight ? "#fdf3f1" : "#ffffff"}
            stroke={active ? "#11161f" : item.node.highlight ? "#c83e2b" : "#cbd5e1"}
            stroke-width={active ? 2 : 1.2}
          />
          <text x="10" y="21" font-size="11.5" font-weight="700" fill="#11161f">
            {item.node.name.length > 20 ? `${item.node.name.slice(0, 19)}…` : item.node.name}
          </text>
          <text x="10" y="37" font-size="10" fill="#435066">
            {item.node.role.length > 24 ? `${item.node.role.slice(0, 23)}…` : item.node.role}
          </text>
          <text x="10" y="52" font-size="10" font-weight="600" fill={item.node.highlight ? "#c83e2b" : "#68768c"}>
            {item.node.reignLabel}
          </text>
        </g>
      {/each}
    </svg>
  </div>

  {#if selectedNode}
    <div class="node-detail">
      {#if selectedNode.portrait}
        <img
          src={selectedNode.portrait.url}
          alt={selectedNode.portrait.alt}
          width={selectedNode.portrait.width}
          height={selectedNode.portrait.height}
          class="node-portrait"
          loading="lazy"
        />
      {/if}
      <div>
        <div class="node-head">
          <strong>{selectedNode.name}</strong>
          <span class="node-span">{selectedNode.reignLabel}</span>
          {#if selectedNode.parentIds.length > 0}
            <span class="edge-badge">{EDGE_LABELS[selectedNode.edgeKind]}</span>
          {/if}
        </div>
        <div class="node-role">{selectedNode.role}</div>
        <p class="node-blurb">{selectedNode.blurb}</p>
        {#if selectedNode.entitySlug}
          {@const entitySlug = selectedNode.entitySlug}
          <a
            href={`/entity/${entitySlug}`}
            class="node-peek-link"
            onclick={(ev) => {
              if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
                return;
              }
              ev.preventDefault();
              onPeekEntity(entitySlug);
            }}
          >
            Peek Historical Record ✦
          </a>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .dynasty-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .svg-scroll {
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--bg-canvas);
    padding: 6px;
  }
  .node-g {
    cursor: pointer;
  }
  .node-detail {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--bg-surface);
  }
  .node-portrait {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--border);
    flex-shrink: 0;
  }
  .node-head {
    display: flex;
    gap: 8px;
    align-items: baseline;
    flex-wrap: wrap;
  }
  .node-span {
    font-size: 12px;
    color: var(--accent-shocks);
    font-weight: 600;
  }
  .edge-badge {
    font-size: 10.5px;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .node-role {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .node-blurb {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .node-peek-link {
    display: inline-block;
    margin-top: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
</style>
