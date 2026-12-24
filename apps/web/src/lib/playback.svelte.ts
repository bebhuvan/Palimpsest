import { SLIDER_MAX, warpedSliderToYear, type Year, yearToWarpedSlider } from "@palimpsest/schema";
import type { ChronicleEntry } from "./lens-chronicle.ts";
import { FIRST_YEAR, LAST_YEAR } from "./time-bar.ts";

const TICK_MS = 80;
/** The years between two stops run for this long, however many they are. */
const TRAVEL_MS: [number, number] = [900, 1800];
const MS_PER_UNIT = 45;
/** Long enough at a stop to read its name and its line without hurrying. */
const readingMs = (e: ChronicleEntry) =>
  Math.min(8000, 2400 + 32 * (e.item.title.length + e.item.line.length));

interface Host {
  year: () => Year;
  /** The journey's stops, asked for at each departure so a new lens or place takes effect at once. */
  stops: () => readonly ChronicleEntry[];
  setYear: (year: Year) => void;
  onPause: () => void;
}

/**
 * The play button. The years run on to the next thing that happened, the globe turns to where it
 * was, and time waits there while the reader reads it.
 */
export class Playback {
  playing = $state(false);
  /** Where the globe is turning, or has turned; null before the first stop. */
  heading = $state.raw<ChronicleEntry | null>(null);
  /** True while time waits at `heading`. */
  arrived = $state(false);
  /** The stops made on this journey, the latest first. */
  passed = $state.raw<readonly ChronicleEntry[]>([]);

  #host: Host;
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor(host: Host) {
    this.#host = host;
  }

  start() {
    if (this.playing) return;
    this.passed = [];
    this.heading = null;
    if (!this.#next()) this.#host.setYear(FIRST_YEAR as Year);
    this.playing = true;
    this.#depart();
  }

  /** `quiet` when whatever stopped it keeps the page's address itself. */
  pause(quiet = false) {
    if (!this.playing) return;
    clearTimeout(this.#timer);
    this.playing = false;
    this.arrived = false;
    this.heading = null;
    if (!quiet) this.#host.onPause();
  }

  #next() {
    const year = this.#host.year();
    const seen = new Set(this.passed.map((e) => e.item.id));
    return (
      this.#host
        .stops()
        .find((s) => s.year > year || (s.year === year && this.heading && !seen.has(s.item.id))) ??
      null
    );
  }

  #depart() {
    const stop = this.#next();
    this.arrived = false;
    if (stop) this.heading = stop;
    const goal = stop?.year ?? (LAST_YEAR as Year);
    this.#travel(goal, () => {
      if (!stop) {
        this.pause();
        return;
      }
      this.arrived = true;
      this.passed = [stop, ...this.passed];
      this.#timer = setTimeout(() => this.#depart(), readingMs(stop));
    });
  }

  #travel(goal: Year, done: () => void) {
    const from = yearToWarpedSlider(this.#host.year());
    const distance = Math.min(SLIDER_MAX, yearToWarpedSlider(goal)) - from;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = Math.max(TRAVEL_MS[0], Math.min(TRAVEL_MS[1], distance * MS_PER_UNIT));
    const ticks = still ? 1 : Math.round(ms / TICK_MS);
    let tick = 0;
    const step = () => {
      tick += 1;
      if (tick >= ticks) {
        this.#host.setYear(goal);
        done();
        return;
      }
      this.#host.setYear(warpedSliderToYear(from + (distance * tick) / ticks));
      this.#timer = setTimeout(step, TICK_MS);
    };
    this.#timer = setTimeout(step, TICK_MS);
  }
}
