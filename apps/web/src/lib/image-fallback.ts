/**
 * Svelte action: call `onBrokenImage` when the image inside `node` fails, including one that failed
 * before hydration. Put it on the image's container, not the <img>: server rendering gives an <img>
 * with an action inline onload/onerror recorders, which the CSP blocks.
 */
export function onBroken(node: HTMLElement, onBrokenImage: () => void) {
  const img = node instanceof HTMLImageElement ? node : node.querySelector("img");
  if (!img) return {};
  const handle = () => onBrokenImage();
  if (img.complete && img.naturalWidth === 0 && img.currentSrc) handle();
  img.addEventListener("error", handle);
  return { destroy: () => img.removeEventListener("error", handle) };
}
