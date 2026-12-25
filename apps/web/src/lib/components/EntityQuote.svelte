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
    margin: 0;
  }
  .quote blockquote {
    max-width: 27em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-quote);
    font-weight: 350;
    line-height: 1.3;
    letter-spacing: -0.018em;
    text-indent: -0.42em;
    text-wrap: pretty;
  }
  .quote figcaption {
    margin-top: 14px;
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .quote.compact {
    margin: 14px 0 4px;
  }
  .quote.compact blockquote {
    font-size: var(--fs-text);
    font-weight: 400;
    letter-spacing: 0;
    text-indent: 0;
    line-height: 1.5;
  }
  .quote.compact figcaption {
    margin-top: 6px;
    font-size: var(--fs-data);
  }
</style>
