<script lang="ts">
  import MomentSidebar from "$lib/MomentSidebar.svelte";
  import type { PlaceMomentSidebar } from "@palimpsest/contracts";
  import sidebarJson from "../../../../../../../fixtures/places/sidebar-constantinople-1453.json";

  // Committed compiled artifact (P2 ⑲): the dream pack's approved prose with the
  // delta strip assembled from the pinned briefing-input joins. The fixtures-check
  // differential recompiles these bytes and holds every non-strip section equal to
  // the frozen dream briefing; this route trusts the same gated bytes.
  const sidebar = sidebarJson as unknown as PlaceMomentSidebar;
</script>

<svelte:head>
  <title>Constantinople, 29 May 1453 — Palimpsest</title>
  <meta
    name="description"
    content="Constantinople at the fall: 29 May 1453 — the last emperor, the besieger, what changed since 1403, and who was there."
  />
</svelte:head>

<MomentSidebar {sidebar} />
