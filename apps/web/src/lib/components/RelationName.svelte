<script lang="ts">
interface Props {
  item: { name: string; slug?: string | undefined; wikipediaUrl?: string | undefined };
  onOpen?: ((ev: MouseEvent, slug: string) => void) | undefined;
}

const { item, onOpen }: Props = $props();
</script>

{#if item.slug}{@const slug = item.slug}<a href={`/entity/${slug}`} class="inline-door" onclick={(ev) => onOpen?.(ev, slug)}>{item.name}</a>{:else if item.wikipediaUrl}<a href={item.wikipediaUrl} target="_blank" rel="noopener noreferrer" class="inline-door">{item.name}</a>{:else}{item.name}{/if}
