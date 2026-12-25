import type { Plugin } from "vite";

const NIGHT_ROOT = ':root[data-theme="dark"]';
const SYSTEM_ROOT = ':root:not([data-theme="light"])';

/**
 * The tokens written out plainly for browsers that do not know light-dark() (iPhones that stop at
 * iOS 16, Chrome before 123): without this every colour is lost there. The build's own rewrite
 * settles each value once at the root, which gives a part with its own day or night the wrong ink,
 * so those parts carry a class: own-day, own-night, or own-theme for a part that keeps the
 * reader's choice while lying inside one of the others.
 */
export function plainTokens(css: string): string {
  const pairs = [...css.matchAll(/(--[\w-]+):\s*light-dark\(\s*([^,()]+),\s*([^,()]+?)\s*\)/g)];
  const set = (side: 2 | 3) => pairs.map((m) => `${m[1]}:${m[side]};`).join("");
  const [day, night] = [set(2), set(3)];
  return `
@supports not (color: light-dark(#fff, #000)) {
  :root, .own-day, .own-theme { ${day} }
  @media (prefers-color-scheme: dark) {
    ${SYSTEM_ROOT}, ${SYSTEM_ROOT} .own-theme { ${night} }
  }
  ${NIGHT_ROOT}, ${NIGHT_ROOT} .own-theme, .own-night { ${night} }
}
`;
}

export function olderBrowsers(): Plugin {
  return {
    name: "palimpsest-older-browsers",
    enforce: "pre",
    transform: (code, id) =>
      /\/src\/app\.css(\?|$)/.test(id) ? { code: code + plainTokens(code), map: null } : null,
  };
}
