/** The pinned Parsoid HTML of a Wikipedia article saved by the source fetchers. */
export async function loadHtml(name: string): Promise<string> {
  const file = Bun.file(new URL(`../../fixtures/wikipedia/${name}`, import.meta.url));
  const page = (await file.json()) as { html: string };
  return page.html;
}
