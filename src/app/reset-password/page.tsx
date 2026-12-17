"use client";

import { useCallback, useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/client";
import s from "../account.module.css";
import Link from "next/link";

function ResetPasswordClientInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [validToken, setValidToken] = useState(false);
  const [checking, setChecking] = useState(true);

  // 检查 URL 参数并验证 token
  useEffect(() => {
    if (!searchParams) {
      setError("Invalid or expired password reset link. Please request a new one.");
      setChecking(false);
      return;
    }

    const type = searchParams.get("type");
    const token = searchParams.get("token");


    // 验证是否是密码重置链接
    if (type === "recovery" && token) {
      // 验证 token 并建立会话
      verifyToken(token);
    } else {
      setError("Invalid or expired password reset link. Please request a new one.");
      setChecking(false);
    }
  }, [searchParams]);

  // 验证 token 并建立会话
  const verifyToken = async (token: string) => {
    try {


      const supabase = getBrowserClient();

      // 使用 token 验证并建立会话
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: token,
        type: 'recovery',
      });

      if (error) {

        setError("Invalid or expired password reset link. Please request a new one.");
        setValidToken(false);
        setChecking(false);
        return;
      }

      setValidToken(true);
      setChecking(false);
    } catch (error: any) {

      setError("Failed to verify reset link. Please try again.");
      setValidToken(false);
      setChecking(false);
    }
  };

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // 验证密码
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const supabase = getBrowserClient();

      
      // 更新密码
      const { data, error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {

        throw error;
      }

      
      setSuccess(true);
      
      // 3秒后跳转到登录页面
      setTimeout(() => {
        router.push("/login");
      }, 3000);

    } catch (err: any) {

      setError(err?.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [password, confirmPassword, router]);

  // 请求新的重置链接
  const requestNewLink = useCallback(() => {
    router.push("/forgot-password");
  }, [router]);

  if (checking) {
    return (
      <main className={s.pending} role="status">Verifying reset link...</main>
    );
  }

  if (!validToken) {
    return (
      <main className={s.account}>
        <div className={s.panel}>
          <div>
            <div className={s.eyebrow}>Wholesale account</div>
            <h1>Invalid link</h1>
            <p>This password reset link is invalid or has expired</p>
          </div>
          {error && (
            <div role="alert">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <button
              type="button"
              onClick={requestNewLink}
              className={s.primary}
            >
              Request New Reset Link
            </button>
            <p className="text-center text-sm">
              Remember your password? <Link href="/login" className="underline">Login</Link>
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main className={s.account}>
        <div className={s.panel}>
          <div>
            <div className={s.success}>
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className={s.eyebrow}>Wholesale account</div>
            <h1>Password reset</h1>
            <p>Your password has been updated successfully</p>
          </div>
          <div role="status" aria-live="polite">
            Redirecting to login page in 3 seconds...
          </div>

          <div>
            <Link href="/login" className={s.primary}>
              Go to Login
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
          <h1>Reset your password</h1>
          <p>Enter your new password below</p>
        </div>

        <form onSubmit={handleSubmit} aria-label="Reset password form">
          {error && (
            <div role="alert">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="password">
              New Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              required
              autoComplete="new-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
            />
            <p className={s.helper}>Must be at least 6 characters</p>
          </div>

          <div>
            <label htmlFor="confirmPassword">
              Confirm New Password
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              required
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
            />
          </div>

          <div>
            <button 
              type="submit" 
              className={s.primary}
              disabled={loading}
            >
              {loading ? "Resetting Password..." : "Reset Password"}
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <main className={s.pending} role="status">Loading...</main>
    }>
      <ResetPasswordClientInner />
    </Suspense>
  );
}

