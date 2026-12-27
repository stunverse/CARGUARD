// =====================================================================
// CarGuard AI — acoustic DSP self-test (deterministic, no API key)
//
//   npm run eval:audio
//
// Feeds synthetic signals with known properties through the SAME analysis used
// on real recordings (analyzeSamples) and asserts the measurements. Guards the
// acoustic layer against regressions. Exits non-zero on any failure.
// =====================================================================

import { analyzeSamples } from "@/lib/audio/features";

const SR = 44100;
const N = SR * 2; // 2 seconds

function sine(freq: number, amp = 0.5, n = N): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = amp * Math.sin((2 * Math.PI * freq * i) / SR);
  return out;
}

let failures = 0;
function check(name: string, cond: boolean, detail: string) {
  console.log(`${cond ? "✅" : "❌"}  ${name} — ${detail}`);
  if (!cond) failures++;
}

// 1) Dominant frequency accuracy (±15 Hz ~ one FFT bin).
for (const f of [120, 1000, 5000]) {
  const r = analyzeSamples(sine(f), SR);
  check(`dominant freq ${f}Hz`, !!r && Math.abs(r.dominantFreqHz - f) <= 15, `got ${r?.dominantFreqHz}Hz`);
}

// 2) Band placement: a 120 Hz idle tone sits in the LOW band.
{
  const r = analyzeSamples(sine(120), SR);
  check("120Hz → low band dominant", !!r && r.bandEnergyPct.low > 50, `low=${r?.bandEnergyPct.low}%`);
}

// 3) A 5 kHz tone (rattle-like) sits in the HIGH band.
{
  const r = analyzeSamples(sine(5000), SR);
  check("5kHz → high band dominant", !!r && r.bandEnergyPct.high > 50, `high=${r?.bandEnergyPct.high}%`);
}

// 4) Rev detection: quiet idle first half, loud burst second half.
{
  const quiet = sine(120, 0.08, N / 2);
  const loud = sine(120, 0.6, N / 2);
  const sig = new Float32Array(N);
  sig.set(quiet, 0);
  sig.set(loud, N / 2);
  const r = analyzeSamples(sig, SR);
  check("rev detected on loud burst", !!r && r.loudness.revDetected, `revDetected=${r?.loudness.revDetected}, range=${r?.loudness.dynamicRangeDb}dB`);
}

// 5) Steady tone → NO rev (low dynamic range).
{
  const r = analyzeSamples(sine(900, 0.5), SR);
  check("steady tone → no rev", !!r && !r.loudness.revDetected, `revDetected=${r?.loudness.revDetected}`);
}

console.log(`\n${failures === 0 ? "✅ acoustic self-test passed" : `❌ ${failures} assertion(s) failed`}\n`);
if (failures > 0) process.exit(1);
