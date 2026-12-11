---
name: troubleshooting
description: Fix common build/dev failures (package.json edits, lockfiles, Cloudflare compatibility date, stale node_modules, xxhash.wasm). Use when dev, check, build, or deploy breaks.
---

# Troubleshooting

Back to [AGENTS.md](../../../AGENTS.md).

## package.json edits

Please do not edit the `scripts` in `package.json`, this will most likely disable your Ploy deployment.

The `name` field must stay exactly `ploy-web` — Ploy Code Sync matches on it,
so "fixing" it to match the repo or client name breaks the sync.

## Lockfiles

Both `package-lock.json` and `bun.lock` are committed, since npm and bun are
both supported. If you change dependencies, regenerate **both** in the same
commit so they don't drift. (Dependabot PRs get their `bun.lock` synced
automatically by `.github/workflows/dependabot-bun-lock-sync.yml`.)

## Cloudflare compatibility date

`wrangler.jsonc` is checked in as a local-development fallback and pins
`compatibility_date`. Without a wrangler config, `@astrojs/cloudflare` defaults
that date to _today_, which the workerd pinned in the lockfile can't support —
`dev`, `check`, and `build` all fail with:

> This Worker requires compatibility date "<today>", but the newest date
> supported by this server binary is "<older>"

Ploy generates its own `wrangler.toml` at deploy time and `astro.config.mjs`
prefers it, so the checked-in file never affects a deploy. Keep the pinned date
at or after 2026-02-19 (see the note in `wrangler.jsonc`).

## frontend rendering issues

The Ploy sandbox for the site may be stale or outdated vs the `package.json` specifications.

Run `rm -rf ./node_modules`. Then run `npm install` (or `bun install`) to refresh the local packages.

You should try to do this before any extensive debugging.

## xxhash.wasm error

> `The requested module './xxhash.wasm' does not provide an export named 'default'`

Try adding this override to `package.json`:

```json
  "overrides": {
    "xxhash-wasm": "1.0.2"
  }
```
