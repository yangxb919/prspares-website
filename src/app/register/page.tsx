"use client";

import { useCallback, useState } from "react";
import { getBrowserClient } from "@/lib/supabase/client";
import s from "../account.module.css";
import Link from "next/link";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [resending, setResending] = useState(false);

  const onSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = getBrowserClient();
      const origin = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setSent(true);
    } catch (err: any) {
      setError(err?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }, [email, password]);

  return (
    <main className={s.account}>
      <div className={s.panel}>
        <div>
          <div className={s.eyebrow}>Wholesale account</div>
          <h1>Create account</h1>
          <p>Register to view product pricing</p>
        </div>
        {sent ? (
          <div className="space-y-4">
            <div role="status" aria-live="polite">
              Confirmation email sent. Please check your inbox and verify your email.
            </div>
            <button
              type="button"
              className="underline text-sm"
              onClick={async () => {
                try {
                  setError(null);
                  setResending(true);
                  const supabase = getBrowserClient();
                  const origin = typeof window !== "undefined" ? window.location.origin : "";
                  const { error } = await supabase.auth.resend({
                    type: "signup",
                    email,
                    options: { emailRedirectTo: `${origin}/auth/callback` },
                  } as any);
                  if (error) throw error;
                } catch (err: any) {
                  setError(err?.message || "Failed to resend email");
                } finally {
                  setResending(false);
                }
              }}
              disabled={resending}
            >
              {resending ? "Resending..." : "Didn’t get it? Resend confirmation"}
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} aria-label="Register form">
            {error && <div role="alert">{error}</div>}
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
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                required
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={false}
                readOnly={false}
                aria-label="Password"
                data-testid="password-input"
              />
              <p className={s.helper}>Must be at least 6 characters</p>
            </div>
            <div>
              <button type="submit" className={s.primary} disabled={loading}>
                {loading ? "Creating..." : "Create account"}
              </button>
            </div>
          </form>
        )}
        <p className="text-center text-sm">
          Already have an account? <Link href="/login" className="underline">Login</Link>
        </p>
      </div>
    </main>
  );
}
