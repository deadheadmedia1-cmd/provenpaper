import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function releaseExpiredHolds(): Promise<number> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("reservations")
    .update({ status: "released" })
    .eq("status", "hold")
    .lte("hold_expires_at", new Date().toISOString())
    .select("id");
  if (error) return 0;
  return data?.length || 0;
}
