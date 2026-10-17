<script lang="ts">
  import Glyph from "./Glyph.svelte";
  import { markOf, type RegisterEntry } from "./records";

  // A chapter's dated events as a ledger: date, a kind mark on a hairline, the name and its role.
  let { entries }: { entries: RegisterEntry[] } = $props();
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ROLES: Partial<Record<NonNullable<RegisterEntry["dateRole"]>, string>> = {
    began: "began",
    ended: "ended",
    died: "died",
    born: "born",
  };
  const when = (entry: RegisterEntry) => {
    const date = entry.date;
    if (date?.month === undefined) return date === undefined ? "" : String(date.year);
    const month = MONTHS[date.month - 1] ?? "";
    return date.day === undefined ? month : `${date.day} ${month}`;
  };
</script>

<div class="row grid seq-row">
  <div class="rail label">Sequence<b>{entries.length} dated events</b></div>
  <div class="main">
    <ol class="ledger">
      {#each entries as entry}
        {@const role = entry.dateRole === undefined ? undefined : ROLES[entry.dateRole]}
        <li>
          <time>{when(entry)}</time><i><Glyph mark={markOf(entry.kind)} /></i><span
            >{entry.heading}{#if role}<small> · {role}</small>{/if}</span
          >
        </li>
      {/each}
    </ol>
  </div>
</div>
