<script lang="ts">
  import type { GroundRow, GroundSeat } from "@palimpsest/contracts";
  import { GROUND_RADIUS_KM, rankSeats } from "$lib/ground";
  import { loadGroundIndex } from "$lib/release";

  // Who walked this ground (P4 ㉘ §5.4): geolocate in the browser, rank the
  // committed seats by distance, and open the nearest ground's joined evidence
  // — the people the joins tie to it and the events pinned to it, time-ordered.
  // Every byte comes through the checksum-verified release chain (I6); the
  // coordinates never leave the page. Lives on /map (owner decision 2026-09-20):
  // the map runtime is where "layers under your feet" belongs, and it can fly
  // the camera to the ground it names.

  let {
    onclose,
    onplace,
  }: { onclose: () => void; onplace?: (seat: GroundSeat) => void } = $props();

  /** How many evidence rows the panel lists before the honest "more" line. */
  const ROWS_SHOWN = 12;

  let phase = $state<"idle" | "locating" | "result">("idle");
  let primary = $state<{ seat: GroundSeat; km: number } | null>(null);
  let others = $state<Array<{ seat: GroundSeat; km: number }>>([]);
  let beyond = $state(false);
  let fallback = $state<string | null>(null);

  const kmText = (km: number): string => `${Math.round(km)} km`;
  const yearName = (year: number): string => (year < 0 ? `${Math.abs(year)} BC` : String(year));

  function locate(): void {
    fallback = null;
    if (!("geolocation" in navigator)) {
      phase = "result";
      fallback = "This browser cannot report a location.";
      return;
    }
    phase = "locating";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void (async () => {
          try {
            const ground = await loadGroundIndex();
            const ranked = rankSeats(ground.seats, {
              lon: position.coords.longitude,
              lat: position.coords.latitude,
            });
            // The nearest seat is always shown (the honest fallback); the rest
            // of the radius rides beside it as links.
            const pool = ranked.within.length > 0 ? ranked.within : ranked.nearest ? [ranked.nearest] : [];
            primary = pool[0] ?? null;
            others = pool.slice(1);
            beyond = ranked.within.length === 0;
            phase = "result";
            if (!primary) {
              fallback = "The archive seats no ground at all — nothing to show rather than something guessed.";
            } else {
              onplace?.(primary.seat);
            }
          } catch (err) {
            phase = "result";
            fallback = `The ground index failed its integrity check: ${err instanceof Error ? err.message : String(err)}`;
          }
        })();
      },
      (err) => {
        phase = "result";
        fallback =
          err.code === err.PERMISSION_DENIED
            ? "You declined the location request — nothing was read."
            : "The browser could not fix a location.";
      },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  const shownRows = (rows: GroundRow[]): GroundRow[] => rows.slice(0, ROWS_SHOWN);
</script>

<!--
  The ground panel: the §5.4 "who walked this ground" surface, opened from the
  map. The evidence is pinned to seated cities, never to the visitor's street —
  the copy says so, and the rows carry their own dated joins (I1).
