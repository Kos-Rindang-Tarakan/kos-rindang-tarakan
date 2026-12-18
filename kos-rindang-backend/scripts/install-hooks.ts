// Enables this repo's git hooks by pointing `core.hooksPath` at the versioned
// `.githooks/` directory, repo-locally. Runs from `prepare` on `bun install`
// and manually via `bun run hooks:install`.
//
// Deliberately does NOT import `@/config`: env vars may not exist at install
// time, and this also runs in non-git environments (Docker builds, packs)
// where it must be a silent no-op.

function run(args: string[]): number {
  return Bun.spawnSync(args).exitCode;
}

if (run(["git", "rev-parse", "--git-dir"]) !== 0) process.exit(0);

if (run(["git", "config", "core.hooksPath", ".githooks"]) !== 0) process.exit(1);

console.log("✅ Git hooks enabled (core.hooksPath=.githooks)");
