import Link from "next/link";
import { Stethoscope, ReceiptText, Wrench, Search, Car, ChevronRight } from "lucide-react";
import { Screen, Hero, Sheet, Card, IconChip, SectionLabel } from "@/components/yuka/kit";

export const metadata = {
  title: "CarGuard AI — Sache ce que ta voiture a. Paie le juste prix.",
};

function Tile({
  href, icon, title, desc, tone = "dark",
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  tone?: "red" | "dark" | "green" | "orange" | "blue";
}) {
  return (
    <Link href={href}>
      <Card className="flex items-center gap-4 p-4 transition-transform active:scale-[0.99]">
        <IconChip icon={icon} tone={tone} size={52} />
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold text-[#111827]">{title}</span>
          <span className="mt-0.5 block text-sm leading-snug text-[#6B7280]">{desc}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-[#c2c8d2]" />
      </Card>
    </Link>
  );
}

export default function AppHubPage() {
  return (
    <Screen>
      <Hero
        top={<IconChip icon={Car} tone="red" size={64} />}
        title="CarGuard AI"
        subtitle="Sache ce que ta voiture a. Paie le juste prix."
      />
      <Sheet>
        <SectionLabel className="mb-3">Ma voiture au quotidien</SectionLabel>
        <div className="space-y-3">
          <Tile href="/diagnostic" icon={Stethoscope} title="Diagnostiquer une panne" desc="Bruit, voyant ou symptôme → cause + prix juste" tone="red" />
          <Tile href="/devis" icon={ReceiptText} title="Vérifier un devis" desc="Photographie-le, on traque la surfacturation" tone="orange" />
          <Tile href="/repair-estimate" icon={Wrench} title="Prix d'une réparation" desc="Pièce + main-d'œuvre pour ton modèle exact" tone="blue" />
        </div>

        <SectionLabel className="mb-3 mt-7">Avant d'acheter</SectionLabel>
        <div className="space-y-3">
          <Tile href="/report-example" icon={Search} title="Inspecter avant d'acheter" desc="Détecte les vices cachés d'une occasion" tone="dark" />
        </div>

        <p className="mt-8 text-center text-[11px] leading-relaxed text-[#9AA3AF]">
          Outil de pré-diagnostic indicatif. Ne remplace pas un professionnel.
        </p>
      </Sheet>
    </Screen>
  );
}
