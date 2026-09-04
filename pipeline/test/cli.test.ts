import { describe, expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

function runCli(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [resolve(import.meta.dir, "../src/cli.ts"), ...args]);
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", reject);
    child.on("close", (code) => resolvePromise({ code: code ?? -1, stdout, stderr }));
  });
}

describe("pipeline cli", () => {
  test("help exits 0 and lists itself", async () => {
    const { code, stdout } = await runCli([]);
    expect(code).toBe(0);
    expect(stdout).toContain("palimpsest");
  });

  test("unknown command exits 1", async () => {
    const { code, stderr } = await runCli(["frobnicate"]);
    expect(code).toBe(1);
    expect(stderr).toContain("unknown command: frobnicate");
  });

  test("fixtures check runs the compiler differential and reports green", async () => {
    const { code, stdout } = await runCli(["fixtures", "check"]);
    expect(code).toBe(0);
    expect(stdout).toContain("differential /year/1543: green");
  });

  test("fixtures check gates the committed corpus's honesty", async () => {
    const { code, stdout } = await runCli(["fixtures", "check"]);
    expect(code).toBe(0);
    expect(stdout).toContain("corpus:");
  });

  test("fixtures check gates the committed briefing inputs and prints the honest gaps", async () => {
    const { code, stdout } = await runCli(["fixtures", "check"]);
    expect(code).toBe(0);
    expect(stdout).toContain("briefing inputs: 50 places");
    expect(stdout).toContain("rulers dark");
  });

  test("sources pin rejects a year with no golden chronicle", async () => {
    const { code, stderr } = await runCli(["sources", "pin", "1492"]);
    expect(code).toBe(1);
    expect(stderr).toContain("no golden chronicle for 1492");
  });
});
