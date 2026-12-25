import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { plainTokens } from "../older-browsers.ts";

const css = readFileSync(new URL("../src/app.css", import.meta.url), "utf8");

describe("colours for browsers without light-dark()", () => {
  it("writes every token out plainly, by day and by night", () => {
    const out = plainTokens(css);
    const names = [...css.matchAll(/(--[\w-]+):\s*light-dark\(/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(15);
    for (const name of names) expect(out.split(`${name}:`)).toHaveLength(4);
    expect(out).toMatch(/:root, \.own-day, \.own-theme \{ --paper:#ffffff;/);
    expect(out).toMatch(/\.own-night \{ --paper:#111215;/);
    expect(out.replace("(color: light-dark(#fff, #000))", "")).not.toContain("light-dark(");
  });
});
