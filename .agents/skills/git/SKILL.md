---
name: git
description: Use git safely with the Ploy GitHub integration (sandbox vs direct checkout, pushes, rollback, deploying outside Ploy). Use before committing, pushing, recovering, or restoring commits.
---

# Working with Git and the Ploy GitHub Integration

Back to [AGENTS.md](../../../AGENTS.md).

See: [GitHub Integration](https://docs.ploy.ai/integrations/#development)

This repository may be edited from a Ploy sandbox or from a direct GitHub
checkout. Treat git as shared durable site history, not as a private scratch
branch. Prefer forward-moving history so Ploy and direct editors can reconcile
cleanly.

## Identify Your Editing Context

Before choosing a git workflow, identify where you are running. The files may
look the same, but remotes, local git config, and save behavior can differ.

Start with `git remote -v`. A direct checkout normally points at `github.com`.
A Ploy sandbox normally uses a Ploy-managed remote instead of the direct GitHub
URL.

If you are Korra working in a Ploy workspace, treat that as the Ploy sandbox
context.

## Safe Inspection

These commands are safe when you need context:

```bash
git status --short --branch
git log --oneline --decorate -20
git diff
git show <sha>
git fetch --all --prune
git config --local --list
```

Use them before broad edits, especially when a user mentions GitHub, rollback,
restore, missing sections, or unexpected overwrites.

## Editing Inside a Ploy Sandbox

Ploy automatically saves sandbox changes and may sync them to the remote in the
background. Prefer normal file edits plus Ploy's save/checkpoint flow.

- Use Ploy save/checkpoint for intentional versions. It may run git operations
  for you.
- Do not create shell git commits or push to `main` from inside Ploy unless the
  user explicitly asks for git recovery.
- Do not assume a Ploy checkpoint hash is the GitHub hash. Verify the visible
  git state when the exact commit matters.
- Keep changes small and coherent.

## Editing a Direct GitHub Checkout

When a user asks you to edit or publish from a direct clone, pushing to `main` is
allowed as a normal forward-moving operation:

1. Fetch first: `git fetch origin main`.
2. Confirm the local branch is based on the current `origin/main`.
3. Make a small coherent commit.
4. Run `npm run verify`.
5. Push with a normal fast-forward push, for example `git push origin main`.

If the direct checkout is behind, update from `origin/main` before committing or
stop and explain the divergence. Do not use force-push to make a local checkout
"win" over GitHub.

After a normal push to `main`, Ploy should pick up the updated remote history for
the site. This may be asynchronous, so before making more edits inside Ploy,
verify that Ploy shows the expected latest commit or use the visible sync/refresh
control.

## Commands That Need Explicit Recovery Intent

Do not run these during ordinary site editing:

```bash
git push --force
git reset --hard
git rebase
git merge
git pull --rebase
git checkout <sha> -- .
git restore .
```

Only use them when the user explicitly asks for git recovery and you have
verified the visible Ploy/repo state first. A normal `git push origin main` from
a direct checkout is fine after the user asks you to publish and verification
passes.

## Rollback and Recovery

When a user asks to recover to a commit hash, restore from GitHub, undo broad
changes, or fix unexpected overwrites:

1. Stop and inspect state before editing: `git status --short --branch`,
   `git log --oneline --decorate -20`, and the target commit with `git show`.
2. Prefer a forward recovery commit: use `git revert` or Ploy's restore/checkpoint
   flow instead of `git reset` or force-push.
3. If the remote was intentionally force-pushed or rewound, fetch first and make
   sure the workspace is based on the desired remote head before new edits.
4. After recovery, avoid additional edits until the user confirms the recovered
   site is the desired starting point.
5. If local state, GitHub state, and Ploy state disagree, report the exact
   commits and ask for confirmation instead of guessing.

## Deploying outside of Ploy is Unsupported

We support local editing of their Ploy site. However, publishing the Ploy-built site outside of our platform is possible but not a supported use case. We also cannot guarantee that your edits will be valid when sync'ed back into the Ploy editor and web preview.

If you use the Ploy site's [GitHub Integration](https://docs.ploy.ai/integrations/#development) to `git clone` to the repo to your own computer, here are some recommended workflows:

1. If you want to add third party GitHub Integrations to this project, please fork/mirror the repo to your own GitHub organization where you can self approve any integrations.
2. If you want to publish to your own Cloudflare Workers, perhaps as a self-hosted preview environment, we discourage `git add` your own `wrangler.toml|jsonc` files or changes to this repo. Doing so will conflict with Ploy's publishing platform assumptions. To publish to your own Workers, point at a config file maintained outside the repo, e.g. `wrangler deploy --config /some/path/outside/repo/wrangler.toml` where you maintain your own configs.
3. If you want to publish the site to other platforms, please consult their respective docs.
