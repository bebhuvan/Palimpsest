// Module layering (BUILD_PLAN §5.1, invariant I17): a module may import only from modules
// earlier in LAYERS, and only through that module's index.ts.
const LAYERS = [
  ["contracts", "^packages/contracts/"],
  ["llm", "^packages/llm/"],
  ["vault", "^pipeline/src/vault/"],
  ["sources", "^pipeline/src/sources/"],
  ["graph", "^pipeline/src/graph/"],
  ["packets", "^pipeline/src/packets/"],
  ["prose", "^pipeline/src/prose/"],
  ["compile", "^pipeline/src/compile/"],
  ["publish", "^pipeline/src/publish/"],
  ["cli", "^pipeline/src/cli"],
];

const upwardImports = LAYERS.flatMap(([lower, lowerPath], i) =>
  LAYERS.slice(i + 1).map(([higher, higherPath]) => ({
    name: `${lower}-must-not-import-${higher}`,
    severity: "error",
    from: { path: lowerPath },
    to: { path: higherPath },
  })),
);

module.exports = {
  forbidden: [
    ...upwardImports,
    {
      name: "web-imports-contracts-only",
      severity: "error",
      from: { path: "^apps/web/" },
      to: { path: "^(packages/(?!contracts/)|pipeline/)" },
    },
    {
      name: "no-deep-imports",
      comment: "Cross-module imports go through the target module's index.ts.",
      severity: "error",
      from: { path: "^(packages|pipeline/src)/([^/]+)/" },
      to: {
        path: "^(packages/[^/]+/src|pipeline/src/[^/]+)/.+",
        pathNot: ["^(packages/[^/]+/src|pipeline/src/[^/]+)/index\\.ts$", "$1/$2/"],
      },
    },
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    includeOnly: "^(packages|pipeline|apps)/",
    exclude: { path: "node_modules|apps/web/\\.svelte-kit|apps/web/build" },
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "default"] },
  },
};
