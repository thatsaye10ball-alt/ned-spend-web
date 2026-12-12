import { useState, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startCheckout } from "@/lib/backend";

export function CheckoutButton({ lines, children, variant, block, className }: {
  lines: { slug: string; quantity: number }[];
  children: ReactNode;
  variant?: "primary" | "secondary";
  block?: boolean;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true); setError("");
    try { await startCheckout(lines); }
    catch (e) { setError(e instanceof Error ? e.message : "Checkout unavailable. Nothing was charged."); setBusy(false); }
  }
  return (
    <span className={block ? "block w-full" : "contents"}>
      <Button size="lg" variant={variant} block={block} className={className} disabled={busy} onClick={go}>
        <Lock />{busy ? "Opening secure checkout…" : children}
      </Button>
      {error ? <span role="alert" className="mt-2 block text-sm font-semibold text-ploy-accent-secondary">{error}</span> : null}
    </span>
  );
}
