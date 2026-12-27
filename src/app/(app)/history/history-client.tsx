"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Stethoscope, Mic, Camera, ReceiptText, Wrench, Trash2, ChevronDown, Clock, ArrowRight } from "lucide-react";
import { Screen, Sheet, Card, PageHeader } from "@/components/yuka/kit";
import { ReportView, ResultShareBar, type ShareReport } from "@/components/yuka/share-bar";
import { useI18n } from "@/components/i18n-provider";
import { haptic } from "@/lib/haptic";

type Kind = "symptom" | "audio" | "photo" | "devis" | "repair_estimate";
interface Entry {
  id: string;
  kind: Kind;
  title: string | null;
  result: ShareReport | null;
  vehicle_id: string | null;
  created_at: string;
}

const KIND: Record<Kind, { icon: React.ComponentType<{ className?: string }>; fr: string; en: string; tone: string }> = {
  symptom: { icon: Stethoscope, fr: "Diagnostic", en: "Diagnosis", tone: "#e5114e" },
  audio: { icon: Mic, fr: "Analyse sonore", en: "Sound analysis", tone: "#e5114e" },
  photo: { icon: Camera, fr: "Analyse photo", en: "Photo analysis", tone: "#e5114e" },
  devis: { icon: ReceiptText, fr: "Devis vérifié", en: "Quote check", tone: "#d97706" },
  repair_estimate: { icon: Wrench, fr: "Estimation réparation", en: "Repair estimate", tone: "#2563eb" },
};
const VTONE: Record<string, string> = { good: "#12a150", warn: "#d97706", bad: "#e5114e" };

export function HistoryClient({ initial }: { initial: Entry[] }) {
  const { locale } = useI18n();
  const fr = locale === "fr";
  const [entries, setEntries] = useState<Entry[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function remove(id: string) {
    setDeleting(id);
    haptic(10);
    const prev = entries;
    setEntries((e) => e.filter((x) => x.id !== id)); // optimistic
    try {
      const res = await fetch(`/api/garage/history/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setEntries(prev); // restore on failure
    } finally {
      setDeleting(null);
    }
  }

  // Group by relative day for a readable timeline.
  const groups = useMemo(() => {
    const dayLabel = (iso: string) => {
      const d = new Date(iso);
      const today = new Date();
      const yest = new Date();
      yest.setDate(today.getDate() - 1);
      const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
      if (same(d, today)) return fr ? "Aujourd'hui" : "Today";
      if (same(d, yest)) return fr ? "Hier" : "Yesterday";
      return d.toLocaleDateString(fr ? "fr-FR" : "en-US", { day: "numeric", month: "long", year: "numeric" });
    };
    const map = new Map<string, Entry[]>();
    for (const e of entries) {
      const k = dayLabel(e.created_at);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return [...map.entries()];
  }, [entries, fr]);

  const time = (iso: string) => new Date(iso).toLocaleTimeString(fr ? "fr-FR" : "en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <Screen>
      <Sheet>
        <PageHeader
          icon={Clock}
          title={fr ? "Mon historique" : "My history"}
          subtitle={fr ? "Tes analyses passées — à revoir ou repartager." : "Your past analyses — review or re-share."}
        />

        {entries.length === 0 ? (
          <Card className="mt-4 p-6 text-center">
            <p className="text-sm text-[#6B7280]">
              {fr ? "Aucune analyse pour l'instant. Lance un diagnostic, vérifie un devis ou estime une réparation." : "No analyses yet. Run a diagnosis, check a quote or estimate a repair."}
            </p>
            <Link href="/diagnostic" onClick={() => haptic(6)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#e5114e]">
              {fr ? "Commencer" : "Get started"} <ArrowRight className="size-4" />
            </Link>
          </Card>
        ) : (
          <div className="mt-4 space-y-5">
            {groups.map(([day, items]) => (
              <div key={day}>
                <p className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#9aa3af]">{day}</p>
                <div className="space-y-2">
                  {items.map((e) => {
                    const meta = KIND[e.kind];
                    const Icon = meta.icon;
                    const isOpen = open === e.id;
                    const rep = e.result;
                    return (
                      <Card key={e.id} className="overflow-hidden">
                        <button
                          className="flex w-full items-center gap-3 p-3.5 text-left transition-transform active:scale-[0.99]"
                          onClick={() => { haptic(6); setOpen(isOpen ? null : e.id); }}
                        >
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: meta.tone }}>
                            <Icon className="size-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-[#111827]">{e.title || (fr ? meta.fr : meta.en)}</span>
                            <span className="mt-0.5 flex items-center gap-2">
                              <span className="text-[11px] text-[#9aa3af]">{fr ? meta.fr : meta.en} · {time(e.created_at)}</span>
                              {rep?.verdict && (
                                <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white" style={{ background: VTONE[rep.verdict.tone] }}>
                                  {rep.verdict.label}
                                </span>
                              )}
                            </span>
                          </span>
                          <ChevronDown className={"size-5 shrink-0 text-[#c2c8d2] transition-transform " + (isOpen ? "rotate-180" : "")} />
                        </button>

                        {isOpen && rep && (
                          <div className="border-t border-[#f1f2f4] p-3.5">
                            <ReportView report={rep} />
                            <div className="mt-3"><ResultShareBar report={rep} locale={locale} /></div>
                            <button
                              onClick={() => remove(e.id)}
                              disabled={deleting === e.id}
                              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-bold text-[#e5114e] disabled:opacity-50"
                            >
                              <Trash2 className="size-4" /> {fr ? "Supprimer" : "Delete"}
                            </button>
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </Sheet>
    </Screen>
  );
}
