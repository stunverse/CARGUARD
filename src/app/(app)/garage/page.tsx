import { createClient } from "@/lib/supabase/server";
import { GarageClient } from "./garage-client";

export const metadata = { title: "Mon véhicule — CarGuard" };

export default async function GaragePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: vehicles }, { data: reminders }] = await Promise.all([
    supabase.from("owner_vehicles").select("*")
      .order("is_primary", { ascending: false }).order("created_at", { ascending: true }),
    supabase.from("maintenance_reminders").select("*")
      .order("created_at", { ascending: true }),
  ]);

  return (
    <GarageClient
      initialVehicles={vehicles ?? []}
      initialReminders={reminders ?? []}
      userEmail={user?.email ?? ""}
    />
  );
}
