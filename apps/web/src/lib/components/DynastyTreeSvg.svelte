<script lang="ts">
import type { Dossier, DynastyNode } from "@atlas/schema";

type LineageKind = NonNullable<Dossier["lineageKind"]>;

interface Props {
  nodes: DynastyNode[];
  lineageKind?: Dossier["lineageKind"] | undefined;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { nodes, lineageKind = "dynasty", onPeekEntity }: Props = $props();

const LINEAGE_META: Record<
  LineageKind,
  {
    heading: string;
    subtitle: string;
    accent: string;
    accentWash: string;
    edgeLabels: Record<DynastyNode["edgeKind"], string>;
  }
> = {
  dynasty: {
    heading: "Crowns & Succession Spine",
    subtitle: "Ruling houses, consorts, and dynastic transitions",
    accent: "#b83324",
    accentWash: "#fbf0ee",
    edgeLabels: {
      parent: "direct lineage",
      sibling: "sibling / collateral",
      consort: "royal consort",
      predecessor: "succession",
      usurper: "dynastic seizure",
    },
  },
  intellectual: {
    heading: "Intellectual & Influence Lineage",
    subtitle: "Teachers, disciples, scholarly circles, and textual transmission",
    accent: "#0f6e58",
    accentWash: "#ecf5f2",
    edgeLabels: {
      parent: "teacher → student",
      sibling: "contemporary circle",
      consort: "patron / collaborator",
      predecessor: "intellectual precursor",
      usurper: "critical break",
    },
  },
  institutional: {
    heading: "Institutional Lineage",
    subtitle: "Chartered bodies, guilds, courts, and successor institutions",
    accent: "#1e4b7a",
    accentWash: "#eef3f8",
    edgeLabels: {
      parent: "founding body",
      sibling: "parallel branch",
      consort: "allied charter",
      predecessor: "institutional successor",
      usurper: "schism / split",
    },
  },
};

const activeMeta = $derived(LINEAGE_META[lineageKind]);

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
  const colW = 192;
  const rowH = 84;
  const padX = 16;
  const padY = 16;

  const placed = new Map<string, { node: DynastyNode; x: number; y: number }>();
  for (const [col, list] of byCol.entries()) {
    list.forEach((node, idx) => {
      const yOffset = ((maxRows - list.length) * rowH) / 2;
      placed.set(node.id, { node, x: padX + col * colW, y: padY + yOffset + idx * rowH });
    });
  }

  const edges: { key: string; d: string; highlight: boolean; edgeKind: DynastyNode["edgeKind"] }[] =
    [];
  for (const node of nodes) {
    const child = placed.get(node.id);
    if (!child) continue;
    for (const pid of node.parentIds) {
      const parent = placed.get(pid);
      if (!parent) continue;
      const x1 = parent.x + 158;
      const y1 = parent.y + 32;
      const x2 = child.x;
      const y2 = child.y + 32;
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
    height: Math.max(122, padY * 2 + maxRows * rowH - 12),
    items: [...placed.values()],
    edges,
  };
});

let selectedId = $state<string | null>(null);
const selectedNode = $derived(
  nodes.find((n) => n.id === selectedId) ?? nodes.find((n) => n.highlight) ?? nodes[0] ?? null,
);

function handleNodeActivate(node: DynastyNode) {
  if (selectedNode?.id === node.id && node.entitySlug && onPeekEntity) {
    onPeekEntity(node.entitySlug);
    return;
  }
  selectedId = node.id;
}

function handlePeekLink(ev: MouseEvent, entitySlug: string) {
  if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(entitySlug);
}
</script>

