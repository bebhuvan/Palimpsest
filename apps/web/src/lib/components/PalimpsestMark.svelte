<!-- A palimpsest: the older layer still shows through what is written over it. Here the scraped
     underwriting is the world itself (a faint globe), and the new text runs across it, opened by a
     vermilion rubricated initial as in a manuscript. -->
<svg viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="16" r="13" class="ink ghost" />
  <ellipse cx="16" cy="16" rx="5.6" ry="13" class="ink ghost" />
  <path d="M3 16h26" class="ink ghost" />
  <rect x="6.4" y="7.6" width="5" height="5" class="rubric" />
  <path d="M13.6 8.6h12M13.6 11.6h10M6.4 16.6h19.2M6.4 20.6h17M6.4 24.6h10.4" class="ink thin" />
</svg>
<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ink {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
  .thin {
    stroke-width: 1.5;
    stroke-linecap: round;
  }
  .ghost {
    stroke-width: 1;
    opacity: 0.4;
  }
  .rubric {
    fill: var(--rubric);
  }
</style>
