import { type Coords, type OpeningMaps, washOf } from "@palimpsest/schema";
import {
  type GeoProjection,
  geoArea,
  geoDistance,
  geoInterpolate,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { type Coast, loadCoast } from "./coast.ts";
import { type Frame, frameOf } from "./home.ts";
import { type PlasterPen, plasterPen } from "./plaster-pen.ts";

type Rgb = readonly [number, number, number];
export interface Tones {
  sea: string;
  deep: string;
  night: boolean;
}

const numbers = (colour: string): Rgb => {
  const [r = 0, g = 0, b = 0] = (colour.match(/\d+/g) ?? []).map((v) => Number(v) / 255);
  return [r, g, b];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;
const setOff = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** For a flight that is turned aside: starting gently each time, a globe led quickly along never moves. */
const carryOn = (t: number) => 1 - (1 - t) ** 3;

const NIGHT = { sea: [0.075, 0.08, 0.095], deep: [0.42, 0.45, 0.5] } as const satisfies Record<
  string,
  Rgb
>;
const RUBRIC = "#e5402a";
const FLIGHT_MS = 1300;
const COLOUR_MS = 500;

type Realm = OpeningMaps["realms"][string];
interface Shape {
  type: "MultiPolygon";
  coordinates: Coords[][][];
}

/** A ring wound the wrong way round is, to a globe, the whole world but the realm. */
function wound(land: Realm["land"]): Shape {
  const coordinates = land.map((polygon) =>
    geoArea({ type: "Polygon", coordinates: polygon }) > 2 * Math.PI
      ? polygon.map((ring) => ring.toReversed())
      : polygon,
  );
  return { type: "MultiPolygon", coordinates };
}

export interface Point {
  at: Coords;
  index: number;
}

/**
 * The home page's globe: plaster relief on a coloured sea, turned by hand or flown to a place. Three
 * sheets lie on each other: the plaster, the realm's wash multiplied into it, and the pins.
 * Without WebGL, and until the relief has come, the land is drawn as a flat white outline.
 */
export class PlasterGlobe {
  private readonly pens: { wash: CanvasRenderingContext2D; pins: CanvasRenderingContext2D };
  private readonly plaster: PlasterPen | null;
  private readonly proj: GeoProjection = geoOrthographic().clipAngle(90).precision(0.4);
  private coast: Coast | null = null;
  private size = { w: 0, h: 0, dpr: 1 };
  private frame: Frame = { r: 0, x: 0, y: 0 };
  private middle: Coords = [20, 20];
  private sea: Rgb = [1, 1, 1];
  private deep: Rgb = [0, 0, 0];
  private night = false;
  private realm: { shape: Shape; wash: number } | null = null;
  private points: readonly Point[] = [];
  private here = -1;
  private seen: { x: number; y: number; index: number }[] = [];
  private asked = 0;
  private flight = 0;
  private flying = false;
  private colouring = 0;
  private gone = false;

  constructor(
    private readonly sheets: Record<"plaster" | "wash" | "pins", HTMLCanvasElement>,
    pictures: OpeningMaps["globe"],
  ) {
    const wash = sheets.wash.getContext("2d");
    const pins = sheets.pins.getContext("2d");
    if (!wash || !pins) throw new Error("This browser cannot draw the globe");
    this.pens = { wash, pins };
    this.plaster = plasterPen(sheets.plaster, pictures, () => this.draw());
    void loadCoast().then((coast) => {
      this.coast = coast;
      this.draw();
    });
  }

  resize(w: number, h: number, phone: boolean): void {
    if (w === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.size = { w, h, dpr };
    this.frame = frameOf(w, h, phone);
    for (const sheet of Object.values(this.sheets)) {
      sheet.width = Math.round(w * dpr);
      sheet.height = Math.round(h * dpr);
    }
    this.drawNow();
  }

  setPoints(points: readonly Point[]): void {
    this.points = points;
  }

  setRealm(realm: Realm | undefined): void {
    this.realm = realm ? { shape: wound(realm.land), wash: realm.wash } : null;
    this.draw();
  }

  /** The story now open: its colour comes in and the globe turns to it, or stands there at once. */
  show(index: number, at: Coords, tones: Tones, still: boolean): void {
    this.here = index;
    this.night = tones.night;
    this.colourTo(numbers(tones.sea), numbers(tones.deep), still);
    this.flyTo([at[0], Math.max(-62, Math.min(62, at[1])) * 0.8], still);
  }

  /** Opens a little to one side, so that the first thing the globe does is come round. */
  startAside(at: Coords): void {
    this.middle = [at[0] - 28, at[1] * 0.8];
  }

  private colourTo(sea: Rgb, deep: Rgb, still: boolean): void {
    const [from, fromDeep, started] = [this.sea, this.deep, performance.now()];
    const mine = ++this.colouring;
    const step = (now: number) => {
      if (mine !== this.colouring || this.gone) return;
      const t = still ? 1 : Math.max(0, Math.min(1, (now - started) / COLOUR_MS));
      this.sea = mix(from, sea, t);
      this.deep = mix(fromDeep, deep, t);
      this.draw();
      if (t < 1) requestAnimationFrame(step);
    };
    step(started);
  }

  private flyTo(at: Coords, still: boolean): void {
    const way = geoInterpolate(this.middle, at);
    const ease = this.flying ? carryOn : setOff;
    this.flying = true;
    const started = performance.now();
    const mine = ++this.flight;
    const step = (now: number) => {
      if (mine !== this.flight || this.gone) return;
      const t = still ? 1 : Math.max(0, Math.min(1, (now - started) / FLIGHT_MS));
      this.middle = t === 1 ? at : way(ease(t));
      this.drawNow();
      if (t < 1) requestAnimationFrame(step);
      else this.flying = false;
    };
    step(started);
  }

  /** Turned by hand, by this many pixels. */
  turnBy(dx: number, dy: number): void {
    this.flight += 1;
    this.flying = false;
    const k = 180 / Math.PI / this.frame.r;
    const lon = ((this.middle[0] - dx * k + 540) % 360) - 180;
    this.middle = [lon, Math.max(-80, Math.min(80, this.middle[1] + dy * k))];
    this.draw();
  }

  /** The story whose point lies under the pointer, or -1. */
  pick(x: number, y: number, reach: number): number {
    let [index, near] = [-1, reach];
    for (const p of this.seen) {
      const off = Math.hypot(p.x - x, p.y - y);
      if (off < near) [index, near] = [p.index, off];
    }
    return index;
  }

  destroy(): void {
    this.gone = true;
    cancelAnimationFrame(this.asked);
    this.plaster?.destroy();
  }

  private draw(): void {
    if (this.gone) return;
    this.asked ||= requestAnimationFrame(() => this.drawNow());
  }

  private drawNow(): void {
    cancelAnimationFrame(this.asked);
    this.asked = 0;
    if (this.gone || this.size.w === 0) return;
    const { r, x, y } = this.frame;
    this.proj.rotate([-this.middle[0], -this.middle[1]]).scale(r).translate([x, y]);
    const sea = this.night ? NIGHT.sea : this.sea;
    const deep = this.night ? NIGHT.deep : this.deep;
    const drawn = this.plaster?.draw({
      frame: this.frame,
      middle: this.middle,
      dpr: this.size.dpr,
      sea,
      deep,
      night: this.night,
    });
    const { wash, pins } = this.pens;
    for (const pen of [wash, pins]) {
      pen.setTransform(this.size.dpr, 0, 0, this.size.dpr, 0, 0);
      pen.clearRect(0, 0, this.size.w, this.size.h);
      pen.lineJoin = "round";
    }
    if (!drawn) this.drawFlat(pins, sea, deep);
    this.drawRealm(wash, pins);
    this.drawPins(pins);
  }

  private drawFlat(pen: CanvasRenderingContext2D, sea: Rgb, deep: Rgb): void {
    const { r, x, y } = this.frame;
    pen.beginPath();
    pen.arc(x, y, r, 0, 2 * Math.PI);
    pen.fillStyle = css(sea);
    pen.fill();
    pen.strokeStyle = css(deep);
    pen.lineWidth = 1;
    pen.stroke();
    if (!this.coast) return;
    pen.beginPath();
    geoPath(this.proj, pen)(this.coast);
    pen.fillStyle = this.night ? "#2b2e35" : "#fbfbfb";
    pen.fill();
  }

  private drawRealm(wash: CanvasRenderingContext2D, pins: CanvasRenderingContext2D): void {
    if (!this.realm) return;
    const path = new Path2D(geoPath(this.proj)(this.realm.shape) ?? "");
    const { pale, rich } = washOf(this.realm.wash);
    wash.save();
    wash.fillStyle = pale;
    wash.fill(path);
    wash.clip(path);
    wash.strokeStyle = rich;
    wash.lineWidth = Math.min(13, Math.max(5, this.frame.r / 90));
    wash.stroke(path);
    wash.restore();
    pins.strokeStyle = this.night ? "rgb(240 240 236 / .42)" : "rgb(18 20 23 / .42)";
    pins.lineWidth = 0.7;
    pins.stroke(path);
  }

  private drawPins(pen: CanvasRenderingContext2D): void {
    this.seen = [];
    for (const { at, index } of this.points) {
      if (geoDistance(at, this.middle) > 1.5) continue;
      const [x, y] = this.proj(at) ?? [0, 0];
      this.seen.push({ x, y, index });
      if (index !== this.here) continue;
      pen.beginPath();
      pen.arc(x, y, 5.5, 0, 2 * Math.PI);
      pen.fillStyle = RUBRIC;
      pen.fill();
      pen.lineWidth = 2;
      pen.strokeStyle = "#ffffff";
      pen.stroke();
    }
  }
}
