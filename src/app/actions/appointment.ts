"use server";

import { revalidatePath } from "next/cache";
import {
  requestCustomerCancel,
  requestCustomerReschedule,
} from "@/lib/booking/manage";

export async function rescheduleAppointmentAction(input: {
  token: string;
  startsAt: string;
}) {
  try {
    const result = await requestCustomerReschedule(input);
    if (result.ok) revalidatePath(`/appointment/${input.token}/`);
    return result;
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Could not reschedule this request.",
    };
  }
}

export async function cancelAppointmentAction(input: { token: string }) {
  try {
    const result = await requestCustomerCancel(input);
    if (result.ok) revalidatePath(`/appointment/${input.token}/`);
    return result;
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Could not cancel this request.",
    };
  }
}
