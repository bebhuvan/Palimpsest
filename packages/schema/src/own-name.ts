import type { WorldRegion } from "./lenses.ts";

/**
 * Where a script has been the people's own. The labels we hold often come from the Chinese, Japanese
 * or Arabic Wikipedia, whatever the subject, and 贝宁青铜器 is not what Benin calls its bronzes.
 */
const HOME: readonly (readonly [RegExp, readonly WorldRegion[]])[] = [
  [/[\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Hangul}\p{Script=Han}]/u, ["east-asia"]],
  [/\p{Script=Arabic}/u, ["west-asia-north-africa", "central-asia-steppe", "south-asia", "africa"]],
  [/[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Telugu}]/u, ["south-asia"]],
];

/** The name a people gave their own, or undefined where the label is only a translation of ours. */
export function ownName({
  name,
  nativeLabel,
  region,
}: {
  name: string;
  nativeLabel?: string | undefined;
  region: WorldRegion;
}): string | undefined {
  if (!nativeLabel || nativeLabel === name) return undefined;
  const home = HOME.find(([script]) => script.test(nativeLabel))?.[1];
  return !home || home.includes(region) ? nativeLabel : undefined;
}
