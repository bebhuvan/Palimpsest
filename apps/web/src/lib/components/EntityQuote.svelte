<script lang="ts">
import type { EntityRecord } from "@palimpsest/schema";

interface Props {
  quote: NonNullable<EntityRecord["primaryQuote"]>;
  compact?: boolean | undefined;
}

const { quote, compact = false }: Props = $props();

const QUOTE_ARCHIVE_LABELS: Record<NonNullable<EntityRecord["primaryQuote"]>["archive"], string> = {
  wikisource: "Wikisource",
  wikiquote: "Wikiquote, attributed",
  "paper-lanterns": "Paper Lanterns",
  akshara: "Project Akshara",
};
</script>

<figure class="quote" class:compact>
  <blockquote>“{quote.text}”</blockquote>
  <figcaption>
    {QUOTE_ARCHIVE_LABELS[quote.archive]} ·
    <a href={quote.sourceUrl} target="_blank" rel="noopener noreferrer" class="gz-quiet-link">
      {quote.sourceTitle}
    </a>
  </figcaption>
</figure>

<style>
  .quote {
    margin: 40px 0;
    padding-left: 26px;
    border-left: 2px solid var(--line-strong);
  }
  .quote blockquote {
    font: var(--type-dek);
    margin: 0;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .quote figcaption {
    margin-top: 10px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .quote.compact {
    margin: 14px 0 4px;
    padding-left: 14px;
  }
  .quote.compact blockquote {
    font-size: var(--fs-text);
    line-height: 1.5;
  }
  .quote.compact figcaption {
    margin-top: 6px;
    font-size: var(--fs-data);
  }
</style>
