<script lang="ts">
  import LensMap from "$lib/LensMap.svelte";
  import type { LensMapSnapshot } from "@palimpsest/contracts";
  import snapshotJson from "../../../../../../../fixtures/dream/crisis-1349.json";

  // Byte-level cast: the fixture is the frozen artifact; its Zod validator arrives at ⑤.
  const snapshot = snapshotJson as unknown as LensMapSnapshot;
</script>

<svelte:head>
  <title>The Crisis lens, 1349 — Palimpsest</title>
  <meta
    name="description"
    content="1349 through the Crisis & catastrophe lens: the Black Death as extent washes at three depths, the year's earthquakes and panics as glyphs — the first lens grammar."
  />
</svelte:head>

<LensMap {snapshot} />
