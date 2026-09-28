import type { Licence, Source, SourcePin } from "@palimpsest/contracts";
import type { Vault } from "../vault/index";
import type { GetBytesOptions, HttpClient } from "./http";

/**
 * One externally published dataset the build pins: the url, the exact byte length and
 * digest verified on 2026-09-28, and the licence recorded from the publisher's page.
 */
export interface DatasetPin {
  id: string;
  source: Source;
  revision: string;
  url: string;
  bytes: number;
  sha256: string;
  licence: Licence;
  /** Hosts a 3xx may point at; absent when the url answers directly. */
  followRedirectsTo?: readonly string[];
}

type DatasetRegistry = Readonly<Record<string, DatasetPin>>;

/**
 * The four R2 datasets. Ids are `<name>@<version>`; the vault key is the id and the
 * revision is the version, so a re-pin on the same id replaces the pinned bytes.
 */
export const DATASETS: DatasetRegistry = {
  "natural-earth-admin0@v5.1.2": {
    id: "natural-earth-admin0@v5.1.2",
    source: "natural-earth",
    revision: "v5.1.2",
    url: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson",
    bytes: 3_083_490,
    sha256: "3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb",
    licence: "public-domain",
  },
  "cliopatria@v0.2.0": {
    id: "cliopatria@v0.2.0",
    source: "cliopatria",
    revision: "v0.2.0",
    url: "https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.0/cliopatria.geojson.zip",
    bytes: 44_231_317,
    sha256: "d01ae3a20d358cc5d54f69d9d725d390767d9c8759ac89ad6f90c58d106f3370",
    licence: "CC-BY-4.0",
  },
  "glottolog-cldf@v5.3": {
    id: "glottolog-cldf@v5.3",
    source: "glottolog",
    revision: "v5.3",
    url: "https://zenodo.org/api/records/18840967/files/glottolog/glottolog-cldf-v5.3.zip/content",
    bytes: 49_646_070,
    sha256: "d302baaf0da5af98da2798974ddf75d68c28d6ebd80718d9f6c336f3a843f063",
    licence: "CC-BY-4.0",
    // Zenodo answers the api url with a redirect to its file host before serving the bytes.
    followRedirectsTo: ["zenodo.org"],
  },
  "chandler@v2": {
    id: "chandler@v2",
    source: "reba-chandler",
    revision: "v2",
    url: "https://ndownloader.figshare.com/files/5407640",
    bytes: 1_416_656,
    sha256: "5b8df64e46988b216988eef18b46ebc2cba57ecc1adc8a5c2e1e6d5b78068031",
    licence: "CC-BY-4.0",
    // Figshare 302s to a signed, expiring S3 url, so only its host can be known in advance.
    followRedirectsTo: ["s3-eu-west-1.amazonaws.com"],
  },
};

interface FetchedDataset {
  pin: SourcePin;
  bytes: Uint8Array;
}

function digestHex(bytes: Uint8Array): string {
  return new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
}

function redirectOptions(pin: DatasetPin): GetBytesOptions | undefined {
  if (pin.followRedirectsTo === undefined || pin.followRedirectsTo.length === 0) return undefined;
  return { followRedirectsTo: [...pin.followRedirectsTo] };
}

function verifyPin(pin: DatasetPin, bytes: Uint8Array): void {
  if (bytes.length !== pin.bytes) {
    throw new Error(`dataset ${pin.id}: expected ${pin.bytes} bytes, got ${bytes.length}`);
  }
  const found = digestHex(bytes);
  if (found !== pin.sha256) {
    throw new Error(`dataset ${pin.id}: expected sha256 ${pin.sha256}, got ${found}`);
  }
}

/**
 * Return the pinned bytes for a dataset id, downloading only on a vault miss. A download
 * is verified against both the pin's length and digest before anything is stored, so a
 * corrupted or swapped file is refused rather than cached under the pin's trust.
 */
export async function fetchDataset(
  deps: { vault: Vault; http: HttpClient; today: string },
  id: string,
  registry: DatasetRegistry = DATASETS,
): Promise<FetchedDataset> {
  const pin = registry[id];
  if (pin === undefined) throw new Error(`unknown dataset ${id}`);
  const cached = await deps.vault.get(pin.source, pin.id);
  // A vault entry can outlive the pin it was stored under. Serving it after a re-pin would
  // silently hand back the old bytes, so a stale digest or revision forces a refetch.
  if (
    cached.status === "hit" &&
    cached.pin.sha256 === pin.sha256 &&
    cached.pin.revision === pin.revision
  ) {
    return { pin: cached.pin, bytes: cached.bytes };
  }
  const bytes = await deps.http.getBytes(pin.url, redirectOptions(pin));
  verifyPin(pin, bytes);
  const stored = await deps.vault.put(
    {
      source: pin.source,
      key: pin.id,
      revision: pin.revision,
      retrieved: deps.today,
      licence: pin.licence,
    },
    bytes,
  );
  return { pin: stored, bytes };
}
