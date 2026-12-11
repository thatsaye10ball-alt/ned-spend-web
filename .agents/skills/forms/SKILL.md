---
name: forms
description: Build forms with PloyForm or submitForm (react-hook-form + zod). Use when adding a contact/signup form or wiring form submissions.
---

# Forms

Back to [AGENTS.md](../../../AGENTS.md).

## PloyForm (simple HTML forms in .astro)

```astro
<PloyForm name="contact" successMessage="Thanks!">
  <input name="email" type="email" required />
  <button type="submit">Send</button>
</PloyForm>
```

Submits via fetch to `/_ploy/form-submit`. No page reload.

## submitForm (React forms)

```tsx
import { submitForm } from "@/lib/ploy-forms/submit-form";

await submitForm("signup", { email, plan });
```

Use with react-hook-form + zod for complex validation flows.
