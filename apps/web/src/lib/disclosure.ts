import type { Disclosure, SourcePin } from "@palimpsest/contracts";

/** The disclosure block's sentences and licence attributions (§6.5), deterministic. */
export interface DisclosureText {
  readonly summary: readonly string[];
  readonly licences: readonly string[];
}

export function disclosureText(
  disclosure: Disclosure,
  sources: readonly SourcePin[],
): DisclosureText {
  const summary = [
    "Written with AI assistance from public sources.",
    disclosure.audit === null
      ? `Prose drafted by ${disclosure.writer}. This is a preview: it passed the mechanical ` +
        "checks for names, numbers and repetition, but has not yet been checked sentence by " +
        "sentence by a second model."
      : `Prose drafted by ${disclosure.writer}, checked sentence-by-sentence by ` +
        `${disclosure.audit.auditor} (${disclosure.audit.sentencesAudited} sentences); every name ` +
        "and number was verified against the cited evidence; measured error rate for this batch: " +
        `${disclosure.audit.fusedPer100}/100 sentences.`,
    `Sources: ${sources.map(sourceLine).join("; ")}.`,
  ];
  if (disclosure.translatedFrom.length > 0) {
    summary.push(`Translated from: ${disclosure.translatedFrom.join(", ")}.`);
  }
  summary.push(`Generated ${disclosure.generated}, build ${disclosure.build}.`);
  const licences = disclosure.licences.map(
    (licence) => `${licence.attribution} — ${licence.licence}`,
  );
  return { summary, licences };
}

function sourceLine(pin: SourcePin): string {
  return `${pin.source} ${pin.key} (revision ${pin.revision}, retrieved ${pin.retrieved}, ${pin.licence})`;
}
