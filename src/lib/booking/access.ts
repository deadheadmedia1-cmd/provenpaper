import { addMinutes } from "date-fns";
import { generateToken, hashToken } from "@/lib/crypto/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function mintAppointmentAccessGrant(
  admin: ReturnType<typeof getSupabaseAdmin>,
  input: { appointmentId: string; contactId: string; daysValid?: number },
): Promise<string> {
  const accessToken = generateToken();
  const { error } = await admin.from("participant_access_grants").insert({
    appointment_id: input.appointmentId,
    contact_id: input.contactId,
    token_hash: hashToken(accessToken),
    expires_at: addMinutes(new Date(), 60 * 24 * (input.daysValid ?? 14)).toISOString(),
  });
  if (error) throw new Error(error.message);
  return accessToken;
}
