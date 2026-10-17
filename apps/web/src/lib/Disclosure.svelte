<script lang="ts">
  import type { Disclosure, SourcePin } from "@palimpsest/contracts";
  import { disclosureText } from "./disclosure";

  // How the page was made (I16): the disclosure sentences, then the facts as a ledger.
  let { disclosure, sources }: { disclosure: Disclosure; sources: SourcePin[] } = $props();
  const text = $derived(disclosureText(disclosure, sources));
  // Every source stays on the page (I16); the long list folds away behind its count.
  const sourcesLine = (line: string) => line.startsWith("Sources: ");
  const LANGUAGES: Record<string, string> = { ar: "Arabic", es: "Spanish", zh: "Chinese", fr: "French", de: "German" };
</script>

<footer class="colophon" id="disclosure" aria-label="Disclosure">
  <div class="page">
    <div class="grid">
      <h2 class="rail">How this page was made</h2>
      <div class="main">
        {#each text.summary.filter((line) => !sourcesLine(line)) as line}<p>{line}</p>{/each}
        <details>
          <summary>{sources.length} sources, pinned to their revisions</summary>
          {#each text.summary.filter(sourcesLine) as line}<p>{line}</p>{/each}
        </details>
        {#each text.licences as licence}<p>{licence}</p>{/each}
      </div>
      <dl class="wide">
        <div><dt>Drafted by</dt><dd>{disclosure.writer}</dd></div>
        <div><dt>Audited by</dt><dd>{disclosure.audit?.auditor ?? "Not yet audited"}</dd></div>
        {#if disclosure.audit}
          <div><dt>Sentences audited</dt><dd>{disclosure.audit.sentencesAudited.toLocaleString("en")}</dd></div>
          <div><dt>Fused per 100</dt><dd>{disclosure.audit.fusedPer100}</dd></div>
        {/if}
        <div>
          <dt>Translated from</dt>
          <dd>{disclosure.translatedFrom.map((lang) => LANGUAGES[lang] ?? lang).join(", ") || "Nothing"}</dd>
        </div>
        <div><dt>Sources pinned</dt><dd>{sources.length}</dd></div>
        <div><dt>Generated</dt><dd>{disclosure.generated}</dd></div>
        <div><dt>Build</dt><dd>{disclosure.build}</dd></div>
      </dl>
    </div>
  </div>
</footer>
