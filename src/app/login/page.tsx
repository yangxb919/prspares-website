"use client";

export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/client";
import Link from "next/link";
import s from "../account.module.css";

function LoginClientInner() {
  const search = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const unconfirmed = search?.get("unconfirmed");
  const nextUrl = useMemo(() => search?.get("next") || "/pricing", [search]);

  useEffect(() => {
    if (unconfirmed) {
      setInfo("Your email is not confirmed yet. Please check your inbox and confirm before logging in.");
    }
  }, [unconfirmed]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const supabase = getBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        // Common case: email not confirmed
        if (error.message?.toLowerCase().includes("confirm") || error.message?.toLowerCase().includes("verified")) {
          setError("Email not confirmed. Please confirm via the email we sent.");
        } else {
          setError(error.message);
        }
        return;
      }
      // Defensive check for confirmation status
      const user = data.user;
      const confirmed = (user as any)?.email_confirmed_at || (user as any)?.confirmed_at;
      if (!confirmed) {
        await supabase.auth.signOut();
        setError("Email not confirmed. Please confirm via the email we sent.");
        return;
      }
      // Ensure server sees the new auth cookies and redirect
      console.log('Login successful, redirecting to:', nextUrl);
      window.location.href = nextUrl; // Force full page reload to ensure middleware runs
    } catch (err: any) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }, [email, password, router, nextUrl]);

  const resend = useCallback(async () => {
    setError(null);
    setInfo(null);
    if (!email) {
      setError("Please enter your email first.");
      return;
    }
    try {
      setResending(true);
      const supabase = getBrowserClient();
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${origin}/auth/callback` },
      } as any);
      if (error) throw error;
      setInfo("Confirmation email resent. Please check your inbox (and spam).");
    } catch (err: any) {
      setError(err?.message || "Failed to resend email");
    } finally {
      setResending(false);
    }
  }, [email]);

  return (
    <main className={s.account}>
      <div className={s.panel}>
        <div>
          <div className={s.eyebrow}>Wholesale account</div>
          <h1>Welcome back</h1>
          <p>Sign in to view product pricing</p>
        </div>
        {info && (
          <div role="status" aria-live="polite">{info}</div>
        )}
        {error && (
          <div role="alert">{error}</div>
        )}
        <form onSubmit={handleSubmit} aria-label="Login form">
          <div>
            <label htmlFor="email">Email address</label>
            <input
              type="email"
              id="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password">Password</label>
              <Link href="/forgot-password" className="underline underline-offset-2">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              id="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className={s.primary} disabled={loading}>
              {loading ? "Signing in..." : "Login"}
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={resend}
              className="w-full py-2 text-sm underline"
              disabled={resending}
            >
              {resending ? "Resending..." : "Resend confirmation email"}
            </button>
          </div>
        </form>
        <p className="text-center text-sm">
          No account? <Link href="/register" className="underline">Create one</Link>
        </p>
      </div>
    </main>
  );
}


export default function LoginPage() {
  return (
    <Suspense fallback={<main className={s.pending} role="status">Loading...</main>}>
      <LoginClientInner />
    </Suspense>
  );
}
