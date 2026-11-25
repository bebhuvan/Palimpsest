<!-- A P made of the two things the site is about. Its bowl is the world, with one meridian and the
     equator; its stem is the vermilion needle from the timeline, the year being read. Place and
     time, written one over the other. -->
<svg viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="17.5" cy="12" r="8.5" class="ink" />
  <ellipse cx="17.5" cy="12" rx="3.6" ry="8.5" class="ink hair" />
  <path d="M9 12h17" class="ink hair" />
  <path d="M9 2.5v27" class="needle" />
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
  .hair {
    stroke-width: 1;
    opacity: 0.45;
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 2;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
</style>
