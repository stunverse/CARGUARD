import { cn } from "@/lib/utils";

// Shimmer placeholder block. Compose these to mimic the shape of a result
// while an async request is in flight — feels faster than a bare spinner.
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("cg-skeleton", className)} aria-hidden />;
}

// Entrance wrapper: fades + rises its children on mount. Use `index` to stagger
// a list (each card starts 60ms after the previous). Respects reduced-motion.
export function Rise({
  index = 0,
  className,
  children,
  as: Tag = "div",
}: {
  index?: number;
  className?: string;
  children: React.ReactNode;
  as?: "div" | "li" | "section";
}) {
  return (
    <Tag className={cn("cg-rise", className)} style={{ animationDelay: `${index * 60}ms` }}>
      {children}
    </Tag>
  );
}

// Loading placeholder shaped like a typical result: a summary block on top and
// a few detail rows below. Shared across the daily tools.
export function ResultSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {/* summary block */}
      <div className="rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      </div>
      {/* detail rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-5/6" />
        </div>
      ))}
    </div>
  );
}
