"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/yuka/auth-shell";
import { GradientButton, fieldClass } from "@/components/yuka/kit";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
    });
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We'll email you a secure link to set a new password."
      footer={<Link href="/login" className="font-bold text-[#E50914] hover:underline">Back to login</Link>}
    >
      {sent ? (
        <p className="rounded-2xl bg-[#eafaf1] px-4 py-3 text-center text-sm font-semibold text-[#0f7a3d]">
          If an account exists for {email}, a reset link has been sent.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-semibold text-[#6B7280]">Email</label>
            <input id="email" type="email" className={fieldClass} value={email} required onChange={(e) => setEmail(e.target.value)} />
          </div>
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
          <GradientButton tone="red" type="submit">Send reset link</GradientButton>
        </form>
      )}
    </AuthShell>
  );
}
