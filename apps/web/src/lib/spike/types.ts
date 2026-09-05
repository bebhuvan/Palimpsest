// The lens spike's shapes (P3 ㉔): mirror of static/spike/treatments.json.
// A design artifact — the winning grammar becomes the production schema and
// these types retire.
export type SpikeLens =
  | "power-conflict"
  | "belief-meaning"
  | "knowledge-ideas"
  | "society-culture"
  | "exchange-movement"
  | "crisis-catastrophe";

export interface SpikeArea {
  name: string;
  phase: string;
  ring: Array<[number, number]>;
}
export interface SpikeFlow {
  name: string;
  from: [number, number];
  to: [number, number];
  via?: [number, number];
  label: string;
}
export interface SpikeNode {
  name: string;
  lon: number;
  lat: number;
  kind: "battle" | "city" | "court" | "press" | "port" | "ban" | "birth" | "death";
  label: string;
  door?: string;
  labelDy?: number;
}
export interface SpikeLine {
  door: string;
  title: string;
  text: string;
}
export interface SpikeTreatment {
  lens: SpikeLens;
  name: string;
  hue: string;
  idea: string;
  areas: SpikeArea[];
  flows: SpikeFlow[];
  nodes: SpikeNode[];
  lines: SpikeLine[];
}
export interface SpikeFile {
  format: "palimpsest-lens-spike-v1";
  note: string;
  year: number;
  treatments: Record<SpikeLens, SpikeTreatment>;
}
