<script lang="ts">
/** The opening of an index page: what it is, in one line of display type and one line of plain words. */
const { title, dek }: { title: string; dek: string } = $props();
</script>

<header>
  <h1>{title}</h1>
  <p>{dek}</p>
</header>

<style>
  h1 {
    margin: 0 0 var(--s-5);
    font: var(--type-display);
  }
  p {
    margin: 0;
    max-width: 32em;
    font: var(--type-dek);
    color: var(--ink-2);
  }
</style>
