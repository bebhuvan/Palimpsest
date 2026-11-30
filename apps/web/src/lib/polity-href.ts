/** A realm's own page; `/polity?slug=` is the old form and redirects here. */
export function polityHref(slug: string): string {
  return `/polity/${encodeURIComponent(slug)}`;
}
