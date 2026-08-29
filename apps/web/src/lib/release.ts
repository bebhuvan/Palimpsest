// Client-side release reader (I6): resolves latest.json → release manifest →
// artifact bytes through the shared fail-closed loader in @palimpsest/contracts.
// The browser verifies checksums; it never renders unverified bytes.
import type { YearDossier } from "@palimpsest/contracts";
import { loadRelease, type ReleaseLoader } from "@palimpsest/contracts/release";

async function releaseLoader(): Promise<ReleaseLoader> {
  return {
    fetchObject: async (key) => {
      const response = await fetch(
        `/data/${key}`,
        key === "latest.json" ? { cache: "no-cache" } : { cache: "force-cache" },
      );
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`/data/${key}: HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}

/** Load one year dossier from the published release, checksum-verified. */
export async function loadYearDossier(year: number): Promise<YearDossier> {
  const release = await loadRelease(await releaseLoader());
  const bytes = await release.artifact(`year/${year}.json`);
  return JSON.parse(new TextDecoder().decode(bytes)) as YearDossier;
}
