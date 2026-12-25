<!-- The installed app's two quiet notes, printed like an errata slip across the top of the page:
     "a new edition is ready" when a deploy has been fetched in the background, and, only after a
     reader has come back and stayed a while, an invitation to keep the atlas on their device.
     Also registers the service worker and keeps the browser's bar colour in step with the
     reader's own choice of light or dark pages. -->
<script lang="ts">
import { dev } from "$app/env";
import { onMount } from "svelte";
import Icon from "./Icon.svelte";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const VISITS_KEY = "palimpsest-visits";
const VISIT_COUNTED_KEY = "palimpsest-visit-counted";
const INSTALL_DISMISSED_KEY = "palimpsest-install-dismissed";
// A second visit and half a minute's reading, or one long first visit, before the atlas asks.
const RETURN_DELAY_MS = 30_000;
const FIRST_VISIT_DELAY_MS = 180_000;
const BAR_COLOUR = { light: "#ffffff", dark: "#0b1322" } as const;

let waiting = $state<ServiceWorker | null>(null);
let installEvent = $state<InstallPromptEvent | null>(null);
let iosHint = $state(false);
let engaged = $state(false);
let installDismissed = $state(true);

const notice = $derived(
  waiting ? "update" : engaged && !installDismissed && (installEvent || iosHint) ? "install" : null,
);

/** Named, not handed over: with storage blocked, even reaching for it throws. */
type StoreName = "localStorage" | "sessionStorage";

function readStore(store: StoreName, key: string): string | null {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

function writeStore(store: StoreName, key: string, value: string): void {
  try {
    window[store].setItem(key, value);
  } catch {
    // Storage blocked (private window): the note may ask again next time, which is harmless.
  }
}

/** Counts this visit once per browser session and returns how many visits there have been. */
function countVisit(): number {
  const previous = Number(readStore("localStorage", VISITS_KEY)) || 0;
  if (readStore("sessionStorage", VISIT_COUNTED_KEY)) return previous;
  writeStore("sessionStorage", VISIT_COUNTED_KEY, "1");
  writeStore("localStorage", VISITS_KEY, String(previous + 1));
  return previous + 1;
}

function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || matchMedia("(display-mode: standalone)").matches;
}

function isIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1)
  );
}

/** The bar colour follows the reader's light/dark choice when they have made one. */
function syncBarColour(metas: HTMLMetaElement[], original: string[]): void {
  const theme = document.documentElement.dataset.theme;
  metas.forEach((meta, i) => {
    meta.content = theme === "light" || theme === "dark" ? BAR_COLOUR[theme] : (original[i] ?? "");
  });
}

async function registerWorker(): Promise<void> {
  const registration = await navigator.serviceWorker.register("/service-worker.js");
  // The first install has no page to replace, so only a later edition is offered.
  const offer = (worker: ServiceWorker | null) => {
    if (worker && navigator.serviceWorker.controller) waiting = worker;
  };
  offer(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") offer(worker);
    });
  });
  // An installed app can stay open for days, so look for a new edition whenever it returns.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void registration.update().catch(() => undefined);
  });
}

let swapping = false;

function reloadIntoNewEdition() {
  if (!waiting) return;
  swapping = true;
  // Another tab may already have swapped this edition in, so no controllerchange will come here.
  if (waiting.state === "activated" || waiting.state === "redundant") {
    location.reload();
    return;
  }
  waiting.postMessage({ type: "SKIP_WAITING" });
}

function dismissInstall() {
  installDismissed = true;
  writeStore("localStorage", INSTALL_DISMISSED_KEY, new Date().toISOString());
}

async function install() {
  const event = installEvent;
  installEvent = null;
  if (!event) return;
  await event.prompt();
  await event.userChoice;
  dismissInstall();
}

onMount(() => {
  const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  const original = metas.map((meta) => meta.content);
  syncBarColour(metas, original);
  const themeWatch = new MutationObserver(() => syncBarColour(metas, original));
  themeWatch.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  const onControllerChange = () => {
    if (swapping) location.reload();
    // Swapped in from another tab: the next page this tab opens is already the new edition.
    else waiting = null;
  };
  if ("serviceWorker" in navigator && !dev) {
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    registerWorker().catch((error) => console.warn("Palimpsest: offline reading unavailable", error));
  }

  const onInstallPrompt = (event: Event) => {
    event.preventDefault();
    installEvent = event as InstallPromptEvent;
  };
  const onInstalled = () => {
    installEvent = null;
    dismissInstall();
  };
  window.addEventListener("beforeinstallprompt", onInstallPrompt);
  window.addEventListener("appinstalled", onInstalled);

  let timer: ReturnType<typeof setTimeout> | undefined;
  if (!isStandalone()) {
    installDismissed = readStore("localStorage", INSTALL_DISMISSED_KEY) !== null;
    iosHint = isIos();
    const visits = countVisit();
    timer = setTimeout(
      () => {
        engaged = true;
      },
      visits >= 2 ? RETURN_DELAY_MS : FIRST_VISIT_DELAY_MS,
    );
  }

  return () => {
    themeWatch.disconnect();
    clearTimeout(timer);
    window.removeEventListener("beforeinstallprompt", onInstallPrompt);
    window.removeEventListener("appinstalled", onInstalled);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    }
  };
});
</script>

{#if notice}
  <aside class="app-notice" role="status" aria-label={notice === "update" ? "New edition" : "Keep the atlas"}>
    {#if notice === "update"}
      <p>A new edition of the atlas is ready.</p>
      <div class="acts">
        <button type="button" class="gz-action primary" onclick={reloadIntoNewEdition}>Reload</button>
        <button type="button" class="gz-action" onclick={() => (waiting = null)}>Later</button>
      </div>
    {:else if installEvent}
      <p>Keep Palimpsest on this device. It opens like an app and remembers the pages you have read.</p>
      <div class="acts">
        <button type="button" class="gz-action primary" onclick={install}>Install</button>
        <button type="button" class="gz-action" onclick={dismissInstall}>Not now</button>
      </div>
    {:else}
      <p>
        Keep Palimpsest on your Home Screen: tap <span class="share" aria-hidden="true"
          ><Icon name="share" size={17} /></span
        >Share, then Add to Home Screen.
      </p>
      <div class="acts">
        <button type="button" class="gz-action" onclick={dismissInstall}>Not now</button>
      </div>
    {/if}
  </aside>
{/if}

<style>
  .app-notice {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1000;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0 28px;
    padding: env(safe-area-inset-top) calc(20px + env(safe-area-inset-right)) 0
      calc(20px + env(safe-area-inset-left));
    background: var(--paper);
    border-bottom: 1px solid var(--line-strong);
    animation: slip-in 260ms ease-out;
  }
  p {
    margin: 0;
    padding: 10px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.4;
    color: var(--ink-2);
    text-align: center;
  }
  .share {
    display: inline-block;
    vertical-align: -3px;
    margin: 0 3px;
    color: var(--ink);
  }
  .acts {
    display: flex;
    gap: 24px;
  }
  @keyframes slip-in {
    from {
      transform: translateY(-100%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .app-notice {
      animation: none;
    }
  }
  @media (min-width: 861px) {
    p {
      padding: 0;
    }
  }
</style>
