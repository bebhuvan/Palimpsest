# Palimpsest — Agent Guide

Palimpsest (formerly "Atlas of When") is a time-scrubbed 3D historical globe and serendipity workbench. Everything builds offline and runs statically on Cloudflare Workers Static Assets + R2.

## Authority & Scope

- `docs-vision.md` — why we are building this (cosmopolitan antidote to revisionism, 6 human-first lenses, everyday origin trails, primary archives).
- `BUILD_PLAN.md` — V3 master spec, module boundaries, guardrails, and Session Ledger (§7). **The ledger is the source of truth for what is done.**
- `PROGRESS.md` — current slice state, verified numbers, and next steps (≤35 lines).
- Build only the next unchecked slice in `BUILD_PLAN.md` §7. Never reintroduce V2 prose courtrooms, multi-agent worktree harnesses, or speculative abstractions. Old V2 code is preserved at git tag `v2-reshape-archive`.

## Runtime & Commands

- **Runtime:** Node `>=26` (`node --version` → v26+) + `npm`. Do NOT use `bun` or `pnpm`.
- **Node 26 native TypeScript:** Relative TS imports in `packages/schema` and `pipeline` use `.ts` extensions (`"allowImportingTsExtensions": true`). SQLite uses built-in `node:sqlite` (`DatabaseSync`).
- **Key commands:**
  - `npm run seed` — compile PMTiles + real Chandler/Glottolog/Wikidata/Wikipedia/archive API JSONs into `apps/web/static/`
  - `npm run harvest -- <QID...> --langs en,zh,ar,es` — fetch & pin new Wikidata + multilingual Wikipedia bundles into `data/vault/`
  - `npm run dev` — local SvelteKit + Vite dev server
  - `npm run check` — full gate: `guardrails` + `lint` + `typecheck` + `deps` + `dead` + `dup` + `test`
  - `npm run build` — run seed pipeline + static production SvelteKit build
  - `npx wrangler deploy --dry-run` — validate Cloudflare Workers Static Assets deployment

## Hard Guardrails (Mechanically Enforced)

1. **Strict 5-Document Cap:** Only `README.md`, `AGENTS.md`, `BUILD_PLAN.md`, `docs-vision.md`, and `PROGRESS.md` may exist in the repo. Do not add `CHANGELOG.md`, `LEARNINGS.md`, scratch docs, or ticket markdown files.
2. **Evidence-Based Testing Law:** Test LOC must remain `<= 35%` of source LOC. Write high-signal boundary tests for real parsing bugs (Windows-1252 CSV, BCE/CE dates), data integrity (tamper detection), and fail-closed schema validation — never filler tests for getters, types, or mocks.
3. **Clean `data/` Folder:** Gitignored `data/` holds only `raw/`, `vault/`, `tiles/`, `api/`, and `research/`. The written text in it is saved to the committed `corpus/` with `npm run corpus:save`; run it after any change to a text.
4. **Strict Boundaries:** `apps/web` imports ONLY `@palimpsest/schema`. `pipeline` imports flow strictly `schema ← vault ← sources ← compile ← cli`.
5. **Provenance & Honesty:** Every historical claim/connection/voice requires a `SourceCitation` validated by `@palimpsest/schema`. Never invent citations or report unverified commands as passing.
