<script lang="ts">
  import MomentSidebar from "$lib/MomentSidebar.svelte";
  import type { PlaceMomentSidebar } from "@palimpsest/contracts";
  import sidebarJson from "../../../../../../../fixtures/dream/place-constantinople-1453.json";

  // Byte-level cast: the fixture is the frozen artifact; its Zod validator arrives at ⑤.
  const sidebar = sidebarJson as unknown as PlaceMomentSidebar;
</script>

<svelte:head>
  <title>Constantinople, 29 May 1453 — Palimpsest</title>
  <meta
    name="description"
    content="Constantinople at the fall: 29 May 1453 — the last emperor, the besieger, what changed since 1450, and who was there."
  />
</svelte:head>

<MomentSidebar {sidebar} />
