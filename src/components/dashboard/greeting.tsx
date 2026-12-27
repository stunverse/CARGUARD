"use client";

import { useEffect, useState } from "react";

// Time-of-day greeting computed from the user's LOCAL time (the server only
// knows UTC), optionally with their first name. Renders a stable default on the
// server to avoid hydration mismatch, then refines on mount.
export function Greeting({ name, fr }: { name?: string | null; fr: boolean }) {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);

  let word: string;
  if (hour === null) word = fr ? "Bonjour" : "Hello";
  else if (hour < 12) word = fr ? "Bonjour" : "Good morning";
  else if (hour < 18) word = fr ? "Bon après-midi" : "Good afternoon";
  else word = fr ? "Bonsoir" : "Good evening";

  return (
    <p className="text-sm font-bold text-white/55">
      {word}
      {name ? `, ${name}` : ""} 👋
    </p>
  );
}
