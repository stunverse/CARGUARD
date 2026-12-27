"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/yuka/auth-shell";
import { GradientButton, fieldClass } from "@/components/yuka/kit";
import { DisclaimerBanner } from "@/components/disclaimer-banner";
import { createClient } from "@/lib/supabase/client";
import { fbqTrack } from "@/lib/fbq";
import { SIGNUP_DISCLAIMER } from "@/lib/constants";

export default function SignupPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accepted) {
      setError("Please accept the Terms and the Disclaimer to continue.");
      return;
    }
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, last_name: lastName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Record consent + profile names (best-effort; RLS-scoped to the user).
    if (data.user) {
      const now = new Date().toISOString();
      await supabase
        .from("profiles")
        .update({
          first_name: firstName,
          last_name: lastName,
          terms_accepted_at: now,
          disclaimer_accepted_at: now,
        })
        .eq("id", data.user.id);
      await supabase.from("user_consents").insert([
        { user_id: data.user.id, consent_type: "terms", consent_text: "Accepted Terms of Service at signup." },
        { user_id: data.user.id, consent_type: "disclaimer", consent_text: SIGNUP_DISCLAIMER },
      ]);
    }

    // Conversion: a new account was created.
    fbqTrack("CompleteRegistration");

    if (data.session) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setMessage("Check your email to confirm your account, then log in.");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Spot faults, check quotes and never overpay a garage again."
      footer={<>Already have an account?{" "}<Link href="/login" className="font-bold text-[#E50914] hover:underline">Log in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="first" className="mb-1 block text-xs font-semibold text-[#6B7280]">First name</label>
            <input id="first" className={fieldClass} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="last" className="mb-1 block text-xs font-semibold text-[#6B7280]">Last name</label>
            <input id="last" className={fieldClass} value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-semibold text-[#6B7280]">Email</label>
          <input id="email" type="email" className={fieldClass} value={email} required onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-xs font-semibold text-[#6B7280]">Password</label>
          <input id="password" type="password" className={fieldClass} value={password} required minLength={8} onChange={(e) => setPassword(e.target.value)} />
        </div>

        <DisclaimerBanner text={SIGNUP_DISCLAIMER} />

        <label className="flex items-start gap-2 text-sm text-[#374151]">
          <input type="checkbox" className="mt-1 size-4 accent-[#E50914]" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>
            I accept the{" "}
            <Link href="/terms" className="font-semibold text-[#E50914] hover:underline" target="_blank">Terms</Link>{" "}
            and the{" "}
            <Link href="/disclaimer" className="font-semibold text-[#E50914] hover:underline" target="_blank">Disclaimer</Link>.
          </span>
        </label>

        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        {message && <p className="text-sm font-semibold text-[#0f7a3d]">{message}</p>}

        <GradientButton tone="red" type="submit" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </GradientButton>
      </form>
    </AuthShell>
  );
}
