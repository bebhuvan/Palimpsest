<script lang="ts">
import type { Backlink, WikiLink } from "@palimpsest/schema";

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

const KIND_HREF_PREFIX: Record<Backlink["kind"], string> = {
  dossier: "/dossier/",
  polity: "/?polity=",
  trail: "/trail/",
  entity: "/entity/",
};

function backlinkHref(item: Backlink): string {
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
</script>

{#if wikiLinks.length > 0 || backlinks.length > 0}
  <aside class="rh-strip" aria-label="Rabbit holes and backlinks">
    {#if wikiLinks.length > 0}
      <div class="rh-block">
        <h2 class="gz-label">Further reading</h2>
        <div class="rh-chips">
          {#each wikiLinks as link (link.url)}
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
    margin-top: 26px;
    padding-top: 18px;
    border-top: 1px solid var(--line);
    display: grid;
    gap: 18px;
  }
  .rh-block h2 {
    margin: 0 0 10px;
  }
  /* A run of italic references, as in a book's further-reading line: no boxes. */
  .rh-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 22px;
  }
  .rh-chip {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
    transition: color 180ms ease, text-decoration-color 180ms ease;
  }
  .rh-chip:hover {
    color: var(--rubric);
    text-decoration-color: var(--rubric);
  }
  .arrow {
    font-family: var(--sans);
    font-size: 11px;
    color: var(--muted);
  }
  .rh-backlinks {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .rh-backlink {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
    text-decoration: none;
  }
  .rh-backlinks li:last-child .rh-backlink {
    border-bottom: none;
    padding-bottom: 0;
  }
  .bl-title {
    font-family: var(--serif);
    font-size: 15px;
    color: var(--ink);
  }
  .rh-backlink:hover .bl-title {
    color: var(--lapis);
  }
  .bl-rel {
    font-family: var(--serif);
    font-style: italic;
    font-size: 13.5px;
    color: var(--muted);
  }
</style>
