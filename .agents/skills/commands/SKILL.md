---
name: commands
description: Run and understand project scripts (verify, dev, check, build, lint, format). Use when running checks, debugging verify failures, or changing scripts/verify.mjs.
---

# Commands

Back to [AGENTS.md](../../../AGENTS.md).

```bash
npm run verify          # eslint + typecheck + build (run after every change)
npm run dev             # dev server at localhost:3000
npm run check           # astro typecheck only
npm run build           # production build to ./dist/
npm run lint            # eslint
npm run format          # prettier
bun test                # unit tests (*.test.ts next to the code)
```

`npm run verify` is the gate. If it fails, your change is broken.

The runner overlaps ESLint with Astro sync, then overlaps `astro check --noSync`
with the build. Keep sync ahead of the check/build pair: the default check's
sync and the build share Cloudflare SQLite state. Keep failure selection in
ESLint, sync/check, build order, and keep successful runs silent.