{#if nodes.length >= 2}
  <section
    class="dynasty-wrap"
    style:--lineage-accent={activeMeta.accent}
    style:--lineage-wash={activeMeta.accentWash}
    aria-label={activeMeta.heading}
  >
    <div class="lineage-head">
      <div class="lineage-kicker">{activeMeta.heading}</div>
      <span class="lineage-sub">{activeMeta.subtitle}</span>
    </div>

    <div class="svg-scroll">
      <svg
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {#each layout.edges as edge (edge.key)}
          <path
            d={edge.d}
            fill="none"
            stroke={edge.edgeKind === "consort"
              ? "#a15c07"
              : edge.edgeKind === "usurper" || edge.highlight
                ? activeMeta.accent
                : "#a69c8b"}
            stroke-width={edge.highlight ? 2.2 : 1.5}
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
          {@const hasPeek = Boolean(item.node.entitySlug)}
          <g
            transform={`translate(${item.x}, ${item.y})`}
            class="node-g"
            class:peekable={hasPeek}
            role="button"
            tabindex="0"
            aria-label={`${item.node.name} (${item.node.reignLabel})${hasPeek ? " — click again to peek record" : ""}`}
            onclick={() => handleNodeActivate(item.node)}
            onkeydown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleNodeActivate(item.node);
              }
            }}
          >
            <rect
              class="node-rect"
              width="160"
              height="64"
              rx="8"
              fill={item.node.highlight ? activeMeta.accentWash : "#ffffff"}
              stroke={active ? "#151922" : item.node.highlight ? activeMeta.accent : "#d6cebe"}
              stroke-width={active ? 2 : 1.2}
            />
            <text x="10" y="21" font-size="11.5" font-weight="700" fill="#151922">
              {item.node.name.length > 18 ? `${item.node.name.slice(0, 17)}…` : item.node.name}
            </text>
            {#if hasPeek}
              <text x="144" y="20" font-size="10.5" fill={activeMeta.accent} aria-hidden="true">
                ✦
              </text>
            {/if}
            <text x="10" y="38" font-size="10" fill="#3e4656">
              {item.node.role.length > 23 ? `${item.node.role.slice(0, 22)}…` : item.node.role}
            </text>
            <text
              x="10"
              y="54"
              font-size="10"
              font-weight="600"
              fill={item.node.highlight ? activeMeta.accent : "#5b6475"}
            >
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
        <div class="node-detail-copy">
          <div class="node-head">
            <strong class="serif node-title">{selectedNode.name}</strong>
            <span class="node-span tabular">{selectedNode.reignLabel}</span>
            {#if selectedNode.parentIds.length > 0}
              <span class="edge-badge">{activeMeta.edgeLabels[selectedNode.edgeKind]}</span>
            {/if}
          </div>
          <div class="node-role">{selectedNode.role}</div>
          <p class="node-blurb">{selectedNode.blurb}</p>
          {#if selectedNode.entitySlug}
            {@const entitySlug = selectedNode.entitySlug}
            <a
              href={`/entity/${entitySlug}`}
              class="node-peek-link"
              onclick={(ev) => handlePeekLink(ev, entitySlug)}
            >
              Peek Historical Record ✦
            </a>
          {/if}
        </div>
      </div>
    {/if}
  </section>
{/if}

<style>
  .dynasty-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .lineage-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .lineage-kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--lineage-accent);
  }
  .lineage-sub {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .svg-scroll {
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: 11px;
    background: var(--bg-canvas);
    padding: 8px;
  }
  .node-g {
    cursor: pointer;
    outline: none;
  }
  .node-g:hover .node-rect,
  .node-g:focus-visible .node-rect {
    stroke: var(--lineage-accent);
    stroke-width: 2;
  }
  .node-detail {
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 13px 15px;
    border: 1px solid var(--border);
    border-left: 3px solid var(--lineage-accent);
    border-radius: 10px;
    background: var(--bg-surface);
    box-shadow: var(--shadow-sm);
  }
  .node-detail-copy {
    min-width: 0;
  }
  .node-portrait {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    object-fit: cover;
    border: 1.5px solid var(--border-strong);
    flex-shrink: 0;
    background: var(--bg-subtle);
  }
  .node-head {
    display: flex;
    gap: 8px;
    align-items: baseline;
    flex-wrap: wrap;
  }
  .node-title {
    font-size: 16.5px;
    font-weight: 600;
  }
  .node-span {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: var(--lineage-accent);
    font-weight: 600;
  }
  .edge-badge {
    font-size: 10.5px;
    font-weight: 600;
    padding: 1px 8px;
    border-radius: 999px;
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .node-role {
    font-size: 12.5px;
    color: var(--ink-muted);
    margin-top: 1px;
  }
  .node-blurb {
    margin: 5px 0 0;
    font-size: 13px;
    line-height: 1.52;
    color: var(--ink-secondary);
    max-width: 65ch;
  }
  .node-peek-link {
    display: inline-block;
    margin-top: 7px;
    font-size: 12px;
    font-weight: 600;
    color: var(--lineage-accent);
  }
</style>
