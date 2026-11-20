const LAYERS = [
  ["schema", "^packages/schema/"],
  ["vault", "^pipeline/src/vault/"],
  ["sources", "^pipeline/src/sources/"],
  ["compile", "^pipeline/src/compile/"],
  ["cli", "^pipeline/src/cli\\.ts$"],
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
      name: "apps-import-schema-only",
      severity: "error",
      from: { path: "^apps/(web|worker)/" },
      to: { path: "^(pipeline/|packages/(?!schema/))" },
    },
    {
      name: "no-deep-cross-module-imports",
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
    exclude: {
      path: "node_modules|apps/web/\\.svelte-kit|apps/web/build|apps/worker/worker-configuration\\.d\\.ts",
    },
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "default"] },
  },
};
