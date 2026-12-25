<script lang="ts">
/** The hours at which one instrument recorded the wave, set out to scale. */
interface Props {
  place: string;
  hours: readonly number[];
}

const { place, hours }: Props = $props();
const last = $derived(hours.at(-1) ?? 1);
</script>

<ol class="passages" aria-label={`Hours after the explosion when the wave crossed ${place}`}>
  {#each hours as hour (hour)}
    <li style:left={`${(hour / last) * 100}%`}><span>{hour}</span></li>
  {/each}
</ol>
<p class="unit">Hours after the explosion</p>

<style>
  .passages {
    position: relative;
    height: 56px;
    margin: var(--s-6) var(--s-5) 0 0;
    padding: 0;
    list-style: none;
    border-bottom: 1px solid currentColor;
  }
  li {
    position: absolute;
    bottom: 0;
    height: 28px;
    border-left: 2px solid currentColor;
  }
  span {
    position: absolute;
    bottom: 32px;
    left: 0;
    transform: translateX(-50%);
    font-size: var(--fs-data);
    font-variant-numeric: tabular-nums;
  }
  .unit {
    margin: var(--s-2) 0 0;
    font-size: var(--fs-data);
  }
</style>
