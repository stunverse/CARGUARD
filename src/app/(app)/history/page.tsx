import { createClient } from "@/lib/supabase/server";
import { HistoryClient } from "./history-client";

export const metadata = { title: "My history — CarGuard" };

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data } = user
    ? await supabase
        .from("diagnosis_history")
        .select("id, kind, title, result, vehicle_id, created_at")
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  return <HistoryClient initial={data ?? []} />;
}
