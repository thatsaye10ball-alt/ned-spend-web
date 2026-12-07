// NED SPEND — sign-in page (client component, real Supabase Auth).
//
// Email + password sign-in via the browser Supabase client. No accounts
// exist yet and no account is created here — sign-up is a separate
// setup step. On success the user is sent back to the page they came
// from (?next=). Sign-out is on the same page when signed in.

"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase, isSupabaseConfigured } from "../../../lib/supabase";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [signedInAs, setSignedInAs] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setSignedInAs(data.user.email);
    });
  }, []);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError("");
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (authError) {
      setError(authError.message);
      return;
    }
    router.push(next);
    router.refresh();
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSignedInAs(null);
    router.refresh();
  };

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-wrap">
        <p>
          <Link href="/">← Back to storefront</Link>
        </p>
        <span className="eyebrow blue">NED SPEND · ACCOUNT</span>
        <h2>Sign in</h2>
        <p className="admin-note">
          Sign-in is not connected yet — Supabase is not configured in
          this build (no .env.local). Connect Supabase first, then sign
          in here.
        </p>
      </main>
    );
  }

  return (
    <main className="admin-wrap">
      <p>
        <Link href="/">← Back to storefront</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · ACCOUNT</span>
      <h2>Sign in</h2>
      {signedInAs ? (
        <>
          <p className="admin-note">Signed in as {signedInAs}.</p>
          <Button onClick={signOut}>
            Sign out
          </Button>
        </>
      ) : (
        <>
          <p className="admin-note">
            Sign in with your NED SPEND account. No account exists yet —
            account creation is a setup step, and this page only signs in
            accounts that already exist.
          </p>
          <form className="form-grid" onSubmit={signIn}>
            <label className="form-field">
              Email
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label className="form-field">
              Password
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
              />
            </label>
            <Button type="submit">
              Sign in
            </Button>
          </form>
          {error && <p className="admin-flag">⚠ {error}</p>}
        </>
      )}
    </main>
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
