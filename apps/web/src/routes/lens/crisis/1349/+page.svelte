<script lang="ts">
  import LensMap from "$lib/LensMap.svelte";
  import type { LensMapSnapshot } from "@palimpsest/contracts";
  import snapshotJson from "../../../../../../../fixtures/dream/crisis-1349.json";

  // The fixture is a frozen artifact: its bytes are parsed against the LensMapSnapshot
  // schema by the dream gate (pipeline/test) in CI; this route trusts the same bytes.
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
