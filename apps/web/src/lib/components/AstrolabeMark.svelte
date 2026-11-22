<!-- The astrolabe: the instrument that joined sky, place and hour, shared from Alexandria to
     Baghdad to Toledo. Limb, offset ecliptic, and the vermilion rule. -->
<svg viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="4.1" r="1.75" class="ink thin" />
  <circle cx="16" cy="17.6" r="11.4" class="ink" />
  <circle cx="16" cy="17.6" r="9.4" class="ink hair" />
  <circle cx="16" cy="15.3" r="6.1" class="ink thin" />
  <path d="M16 6.2v1.6M16 27.4v1.6M4.6 17.6h1.6M25.8 17.6h1.6" class="ink thin" />
  <path d="M7.4 24.6 24.6 10.6" class="rule" />
  <circle cx="16" cy="17.6" r="1.6" class="hub" />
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
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
  }
  .thin {
    stroke-width: 1.2;
  }
  .hair {
    stroke-width: 0.8;
    opacity: 0.6;
  }
  .rule {
    stroke: var(--rubric);
    stroke-width: 1.8;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .hub {
    fill: var(--rubric);
  }
</style>
