import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Dossier, DossierSchema } from "@palimpsest/contracts";

const DOSSIER_DIR = join("fixtures", "dossiers");

interface ZodIssueLike {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/**
 * Parse one dossier fixture. A failure names the file and the Zod path so a broken build
 * points at the byte, not at "something is wrong with a fixture" (I6, fail loud).
 */
export function parseDossier(fileName: string, raw: string): Dossier {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`invalid dossier ${fileName}: not JSON (${message})`);
  }
  const result = DossierSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`invalid dossier ${fileName}: ${formatIssues(result.error.issues)}`);
  }
  return result.data;
}

/** Every dossier fixture, parsed; used to prerender one page per unit. */
export function readDossiers(): Dossier[] {
  return listDossierFiles().map((file) =>
    parseDossier(file, readFileSync(join(directory(), file), "utf8")),
  );
}

function listDossierFiles(): string[] {
  return (
    readdirSync(directory())
      // A pipeline build writes its report, drafts and compile input beside each dossier
      // (<name>.report.json and so on); only a plain <name>.json is a page.
      .filter((file) => /^[^.]+\.json$/.test(file))
      .sort()
  );
}

function formatIssues(issues: readonly ZodIssueLike[]): string {
  return issues
    .map((issue) => `${issue.path.map(String).join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

/**
 * The dossier directory: PALIMPSEST_DOSSIERS when set (a pipeline build's output), else the
 * fixture dir found by walking up from the build's cwd, so it works from root or apps/web.
 */
function directory(): string {
  const configured = process.env.PALIMPSEST_DOSSIERS;
  if (configured !== undefined && configured !== "") {
    if (!existsSync(configured))
      throw new Error(`PALIMPSEST_DOSSIERS ${configured} does not exist`);
    return configured;
  }
  let current = process.cwd();
  for (;;) {
    const candidate = join(current, DOSSIER_DIR);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(current);
    if (parent === current) {
      throw new Error(`could not find ${DOSSIER_DIR} above ${process.cwd()}`);
    }
    current = parent;
  }
}
