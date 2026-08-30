<script lang="ts">
  import "../app.css";

  let { children } = $props();

  // Search (P1 ⑮): one affordance on every page. The overlay is code-split and
  // imported on first open; the index itself is fetched then, checksum-verified
  // (I6), and never rides in the app shell (I9).
  let open = $state(false);
  let chunkFailed = $state(false);
  let Overlay: typeof import("$lib/SearchOverlay.svelte").default | null = $state(null);

  async function show(): Promise<void> {
    if (open) return;
    open = true;
    chunkFailed = false;
    if (!Overlay) {
      try {
        Overlay = (await import("$lib/SearchOverlay.svelte")).default;
      } catch {
        // The overlay chunk could not load: close again and say so — search
        // must fail honestly, never silently (I6).
        open = false;
        chunkFailed = true;
      }
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key !== "/" || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const el = event.target as HTMLElement | null;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
    event.preventDefault();
    void show();
  }
</script>

<svelte:window onkeydown={onkeydown} />

{@render children()}

<button type="button" class="search-affordance" onclick={() => void show()}>
  Search <kbd>/</kbd>
</button>

{#if chunkFailed}
  <p class="search-chunk-failed" role="status">
    Search could not load — <button type="button" class="retry" onclick={() => void show()}>retry</button>
  </p>
{/if}

{#if open && Overlay}
  <Overlay onclose={() => (open = false)} />
{/if}

<style>
  .search-chunk-failed {
    position: fixed;
    top: 3rem;
    right: 0.75rem;
    z-index: 2;
    margin: 0;
    padding: 0.3rem 0.6rem;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 0.75rem;
    color: #8a4a3f;
    background: rgba(250, 248, 244, 0.96);
    border: 1px solid #b9b2a4;
  }
  .retry {
    border: none;
    background: none;
    font: inherit;
    color: #274c43;
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
  }
  .search-affordance {
    position: fixed;
    top: 0.75rem;
    right: 0.75rem;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.3rem 0.65rem;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 0.78rem;
    letter-spacing: 0.04em;
    color: #5b5b56;
    background: rgba(250, 248, 244, 0.96);
    border: 1px solid #b9b2a4;
    cursor: pointer;
  }
  .search-affordance:hover {
    color: #1a1712;
  }
  kbd {
    font-family: inherit;
    font-size: 0.68rem;
    border: 1px solid #d5cec0;
    padding: 0 0.3rem;
    color: #8a7f6d;
  }
</style>
