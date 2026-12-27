import Link from "next/link";
import { Stethoscope, ReceiptText, Wrench, Search, Car, ChevronRight } from "lucide-react";

export const metadata = {
  title: "CarGuard AI — Sache ce que ta voiture a. Paie le juste prix.",
};

const RED = "linear-gradient(135deg,#FF2A2A,#E50914)";

function Tile({
  href, icon: Icon, title, desc, accent,
}: {
  href: string; icon: React.ComponentType<{ className?: string }>; title: string; desc: string; accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 transition-colors hover:bg-secondary"
    >
      <span
        className="flex size-12 shrink-0 items-center justify-center rounded-xl text-white"
        style={{ backgroundImage: accent ? RED : "linear-gradient(135deg,#1f2937,#111827)" }}
      >
        <Icon className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold text-[#111827]">{title}</span>
        <span className="block text-sm text-[#6B7280]">{desc}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-[#9AA3AF]" />
    </Link>
  );
}

export default function AppHubPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <div className="mx-auto w-full max-w-xl px-5 py-8">
        <div className="mb-7 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl text-white" style={{ backgroundImage: RED }}>
            <Car className="size-8" />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-[#111827]">CarGuard AI</h1>
          <p className="mt-1 text-sm text-[#6B7280]">Sache ce que ta voiture a. Paie le juste prix.</p>
        </div>

        {/* Face 1 — quotidien */}
        <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-[#9AA3AF]">Ma voiture au quotidien</p>
        <div className="space-y-3">
          <Tile href="/diagnostic" icon={Stethoscope} title="Diagnostiquer une panne" desc="Bruit, voyant ou symptôme → cause + prix juste" accent />
          <Tile href="/devis" icon={ReceiptText} title="Vérifier un devis" desc="Photographie-le, on traque la surfacturation" />
          <Tile href="/repair-estimate" icon={Wrench} title="Prix d'une réparation" desc="Pièce + main-d'œuvre pour ton modèle exact" />
        </div>

        {/* Face 2 — achat */}
        <p className="mb-2 mt-7 px-1 text-xs font-bold uppercase tracking-wide text-[#9AA3AF]">Avant d'acheter</p>
        <div className="space-y-3">
          <Tile href="/report-example" icon={Search} title="Inspecter avant d'acheter" desc="Détecte les vices cachés d'une occasion" />
        </div>

        <p className="mt-8 text-center text-[11px] leading-relaxed text-[#9AA3AF]">
          Outil de pré-diagnostic indicatif. Ne remplace pas un professionnel.
        </p>
      </div>
    </div>
  );
}
