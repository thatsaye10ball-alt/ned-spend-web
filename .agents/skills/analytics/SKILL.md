---
name: analytics
description: Track custom analytics events via /_ploy/ingest. Use when adding event tracking beyond automatic pageviews.
---

# Analytics

Back to [AGENTS.md](../../../AGENTS.md).

Pageviews and SPA navigation are tracked automatically — no code needed. The Ploy platform injects the analytics script at the edge.

To track custom events:

```tsx
navigator.sendBeacon(
  "/_ploy/ingest",
  JSON.stringify({
    type: "track",
    event: "formSubmitted",
    properties: { formName: "contact" },
    timestamp: new Date().toISOString(),
  }),
);
```

Event types: `page` (automatic), `track` (custom events), `identify` (user association).
