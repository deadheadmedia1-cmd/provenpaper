import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireOwner() {
  if (!hasSupabaseAdmin()) throw new Error("Supabase not configured");
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  const admin = getSupabaseAdmin();
  const { data: role } = await admin
    .from("staff_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!role || !["owner", "staff"].includes(role.role)) {
    throw new Error("Owner access required");
  }
  return { user, admin };
}
