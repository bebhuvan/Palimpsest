#!/usr/bin/env bash
# Run one ticket through a cheap coding model in an isolated git worktree, gate it, and have a
# different model review the diff adversarially (BUILD_PLAN §8). Nothing is merged: the
# architect reads the review and merges the branch by hand.
#
#   scripts/agent.sh <ticket.md> <writer-model> <reviewer-model>
#   e.g. scripts/agent.sh data/tickets/r2-vault.md opencode-go/deepseek-v4.1-flash opencode-go/mimo-v2.6-flash
#   REF=data/scratch/design-v2 scripts/agent.sh …   copies reference material into data/ref/
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "usage: $0 <ticket.md> <writer-model> <reviewer-model>" >&2
  exit 2
fi
ticket=$(realpath "$1")
writer=$2
reviewer=$3
if [[ "$writer" == "$reviewer" ]]; then
  echo "the reviewer must be a different model from the writer" >&2
  exit 2
fi

repo=$(git rev-parse --show-toplevel)
name=$(basename "$ticket" .md)
branch="agent/$name"
worktree="$repo/.worktrees/$name"
runs="$repo/data/agent-runs/$name"
mkdir -p "$runs"

# Re-running a ticket whose worktree exists resumes it (a writer can die on a provider error
# with its work uncommitted): same branch, same base, the ticket's new notes on top.
if [[ -d "$worktree" ]]; then
  base=$(cat "$runs/base.txt")
else
  base=$(git -C "$repo" rev-parse HEAD)
  echo "$base" > "$runs/base.txt"
  git -C "$repo" worktree add -b "$branch" "$worktree" "$base"
fi
cd "$worktree"
# Disk is tight: the worktree borrows the main checkout's installed packages instead of
# installing its own. The root node_modules is linked; the per-workspace ones hold only
# relative workspace links, so copies of them resolve inside the worktree, not the main repo.
[[ -e node_modules ]] || ln -s "$repo/node_modules" node_modules
for dir in pipeline apps/web packages/contracts packages/llm; do
  [[ -e "$dir/node_modules" || ! -d "$repo/$dir/node_modules" ]] || cp -a "$repo/$dir/node_modules" "$dir/node_modules"
done

# Reference material a ticket names (gitignored scratch such as design mockups) is copied in
# under data/ref/, which is gitignored too, so the fenced agent can read it and never commits it.
if [[ -n "${REF:-}" ]]; then
  mkdir -p data/ref
  IFS=',' read -ra refs <<< "$REF"
  for ref in "${refs[@]}"; do cp -r "$repo/$ref" data/ref/; done
fi

# Agents are fenced to the worktree: a reviewer once copied the repo into $HOME to run its own
# experiments. opencode.json is gitignored, so these policies never reach a commit.
cat > opencode.json <<'JSON'
{ "$schema": "https://opencode.ai/config.json",
  "permission": { "edit": "allow", "bash": "allow", "webfetch": "deny", "external_directory": "deny" } }
JSON

brief="You are implementing one ticket in the Palimpsest repository (current directory).
Read AGENTS.md and BUILD_PLAN.md §3, §5 and §6 first; they are binding.
Rules: build only what the ticket asks; follow BUILD_PLAN §5.3 exactly (module index.ts
boundaries, strict types, no any, no non-null assertions in src, Zod at external boundaries,
comments explain why and never narrate project history); write the tests the ticket names
first; run \`bun run check\` until it exits 0; then commit on the current branch with a
message that says what changed. Never run \`bun install\` or add a dependency: node_modules is
shared with the main checkout; if the ticket seems to need one, stop and say so. Do not touch
files the ticket does not name. If the worktree already holds work from an
earlier attempt, continue from it rather than starting over.

TICKET:
$(cat "$ticket")"

# REVIEW_ONLY=1 re-gates and re-reviews an existing worktree without running the writer again.
if [[ "${REVIEW_ONLY:-}" != "1" ]]; then
  timeout 5400 opencode run -m "$writer" "$brief" > "$runs/writer.log" 2>&1 || echo "writer exited $?" >> "$runs/writer.log"
fi

gate=0
bun run check > "$runs/gate.log" 2>&1 || gate=$?
git diff --stat "$base..HEAD" > "$runs/diffstat.txt"

cat > opencode.json <<'JSON'
{ "$schema": "https://opencode.ai/config.json",
  "permission": { "edit": "deny", "webfetch": "deny", "external_directory": "deny",
    "bash": { "*": "deny", "git diff*": "allow", "git log*": "allow", "git show*": "allow", "bun test*": "allow" } } }
JSON

# Fixtures and word lists can run to megabytes, past the kernel's argument limit; the reviewer
# sees them in the stat and reads them from disk if it needs to.
review_diff=$(git diff "$base..HEAD" -- . ':(exclude)fixtures/**' ':(exclude)*.txt')
if (( ${#review_diff} > 400000 )); then
  review_diff="(diff too large to inline; read it with git diff $base..HEAD -- <path>)
$(git diff --stat "$base..HEAD")"
else
  review_diff="$(git diff --stat "$base..HEAD")

$review_diff"
fi

review_brief="Adversarially review the change on this branch against its ticket. You did not write it.
The full diff is below; you may read files and run git diff/log/show and bun test, nothing else.
If a tool is denied, do not retry it: finish the review from what you have.
Stay on this change: read the diff, the files it touches and their direct imports, and the
plan sections the ticket names; do not survey other commits or unrelated modules. Fixture
JSON files are single huge lines: never grep them; load them in a bun test if you must. Check: does it do exactly what the ticket asks and nothing more;
is every claim tested and would each test fail if the code it guards were deleted; any
violation of BUILD_PLAN §5.3 (boundaries, types, errors, comments, dead code); correctness
bugs with a concrete failing input. Reply with sections BLOCKERS, SHOULD-FIX, NITS, each item
with file:line and a one-line reason. Do not edit files.

TICKET:
$(cat "$ticket")

DIFF:
$review_diff"

timeout 1800 opencode run -m "$reviewer" "$review_brief" > "$runs/review.md" 2>&1 || true

echo "ticket:   $name"
echo "branch:   $branch   worktree: $worktree"
echo "gate:     $([[ $gate -eq 0 ]] && echo PASS || echo "FAIL ($gate)")   log: $runs/gate.log"
rm -f opencode.json
echo "review:   $runs/review.md"
