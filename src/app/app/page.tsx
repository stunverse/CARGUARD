import Link from "next/link";
import { Stethoscope, ReceiptText, Wrench, Search, Car, ChevronRight } from "lucide-react";
import { Screen, Hero, Sheet, Card, IconChip, SectionLabel } from "@/components/yuka/kit";
import { getServerLocale } from "@/lib/i18n-server";

export const metadata = {
  title: "CarGuard AI — Know what's wrong. Pay the fair price.",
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

export default async function AppHubPage() {
  const locale = await getServerLocale();
  const fr = locale === "fr";
  return (
    <Screen>
      <Hero
        top={<IconChip icon={Car} tone="red" size={64} />}
        title="CarGuard AI"
        subtitle={fr ? "Sache ce que ta voiture a. Paie le juste prix." : "Know what's wrong with your car. Pay the fair price."}
      />
      <Sheet>
        <SectionLabel className="mb-3">{fr ? "Ma voiture au quotidien" : "My car, every day"}</SectionLabel>
        <div className="space-y-3">
          <Tile href="/diagnostic" icon={Stethoscope} title={fr ? "Diagnostiquer une panne" : "Diagnose a fault"} desc={fr ? "Bruit, voyant ou symptôme → cause + prix juste" : "Noise, light or symptom → cause + fair price"} tone="red" />
          <Tile href="/devis" icon={ReceiptText} title={fr ? "Vérifier un devis" : "Check a quote"} desc={fr ? "Photographie-le, on traque la surfacturation" : "Snap it, we hunt down the overcharging"} tone="orange" />
          <Tile href="/repair-estimate" icon={Wrench} title={fr ? "Prix d'une réparation" : "Repair price"} desc={fr ? "Pièce + main-d'œuvre pour ton modèle exact" : "Parts + labor for your exact model"} tone="blue" />
        </div>

        <SectionLabel className="mb-3 mt-7">{fr ? "Avant d'acheter" : "Before you buy"}</SectionLabel>
        <div className="space-y-3">
          <Tile href="/report-example" icon={Search} title={fr ? "Inspecter avant d'acheter" : "Inspect before buying"} desc={fr ? "Détecte les vices cachés d'une occasion" : "Spot the hidden faults of a used car"} tone="dark" />
        </div>

        <p className="mt-8 text-center text-[11px] leading-relaxed text-[#9AA3AF]">
          {fr ? "Outil de pré-diagnostic indicatif. Ne remplace pas un professionnel." : "Indicative pre-diagnostic tool. Does not replace a professional."}
        </p>
      </Sheet>
    </Screen>
  );
}
