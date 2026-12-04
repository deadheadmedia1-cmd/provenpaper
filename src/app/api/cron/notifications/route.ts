import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/config/env";
import { processNotificationJobs } from "@/lib/email/resend";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const env = getServerEnv();
  const auth = request.headers.get("authorization");
  const expected = env.cronSecret;
  if (!expected || auth !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    let released = 0;
    if (getServerEnv().supabaseServiceRoleKey) {
      const { releaseExpiredHolds } = await import("@/lib/availability/holds");
      released = await releaseExpiredHolds();
    }
    const result = await processNotificationJobs(25);
    return NextResponse.json({ ...result, releasedHolds: released });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  return POST(request);
}
