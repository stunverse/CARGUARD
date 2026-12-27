"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/yuka/auth-shell";
import { GradientButton, fieldClass } from "@/components/yuka/kit";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = params.get("redirect") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push(redirect);
    router.refresh();
  }

  async function signInWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirect)}`,
      },
    });
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to diagnose faults, check quotes and pay the fair price."
      footer={<>No account?{" "}<Link href="/signup" className="font-bold text-[#E50914] hover:underline">Sign up</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-semibold text-[#6B7280]">Email</label>
          <input id="email" type="email" className={fieldClass} value={email} required onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-semibold text-[#6B7280]">Password</label>
            <Link href="/forgot-password" className="text-xs font-semibold text-[#9AA3AF] hover:text-[#E50914]">Forgot password?</Link>
          </div>
          <input id="password" type="password" className={fieldClass} value={password} required onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        <GradientButton tone="red" type="submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </GradientButton>
      </form>
      <button
        onClick={signInWithGoogle}
        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#e6e9ef] bg-white font-bold text-[#111827] transition hover:bg-[#f8f9fb]"
      >
        <GoogleG /> Continue with Google
      </button>
    </AuthShell>
  );
}

function GoogleG() {
  return (
    <svg className="size-5" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.6 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.2 5.2C41.9 35.6 44 30.3 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
