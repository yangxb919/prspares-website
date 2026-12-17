"use client";

import { useCallback, useState } from "react";
import { getBrowserClient } from "@/lib/supabase/client";
import s from "../account.module.css";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = getBrowserClient();
      const origin = typeof window !== "undefined" 
        ? window.location.origin 
        : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";



      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/reset-password`,
      });

      if (error) {

        throw error;
      }

      setSent(true);
    } catch (err: any) {

      setError(err?.message || "Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [email]);

  const resendEmail = useCallback(async () => {
    setError(null);
    setLoading(true);

    try {
      const supabase = getBrowserClient();
      const origin = typeof window !== "undefined" 
        ? window.location.origin 
        : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/reset-password`,
      });

      if (error) throw error;

      setError(null);
      alert("Reset email resent successfully!");
    } catch (err: any) {
      setError(err?.message || "Failed to resend email");
    } finally {
      setLoading(false);
    }
  }, [email]);

  if (sent) {
    return (
      <main className={s.account}>
        <div className={s.panel}>
          <div>
            <div className={s.success}>
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className={s.eyebrow}>Wholesale account</div>
            <h1>Check your email</h1>
            <p>We've sent a password reset link to</p>
            <p className={s.identity}>{email}</p>
          </div>

          <div role="status" aria-live="polite">
            <p>Click the link in the email to reset your password.</p>
            <p className="text-gray-500">The link will expire in 1 hour.</p>
          </div>

          {error && (
            <div role="alert">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={resendEmail}
              className="w-full py-2 text-sm"
              disabled={loading}
            >
              {loading ? "Resending..." : "Didn't receive the email? Resend"}
            </button>

            <Link 
              href="/login" 
              className={s.primary}
            >
              Back to Login
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={s.account}>
      <div className={s.panel}>
        <div>
          <div className={s.eyebrow}>Wholesale account</div>
          <h1>Forgot password</h1>
          <p>Enter your email to receive a reset link</p>
        </div>

        <form onSubmit={handleSubmit} aria-label="Forgot password form">
          {error && (
            <div role="alert">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email">
              Email address
            </label>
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
            <button 
              type="submit" 
              className={s.primary}
              disabled={loading}
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </div>
        </form>

        <p className="text-center text-sm">
          Remember your password? <Link href="/login" className="underline">Login</Link>
        </p>
      </div>
    </main>
  );
}

