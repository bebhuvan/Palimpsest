<script lang="ts">
import type { PointMap } from "@palimpsest/schema";

/** The land round one place, which stands at its middle. */
const { map, label }: { map: PointMap; label: string } = $props();
</script>

<figure>
  <img src={map.src} width={map.w} height={map.h} alt={label} loading="lazy" decoding="async" />
  <i></i>
</figure>

<style>
  figure {
    position: relative;
    margin: 0;
    background: var(--sea);
  }
  img {
    display: block;
    width: 100%;
    height: auto;
  }
  i {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 13px;
    height: 13px;
    margin: -6.5px;
    border: 2px solid #fff;
    border-radius: 50%;
    background: var(--rubric);
  }
</style>
