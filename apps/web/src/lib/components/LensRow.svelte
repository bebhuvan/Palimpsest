<script lang="ts">
import { MAP_LENSES, type MapLens } from "@palimpsest/schema";
import { LENS_NAME } from "#lib/glaze.ts";
import LensIcon from "./LensIcon.svelte";

/** The six ways of looking at the same year, at the head of the column beside the map. */
interface Props {
  lens: MapLens;
  onSelect: (lens: MapLens) => void;
}

const { lens, onSelect }: Props = $props();
</script>

<fieldset>
  <legend class="visually-hidden">What to look at</legend>
  {#each MAP_LENSES as l (l)}
    <label title={LENS_NAME[l]}>
      <input type="radio" name="lens" value={l} checked={l === lens} onchange={() => onSelect(l)} />
      <span><LensIcon lens={l} size={26} /></span>
      <span class="visually-hidden">{LENS_NAME[l]}</span>
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    display: flex;
    justify-content: space-between;
    margin: 0;
    padding: 0;
    border: 0;
  }
  label {
    position: relative;
    cursor: pointer;
  }
  input {
    position: absolute;
    opacity: 0;
  }
  input + span {
    display: grid;
    place-items: center;
    width: var(--touch);
    height: 52px;
    color: var(--muted);
    border-bottom: 2px solid transparent;
    transition: color var(--t-base) var(--ease);
  }
  input + span:hover,
  input:checked + span {
    color: var(--ink);
  }
  input:checked + span {
    border-color: var(--rubric);
  }
  input:focus-visible + span {
    outline: 2px solid var(--focus-ring);
    outline-offset: -2px;
  }
</style>
