// NED SPEND — sign-in page (client component, real Supabase Auth).
//
// Regular login, two ways: "Continue with Google" (Supabase OAuth,
// returns through /auth/callback) and email + password. Both use the
// cookie-based browser client (lib/supabase-browser.ts) so the session
// is visible to server pages. On success the user is sent back to the
// page they came from (?next=, internal paths only). Sign-out is on
// the same page when signed in.
//
// Google login only works once the Google provider is enabled in the
// Supabase dashboard — exact steps in docs/GOOGLE_LOGIN.md. Until
// then the button shows Supabase's plain error; it does not fake a
// sign-in.
//
// Styling: Tailwind utilities + shared ui components (PageShell, Input,
// Button). No behaviour changed.

"use client";

import { Suspense, useEffect, useState } from "react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import {
  supabaseBrowser as supabase,
  isSupabaseConfigured,
} from "../../../lib/supabase-browser";
import { authCallbackUrl, safeNextPath } from "../../../lib/auth-redirect";
import {
  PageShell,
  PageNote,
  FlagNote,
  Field,
  FormGrid,
} from "../../../components/ui/page-shell";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(searchParams.get("error") ?? "");
  const [googleBusy, setGoogleBusy] = useState(false);
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [signedInAs, setSignedInAs] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setSignedInAs(data.user.email);
    });
  }, []);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || busy) return;
    setError(""); setInfo(""); setBusy(true);
    if (mode === "sign-up") {
      if (password.length < 8) { setBusy(false); setError("Password must be at least 8 characters."); return; }
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(), password,
        options: { emailRedirectTo: authCallbackUrl(window.location.origin, next) },
      });
      setBusy(false);
      if (authError) { setError(authError.message); return; }
      if (data.session) { router.push(next); router.refresh(); return; }
      setInfo("Account created — check your email to confirm, then sign in. (If no email arrives, email confirmation may not be switched on yet.)");
      setMode("sign-in");
      return;
    }
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    router.push(next);
    router.refresh();
  };

  const signInWithGoogle = async () => {
    if (!supabase || googleBusy) return;
    setError("");
    setGoogleBusy(true);
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: authCallbackUrl(window.location.origin, next) },
    });
    if (authError) {
      // Most likely cause until setup is done: the Google provider is
      // not enabled in Supabase yet (docs/GOOGLE_LOGIN.md). Say so
      // plainly instead of pretending it worked.
      setGoogleBusy(false);
      setError(
        `Google sign-in is not switched on yet (${authError.message}). ` +
          "Use email and password for now.",
      );
    }
    // On success the browser leaves for Google and returns through
    // /auth/callback — nothing else to do here.
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSignedInAs(null);
    router.refresh();
  };

  if (!isSupabaseConfigured) {
    return (
      <PageShell backHref="/" eyebrow="NED SPEND · ACCOUNT" title="Sign in">
        <PageNote>
          Sign-in is not connected yet — Supabase is not configured in
          this build (no .env.local). Connect Supabase first, then sign
          in here.
        </PageNote>
      </PageShell>
    );
  }

  return (
    <PageShell backHref="/" eyebrow="NED SPEND · ACCOUNT" title="Sign in">
      {signedInAs ? (
        <>
          <PageNote>Signed in as {signedInAs}.</PageNote>
          <p className="mt-4">
            <Button onClick={signOut}>
              Sign out
            </Button>
          </p>
        </>
      ) : (
        <>
          <PageNote>
            {mode === "sign-up" ? "Create your NED SPEND account with Google, or with email and a password." : "Sign in to NED SPEND with Google, or with your email and password."}
          </PageNote>
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={googleBusy}
            className="mt-4 flex h-11 w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white text-sm font-semibold text-[#3c4043] shadow-sm transition hover:bg-[#f8f9fa] hover:shadow active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            {googleBusy ? "Opening Google…" : "Continue with Google"}
          </button>
          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-brand-line" />
            <span className="text-xs text-muted">or</span>
            <span className="h-px flex-1 bg-brand-line" />
          </div>
          <form onSubmit={signIn}>
            <FormGrid>
              <Field label="Email">
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </Field>
              <Field label="Password">
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={busy}>
                  {busy ? "Working…" : mode === "sign-up" ? "Create account" : "Sign in"}
                </Button>
                <button type="button" className="ml-3 text-sm font-bold text-brand underline" onClick={() => { setMode(mode === "sign-up" ? "sign-in" : "sign-up"); setError(""); setInfo(""); }}>
                  {mode === "sign-up" ? "Already have an account? Sign in" : "New here? Create an account"}
                </button>
              </div>
            </FormGrid>
          </form>
          {info && <p role="status" className="mt-3 rounded-lg border border-[#dbe7fb] bg-brand-pale px-3 py-2 text-xs leading-relaxed text-muted">{info}</p>}
          {error && <div role="alert"><FlagNote>⚠ {error}</FlagNote></div>}
        </>
      )}
    </PageShell>
  );
}

// useSearchParams() needs a Suspense boundary or the static prerender
// fails — the form reads ?next= to send the user back after sign-in.
export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