-->
<aside class="panel" aria-label="Who walked this ground">
  <button type="button" class="close" aria-label="Close" onclick={onclose}>×</button>
  <p class="kicker">Who walked this ground</p>
  {#if phase === "idle"}
    <p class="intro">
      The archive pins its evidence to its seated places, not to every street. Share your
      location and it will open the nearest ground it knows — within {GROUND_RADIUS_KM} km.
    </p>
    <button type="button" class="locate" onclick={locate}>Use my location</button>
    <p class="privacy">Your coordinates stay in this page; no Palimpsest server receives them.</p>
  {:else if phase === "locating"}
    <p class="intro" role="status">Asking the browser where you stand…</p>
  {:else if fallback}
    <p class="intro" role="status">{fallback}</p>
  {:else if primary}
    <h2><a href={primary.seat.href}>{primary.seat.name}</a></h2>
    <p class="span">
      {kmText(primary.km)} away{beyond ? " — the nearest ground this archive seats" : ""} · seated
      at {yearName(primary.seat.moment)}
    </p>
    {#if primary.seat.evidence.length === 0}
      <p class="intro">Seated, but no people or events are pinned here yet — an honest gap.</p>
    {:else}
      <ul>
        {#each shownRows(primary.seat.evidence) as row, i (i)}
          <li>
            <span class="kind">{row.kind}</span>
            {#if row.door}
              <a class="door" href={`/record/${row.door}`}>{row.name}</a>
            {:else}
              {row.name}
            {/if}
            <span class="line">{row.line}</span>
          </li>
        {/each}
      </ul>
      {#if primary.seat.evidence.length > ROWS_SHOWN}
        <p class="more">
          and {primary.seat.evidence.length - ROWS_SHOWN} more rows the archive holds for this
          ground.
        </p>
      {/if}
    {/if}
    {#if others.length > 0}
      <h3>Also within {GROUND_RADIUS_KM} km</h3>
      <p class="others">
        {#each others as other, i (i)}<span class="other"><a href={other.seat.href}
              >{other.seat.name}</a
            > · {kmText(other.km)}</span>{/each}
      </p>
    {/if}
    <p class="privacy">Evidence is pinned to the seated city, not to your street.</p>
  {/if}
</aside>

<style>
  .panel {
    position: absolute;
    top: 0.75rem;
    left: 0.75rem;
    bottom: 0.75rem;
    width: min(20rem, calc(100% - 1.5rem));
    overflow-y: auto;
    background: rgba(250, 248, 244, 0.96);
    border: 1px solid #b9b2a4;
    padding: 1rem 1.1rem 1.25rem;
    font-family: Georgia, "Times New Roman", serif;
    color: #1a1712;
    line-height: 1.5;
    z-index: 3;
  }
  .close {
    position: absolute;
    top: 0.4rem;
    right: 0.4rem;
    border: none;
    background: none;
    font-size: 1.3rem;
    line-height: 1;
    color: #5b5b56;
    cursor: pointer;
    padding: 0.2rem 0.45rem;
  }
  .close:hover {
    color: #1a1712;
  }
  .kicker {
    text-transform: uppercase;
    letter-spacing: 0.16em;
    font-size: 0.68rem;
    color: #8a7f6d;
    margin: 0 0 0.75rem;
    padding-right: 1.6rem;
  }
  .intro {
    margin: 0 0 0.75rem;
  }
  .locate {
    font-family: inherit;
    font-size: 0.9rem;
    color: #f7f4ed;
    background: #274c43;
    border: 1px solid #274c43;
    padding: 0.4rem 0.9rem;
    cursor: pointer;
  }
  .locate:hover {
    background: #1f3d36;
  }
  h2 {
    font-size: 1.3rem;
    font-weight: normal;
    margin: 0 0 0.25rem;
  }
  h3 {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: #8a7f6d;
    font-weight: normal;
    margin: 1rem 0 0.35rem;
  }
  .span {
    margin: 0 0 0.75rem;
    color: #6d655a;
    font-size: 0.88rem;
  }
  ul {
    padding-left: 1rem;
    margin: 0;
  }
  li {
    margin: 0 0 0.6rem;
  }
  .kind {
    text-transform: uppercase;
    letter-spacing: 0.12em;
    font-size: 0.6rem;
    color: #8a7f6d;
    margin-right: 0.3rem;
  }
  .line {
    display: block;
    color: #4a443a;
    font-size: 0.92rem;
  }
  .door {
    color: #274c43;
    text-decoration-color: #9db8b0;
  }
  .more,
  .others {
    margin: 0.25rem 0 0;
    font-size: 0.88rem;
    color: #6d655a;
  }
  .others a {
    color: #274c43;
    text-decoration-color: #9db8b0;
  }
  .other + .other::before {
    content: ", ";
  }
  .privacy {
    margin: 1rem 0 0;
    padding-top: 0.6rem;
    border-top: 1px solid #e3ddd0;
    font-size: 0.8rem;
    color: #8a7f6d;
  }
</style>
