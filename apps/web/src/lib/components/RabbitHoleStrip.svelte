<script lang="ts">
import type { Backlink, WikiLink } from "@palimpsest/schema";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  wikiLinks?: readonly WikiLink[] | undefined;
  backlinks?: readonly Backlink[] | undefined;
  onSelectDossier?: ((slug: string) => void) | undefined;
  onSelectPolity?: ((slug: string) => void) | undefined;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const {
  wikiLinks = [],
  backlinks = [],
  onSelectDossier,
  onSelectPolity,
  onPeekEntity,
}: Props = $props();

const KIND_HREF_PREFIX: Record<Exclude<Backlink["kind"], "polity">, string> = {
  dossier: "/dossier/",
  trail: "/trail/",
  entity: "/entity/",
};

function backlinkHref(item: Backlink): string {
  if (item.kind === "polity") return polityHref(item.slug);
  return `${KIND_HREF_PREFIX[item.kind]}${item.slug}`;
}

function handleBacklinkClick(ev: MouseEvent, item: Backlink): void {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  if (item.kind === "dossier" && onSelectDossier) {
    ev.preventDefault();
    onSelectDossier(item.slug);
    return;
  }
  if (item.kind === "polity" && onSelectPolity) {
    ev.preventDefault();
    onSelectPolity(item.slug);
    return;
  }
  if (item.kind === "entity" && onPeekEntity) {
    ev.preventDefault();
    onPeekEntity(item.slug);
  }
}
const shownWikiLinks = $derived(wikiLinks.slice(0, 8));
</script>

{#if shownWikiLinks.length > 0 || backlinks.length > 0}
  <aside class="rh-strip" aria-label="Rabbit holes and backlinks">
    {#if shownWikiLinks.length > 0}
      <div class="rh-block">
        <h2 class="gz-label">Further reading</h2>
        <div class="rh-chips">
          {#each shownWikiLinks as link (link.url)}
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              class="rh-chip wiki"
            >
              <span>{link.label}</span>
              <span class="arrow" aria-hidden="true">↗</span>
            </a>
          {/each}
        </div>
      </div>
    {/if}

    {#if backlinks.length > 0}
      <div class="rh-block">
        <h2 class="gz-label">Linked elsewhere</h2>
        <ul class="rh-backlinks">
          {#each backlinks as item (`${item.kind}-${item.slug}`)}
            <li>
              <a
                href={backlinkHref(item)}
                class="rh-backlink"
                onclick={(ev) => handleBacklinkClick(ev, item)}
              >
                <span class="bl-title">{item.title}</span>
                {#if item.relation}
                  <span class="bl-rel">{item.relation}</span>
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </aside>
{/if}

<style>
  .rh-strip {
    margin-top: 36px;
    display: grid;
    gap: 32px;
  }
  .rh-block h2 {
    margin: 0 0 10px;
  }
  /* One reference per line under hairlines, like a bibliography; columns where there is room. */
  .rh-chips {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    column-gap: 28px;
  }
  .rh-chip {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid var(--line);
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink);
    text-decoration: none;
    transition: color 180ms ease;
  }
  .rh-chip:hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .arrow {
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .rh-backlinks {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    border-top: 1px solid var(--line-strong);
  }
  .rh-backlink {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px 20px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
    text-decoration: none;
  }
  .bl-title {
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink);
  }
  .rh-backlink:hover .bl-title {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .bl-rel {
    font-family: var(--serif);
    font-size: var(--fs-data);
    color: var(--muted);
  }
</style>
