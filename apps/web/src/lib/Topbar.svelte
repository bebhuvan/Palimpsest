<script lang="ts">
  // The page frame's top line: the name home, and the unit's neighbours when they exist.
  let { previous, next }: { previous?: { href: string; label: string }; next?: { href: string; label: string } } =
    $props();
</script>

<header class="topbar">
  <a class="mark" href="/">Atlas <i>of</i> When</a>
  <span class="step">
    {#if previous}<a href={previous.href}>← {previous.label}</a>{/if}
    {#if next}<a href={next.href}>{next.label} →</a>{/if}
  </span>
</header>
