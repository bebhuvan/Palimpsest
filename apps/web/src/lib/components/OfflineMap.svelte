<script lang="ts">
import type { Snippet } from "svelte";
import { dataUrl, tileOrigin } from "#lib/api.ts";
import { archiveSizes, currentAtlasFiles, removeAtlas, saveAtlas, savedCount } from "#lib/offline-atlas.ts";

interface Props {
  /** True once the Index is opened: nothing is asked of the network before the reader looks. */
  active: boolean;
  /** The section heading, drawn only when the line itself is shown. */
  heading: Snippet;
}

const { active, heading }: Props = $props();

/*
 * One line in the Index: save the whole map to this device so every era opens without a
 * connection. Shown only where the browser can keep files for an installed app.
 */
type State =
  | { kind: "unknown" }
  | { kind: "unsaved"; total: number }
  | { kind: "saving"; total: number; received: number }
  | { kind: "saved"; total: number }
  | { kind: "failed"; total: number };

let state = $state<State>({ kind: "unknown" });
let files: string[] = [];
let controller: AbortController | undefined;
let asked = false;

const supported = typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;

const mb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;

$effect(() => {
  if (!active || asked || !supported) return;
  asked = true;
  void (async () => {
    try {
      files = await currentAtlasFiles(dataUrl("/api/v1/atlas-index.json"), tileOrigin(window.location.origin));
      const [total, saved] = await Promise.all([archiveSizes(files), savedCount(files)]);
      state = saved === files.length ? { kind: "saved", total } : { kind: "unsaved", total };
    } catch (error) {
      // Offline before anything was saved, or the index could not be read: the line stays hidden.
      console.warn("Palimpsest: could not size the offline map", error);
    }
  })();
});

async function save(): Promise<void> {
  if (state.kind !== "unsaved" && state.kind !== "failed") return;
  const total = state.total;
  controller = new AbortController();
  state = { kind: "saving", total, received: 0 };
  // Ask the browser not to clear these files when space runs low; it may still say no.
  void navigator.storage?.persist?.().catch(() => false);
  try {
    await saveAtlas(files, (received) => (state = { kind: "saving", total, received }), controller.signal);
    state = { kind: "saved", total };
  } catch (error) {
    if ((error as Error).name !== "AbortError") console.warn("Palimpsest: the map save stopped", error);
    state = { kind: "failed", total };
  }
}

function stop(): void {
  controller?.abort();
}

async function remove(): Promise<void> {
  if (state.kind !== "saved") return;
  const total = state.total;
  await removeAtlas();
  state = { kind: "unsaved", total };
}
</script>

{#if supported && state.kind !== "unknown"}
  {@render heading()}
  <div class="offline">
    {#if state.kind === "saving"}
      <p class="note" aria-live="polite">
        Saving the map, {mb(state.received)} of {mb(state.total)}…
      </p>
      <progress max={state.total} value={state.received}></progress>
      <button type="button" class="text-link" onclick={stop}>Stop</button>
    {:else if state.kind === "saved"}
      <p class="note">The map is saved on this device. Every era opens without a connection.</p>
      <button type="button" class="text-link" onclick={remove}>Remove it ({mb(state.total)})</button>
    {:else}
      <p class="note">
        {state.kind === "failed"
          ? "The save stopped before it finished. What was saved is kept."
          : `Keep the whole map on this device, so every era opens without a connection.`}
      </p>
      <button type="button" class="text-link" onclick={save}>
        {state.kind === "failed" ? "Try again" : `Save the map (${mb(state.total)})`}
      </button>
    {/if}
  </div>
{/if}

<style>
  .offline {
    display: grid;
    justify-items: start;
    gap: 8px;
  }
  .note {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.45;
    color: var(--ink-2);
  }
  .text-link {
    min-height: var(--touch);
    font-size: var(--fs-ui);
  }
  progress {
    width: 100%;
    max-width: 280px;
    height: 2px;
    border: 0;
    appearance: none;
    background: var(--line);
    accent-color: var(--rubric);
  }
  progress::-webkit-progress-bar {
    background: var(--line);
  }
  progress::-webkit-progress-value {
    background: var(--rubric);
  }
  progress::-moz-progress-bar {
    background: var(--rubric);
  }
</style>
