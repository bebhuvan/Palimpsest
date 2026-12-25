/** Opens a card on a plain click, and leaves new tabs and new windows to the browser. */
export function peekOnClick(slug: string, open: (slug: string) => void) {
  return (ev: MouseEvent) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    open(slug);
  };
}
