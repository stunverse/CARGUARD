// =====================================================================
// CarGuard AI — client-side acoustic feature extraction (no dependency)
//
// Decodes a recorded/uploaded engine clip with the Web Audio API and computes
// a compact set of robust, honest acoustic measurements. These are sent to the
// diagnosis model as GROUNDING so it reasons from measurable facts ("high-band
// energy 31%, dominant 92 Hz, rev detected") instead of a vague impression —
// which materially improves reliability. Runs in the browser / WebView only.
// =====================================================================

export interface AudioFeatures {
  durationSec: number;
  sampleRate: number;
  /** Loudness dynamics across the clip. */
  loudness: {
    peak: number; // 0-1
    median: number; // 0-1
    dynamicRangeDb: number; // peak vs median, in dB
    revDetected: boolean; // a clear loud burst (engine revved) present
  };
  spectralCentroidHz: number; // "brightness" — rises with whines/scrapes
  dominantFreqHz: number; // strongest frequency (ignoring sub-40Hz rumble)
  /** Share of energy per band, %. High/veryHigh carry knock, rattle, hiss. */
  bandEnergyPct: { low: number; mid: number; high: number; veryHigh: number };
  /** Fluctuation of high-band energy over time — a proxy for rattle/knock. */
  roughness: number; // 0-100
}

// Iterative radix-2 Cooley–Tukey FFT (in-place). re/im length must be a power of 2.
function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = i + k + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

const FFT_SIZE = 4096;
const WINDOWS = 10; // windows averaged across the clip

export async function extractAudioFeatures(bytes: ArrayBuffer): Promise<AudioFeatures | null> {
  if (typeof window === "undefined") return null;
  type Ctor = new () => AudioContext;
  const Ctx: Ctor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
  if (!Ctx) return null;

  let ctx: AudioContext | null = null;
  try {
    ctx = new Ctx();
    // decodeAudioData consumes the buffer; pass a copy.
    const buf = await ctx.decodeAudioData(bytes.slice(0));
    return analyzeSamples(buf.getChannelData(0), buf.sampleRate);
  } catch {
    return null;
  } finally {
    try {
      await ctx?.close();
    } catch {
      /* ignore */
    }
  }
}

