import { scoreColor } from "@/lib/ui/score";

// Yuka-style circular score gauge. Pure presentational.
export function ScoreGauge({
  score,
  size = 210,
  label,
  sublabel,
}: {
  score: number;
  size?: number;
  label?: string;
  sublabel?: string;
}) {
  const c = scoreColor(score);
  const pct = Math.max(0, Math.min(100, score));
  const inner = Math.round(size * 0.74);

  return (
    <div className="flex flex-col items-center">
      <div
        className="flex items-center justify-center rounded-full"
        style={{ width: size, height: size, background: `conic-gradient(${c.main} 0 ${pct}%, ${c.track} ${pct}% 100%)` }}
      >
        <div
          className="flex flex-col items-center justify-center rounded-full bg-white"
          style={{ width: inner, height: inner }}
        >
          <span className="font-display text-[52px] font-extrabold leading-none text-[#111827]">{Math.round(score)}</span>
          <span className="text-xs font-semibold text-[#8a909a]">/ 100</span>
        </div>
      </div>
      {label && <p className="mt-3 font-display text-xl font-extrabold" style={{ color: c.main }}>{label}</p>}
      {sublabel && <p className="mt-0.5 text-center text-sm text-[#6B7280]">{sublabel}</p>}
    </div>
  );
}
