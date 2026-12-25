<script lang="ts">
import type { Year } from "@palimpsest/schema";
import { placeOnLine } from "#lib/time-bar.ts";

/** How long something lasted, set against all of time, with the year being read marked in red. */
interface Props {
  from: Year;
  to: Year;
  year: Year;
  color: string;
}

const { from, to, year, color }: Props = $props();
const at = (y: Year) => placeOnLine(y) * 100;
</script>

<span aria-hidden="true"><i style:left={`${at(from)}%`} style:width={`${Math.max(0.8, at(to) - at(from))}%`} style:background={color}></i><u style:left={`${at(year)}%`}></u></span>

<style>
  span {
    position: relative;
    display: block;
    height: 5px;
    margin-top: 9px;
    background: var(--field);
  }
  i {
    position: absolute;
    inset-block: 0;
  }
  u {
    position: absolute;
    inset-block: -4px;
    width: 2px;
    margin-left: -1px;
    background: var(--rubric);
  }
</style>