// Pure computation on raw mono PCM samples — no browser APIs, so it runs in Node
// too (used by the acoustic self-test). Returns null if the clip is too short.
export function analyzeSamples(ch: Float32Array, sr: number): AudioFeatures | null {
  {
    const dur = ch.length / sr;
    if (ch.length < FFT_SIZE) return null;

    // ---- Loudness envelope (20ms frames) ----
    const frame = Math.max(1, Math.floor(sr * 0.02));
    const rms: number[] = [];
    for (let i = 0; i + frame <= ch.length; i += frame) {
      let s = 0;
      for (let k = 0; k < frame; k++) s += ch[i + k] * ch[i + k];
      rms.push(Math.sqrt(s / frame));
    }
    const sorted = [...rms].sort((a, b) => a - b);
    const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] || 1e-6;
    const median = at(0.5);
    const peak = sorted[sorted.length - 1] || 1e-6;
    // Idle floor = low percentile, robust even when the rev occupies much of the
    // clip (the median would then sit inside the loud section and hide the rev).
    const idleFloor = Math.max(at(0.25), 1e-6);
    const dynamicRangeDb = 20 * Math.log10(peak / idleFloor);
    // Rev = a loud burst well above the idle floor, present in the back half.
    const half = Math.floor(rms.length / 2);
    const backMax = Math.max(...rms.slice(half), 0);
    const revDetected = peak / idleFloor > 2.5 && backMax > idleFloor * 2.2;

    // ---- Averaged magnitude spectrum ----
    const mag = new Float32Array(FFT_SIZE / 2);
    const hann = new Float32Array(FFT_SIZE);
    for (let i = 0; i < FFT_SIZE; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)));
    const maxStart = ch.length - FFT_SIZE;
    const step = Math.max(1, Math.floor(maxStart / (WINDOWS - 1)));
    let used = 0;
    const highBandPerWindow: number[] = [];
    for (let w = 0; w < WINDOWS; w++) {
      const start = Math.min(w * step, maxStart);
      const re = new Float32Array(FFT_SIZE);
      const im = new Float32Array(FFT_SIZE);
      for (let i = 0; i < FFT_SIZE; i++) re[i] = ch[start + i] * hann[i];
      fft(re, im);
      let highE = 0;
      let totE = 0;
      for (let b = 0; b < FFT_SIZE / 2; b++) {
        const m = Math.sqrt(re[b] * re[b] + im[b] * im[b]);
        mag[b] += m;
        const f = (b * sr) / FFT_SIZE;
        totE += m * m;
        if (f >= 2000) highE += m * m;
      }
      if (totE > 0) highBandPerWindow.push(highE / totE);
      used++;
    }
    for (let b = 0; b < mag.length; b++) mag[b] /= used;

    // ---- Spectral descriptors ----
    let weighted = 0;
    let total = 0;
    let domBin = 0;
    let domMag = 0;
    const band = { low: 0, mid: 0, high: 0, veryHigh: 0 };
    const minBin = Math.ceil((40 * FFT_SIZE) / sr); // ignore sub-40Hz rumble
    for (let b = 1; b < mag.length; b++) {
      const f = (b * sr) / FFT_SIZE;
      const m = mag[b];
      const e = m * m;
      weighted += f * m;
      total += m;
      if (b >= minBin && m > domMag) {
        domMag = m;
        domBin = b;
      }
      if (f < 200) band.low += e;
      else if (f < 2000) band.mid += e;
      else if (f < 8000) band.high += e;
      else band.veryHigh += e;
    }
    const bandTotal = band.low + band.mid + band.high + band.veryHigh || 1;
    const pct = (x: number) => Math.round((x / bandTotal) * 100);

    // Roughness = variability of high-band energy across time (rattle/knock).
    const hbMean = highBandPerWindow.reduce((a, b) => a + b, 0) / (highBandPerWindow.length || 1);
    const hbVar =
      highBandPerWindow.reduce((a, b) => a + (b - hbMean) * (b - hbMean), 0) /
      (highBandPerWindow.length || 1);
    const roughness = Math.min(100, Math.round(Math.sqrt(hbVar) * 400));

    return {
      durationSec: Math.round(dur * 10) / 10,
      sampleRate: sr,
      loudness: {
        peak: Math.round(peak * 1000) / 1000,
        median: Math.round(median * 1000) / 1000,
        dynamicRangeDb: Math.round(dynamicRangeDb * 10) / 10,
        revDetected,
      },
      spectralCentroidHz: Math.round(weighted / Math.max(total, 1e-6)),
      dominantFreqHz: Math.round((domBin * sr) / FFT_SIZE),
      bandEnergyPct: { low: pct(band.low), mid: pct(band.mid), high: pct(band.high), veryHigh: pct(band.veryHigh) },
      roughness,
    };
  }
}

// Compact human/LLM-readable summary of the measurements (locale-aware label).
export function describeAudioFeatures(f: AudioFeatures, fr: boolean): string {
  const l = f.loudness;
  return [
    `${fr ? "Mesures acoustiques" : "Acoustic measurements"} (${f.durationSec}s @ ${f.sampleRate}Hz):`,
    `- ${fr ? "fréquence dominante" : "dominant frequency"}: ${f.dominantFreqHz} Hz`,
    `- ${fr ? "centroïde spectral" : "spectral centroid"}: ${f.spectralCentroidHz} Hz`,
    `- ${fr ? "répartition d'énergie" : "energy split"}: low ${f.bandEnergyPct.low}% / mid ${f.bandEnergyPct.mid}% / high ${f.bandEnergyPct.high}% / vhigh ${f.bandEnergyPct.veryHigh}%`,
    `- ${fr ? "dynamique" : "dynamics"}: ${l.dynamicRangeDb} dB, ${fr ? "montée en régime" : "rev"} ${l.revDetected ? (fr ? "détectée" : "detected") : (fr ? "non détectée" : "not detected")}`,
    `- ${fr ? "rugosité haute-fréquence (cliquetis/roulement)" : "high-band roughness (rattle/knock proxy)"}: ${f.roughness}/100`,
  ].join("\n");
}
