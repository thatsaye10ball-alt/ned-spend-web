---
name: animations
description: Add animations with Tailwind or motion/react without FOUC. Use when animating elements, adding scroll/sequenced motion, or debugging animations that do not appear.
---

# Animations

Back to [AGENTS.md](../../../AGENTS.md).

| Complexity | Tool         | When to use                                |
| ---------- | ------------ | ------------------------------------------ |
| Simple     | Tailwind     | Hover states, fades, basic transforms      |
| Complex    | motion/react | Sequenced, scroll-triggered, choreographed |

Import from `motion/react` (not `framer-motion`). Animations run in the browser — the `.astro` shell mounts with `client:load`, which hydrates the React tree.

```tsx
import { motion } from "motion/react";

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.5 }}
/>;
```

- **Always set `initial`** on motion elements that animate on mount/scroll. Missing `initial` = flash of final state (FOUC).
- For imperative animations (`useAnimate`, manual timelines) where `initial` can't capture the starting state, gate with `opacity-0` / `invisible` in CSS and let the animation clear it on the first frame.
- Wrap animated trees in `<MotionConfig reducedMotion="user">` to respect accessibility preferences.
- When animation doesn't appear: diagnose (is the island hydrated? is `initial` set? is there an `opacity-0` gate nothing is clearing?) before rewriting.
