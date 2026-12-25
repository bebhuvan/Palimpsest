<script lang="ts">
import { type Coords, type Dossier, formatYear, isComparisonArc, REGION_LABELS, segmentTextWithDoors, titleParts } from "@palimpsest/schema";
import { arcMidpointAndZoom } from "@palimpsest/schema";
import { mapName } from "#lib/dossier-view.ts";
import { polityHref } from "#lib/polity-href.ts";
import DoorText from "./DoorText.svelte";
import Picture from "./Picture.svelte";
import SideFaces from "./SideFaces.svelte";
import SideHead from "./SideHead.svelte";
import SidePart from "./SidePart.svelte";

/** A story opened on the map, told in short: the whole of it has a page of its own. */
interface Props {
  dossier: Dossier;
  back: string;
  onBack: () => void;
  onPeekEntity: (slug: string) => void;
  onOpenRealm: (slug: string) => void;
  /** The route under the pointer, picked out on the map. */
  onHoverArc: (id: string | null) => void;
  onFlyTo: (coords: Coords, zoom: number) => void;
}

const { dossier, back, onBack, onPeekEntity, onOpenRealm, onHoverArc, onFlyTo }: Props = $props();

const title = $derived(titleParts(dossier.title));
const href = $derived(`/dossier/${dossier.slug}`);
const picture = $derived(dossier.entities.find((e) => e.media)?.media);
const lead = $derived(
  segmentTextWithDoors(dossier.historianIntro.paragraphs[0] ?? "", dossier.peekDoors ?? [], new Set<string>(), dossier.wikiLinks ?? []),
);
const people = $derived(
  (dossier.peekDoors ?? [])
    .filter((d) => d.kind === "person" && d.thumbUrl)
    .slice(0, 6)
    .map((d) => ({ slug: d.slug, name: mapName(d.name), about: formatYear(d.focalYear), picture: d.thumbUrl })),
);
/** Only recorded contacts are routes on the map; places merely set side by side are left to the page. */
const routes = $derived(dossier.connections.filter((a) => !isComparisonArc(a)));
const host = $derived(dossier.hostPolitySlug);

function follow(arc: Dossier["connections"][number]) {
  const { coords, zoom } = arcMidpointAndZoom(arc.from.coords, arc.to.coords);
  onHoverArc(arc.id);
  onFlyTo(coords, zoom);
}
</script>

<article aria-label={title.place}>
  <SideHead {back} {onBack} title={title.place} {href} when={`${formatYear(dossier.focalYear)}, ${REGION_LABELS[dossier.region]}`} />
  <p class="dek">{dossier.subtitle}</p>
  {#if picture}<div class="picture"><Picture media={picture} sizes="(max-width: 860px) 92vw, 380px" /></div>{/if}
  <p class="lead"><DoorText segments={lead} onPeek={onPeekEntity} /></p>
  <p class="go"><a {href}>Read the story</a></p>

  {#if people.length > 0}
    <SidePart name="The people in it"><SideFaces {people} {onPeekEntity} /></SidePart>
  {/if}
  {#if routes.length > 0}
    <SidePart name="What reached it, and left it" note="Press one to see its route.">
      <ul>
        {#each routes as arc (arc.id)}
          <li>
            <button
              type="button"
              onclick={() => follow(arc)}
              onpointerenter={() => onHoverArc(arc.id)}
              onpointerleave={() => onHoverArc(null)}
            >
              <b>{arc.label}</b><small>{mapName(arc.from.name)} to {mapName(arc.to.name)}</small>
            </button>
          </li>
        {/each}
      </ul>
    </SidePart>
  {/if}
  {#if host}
    <p class="go">
      <a href={polityHref(host)} onclick={(ev) => {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
        ev.preventDefault();
        onOpenRealm(host);
      }}>The realm it stood in</a>
    </p>
  {/if}
</article>

<style>
  .dek {
    margin: 14px 0 0;
    font: var(--type-heading);
    letter-spacing: -0.008em;
    text-wrap: pretty;
  }
  .picture {
    --picture-high: 300px;

    margin: 22px 0;
  }
  .lead {
    margin: 18px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    text-wrap: pretty;
  }
  .go {
    margin: 22px 0 0;
  }
  .go a {
    font: 500 var(--fs-ui) / 1.4 var(--sans);
    color: var(--ink);
    text-decoration: underline 1px var(--muted);
    text-underline-offset: 6px;
  }
  .go a:hover {
    text-decoration-color: currentColor;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    border-top: 1px solid var(--line);
  }
  li button {
    display: block;
    width: 100%;
    padding: 11px 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  b,
  small {
    display: block;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 420;
    line-height: 1.3;
  }
  li button:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  small {
    margin-top: 2px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
</style>
