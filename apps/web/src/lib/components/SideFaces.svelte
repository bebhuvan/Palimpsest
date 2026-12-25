<script lang="ts">
import { peekOnClick } from "#lib/peek.ts";
import Portrait from "./Portrait.svelte";

/** Faces in the column beside the map, three to a row. */
interface Props {
  people: readonly { slug: string; name: string; about: string; picture: string | undefined }[];
  onPeekEntity: (slug: string) => void;
}

const { people, onPeekEntity }: Props = $props();
</script>

<ul>
  {#each people as p (p.slug)}
    <li><Portrait name={p.name} about={p.about} href={`/entity/${p.slug}`} picture={p.picture} onclick={peekOnClick(p.slug, onPeekEntity)} /></li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
