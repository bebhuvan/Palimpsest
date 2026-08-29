// Wikitext → readable evidence text. Deterministic, build-time only: the
// packet a cell is gated against must be exactly the bytes the model saw,
// so the normalization is plain string surgery — no HTML parsing, no
// inference. Templates, comments, refs, links and markup are stripped;
// prose and numbers are kept.

function replaceUntilStable(text: string, pattern: RegExp, replacement: string): string {
  let previous = text;
  let next = text.replace(pattern, replacement);
  while (next !== previous) {
    previous = next;
    next = next.replace(pattern, replacement);
  }
  return next;
}

export function evidenceFromWikitext(wikitext: string): string {
  let text = wikitext;
  text = text.replace(/<!--[\s\S]*?-->/g, " ");
  // References before templates: <ref> bodies may contain templates.
  text = text.replace(/<ref[^>]*\/>/gi, " ");
  text = text.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, " ");
  // Nested templates: collapse innermost-first until none remain.
  text = replaceUntilStable(text, /\{\{[^{}]*\}\}/g, " ");
  // Wiki links: [[target|label]] → label, [[target]] → target.
  text = text.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "$2");
  text = text.replace(/\[\[([^\]]+)\]\]/g, "$1");
  // External links: [https://… label] → label, bare [https://…] → gone.
  text = text.replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, "$1");
  text = text.replace(/\[https?:\/\/\S+\]/g, " ");
  // Remaining tags, bold/italic marks, table syntax.
  text = text.replace(/<\/?[a-z][^>]*>/gi, " ");
  text = text.replace(/'{2,5}/g, "");
  text = text.replace(/^\{\|[\s\S]*?\|\}$/gm, " ");
  // Collapse whitespace, drop empty lines.
  text = text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
  return text;
}
