import Link from "next/link";
import { hashToken } from "@/lib/crypto/tokens";
import { decryptSecret } from "@/lib/crypto/secrets";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import {
  appointmentStatusLabels,
  formatMoneyCents,
  serviceNames,
  type Service,
} from "@/lib/site-config";
import { Brand, Icon } from "@/components/Icon";
import { RonSigningRoom } from "@/components/appointment/RonSigningRoom";
import { QuoteRespond } from "@/components/appointment/QuoteRespond";
import { ReschedulePanel } from "@/components/appointment/ReschedulePanel";
import { CancelAppointment } from "@/components/appointment/CancelAppointment";
import { RonPipeline } from "@/components/RonPipeline";
import {
  canCustomerCancel,
  canCustomerReschedule,
} from "@/lib/booking/lifecycle";
import { providerDisplayName } from "@/lib/ron/providers";
import {
  canRevealRonJoinLink,
  hasAcceptedRonQuote,
  ronPipelineStep,
} from "@/lib/ron/flow";

export const dynamic = "force-dynamic";

function AppointmentShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="portal-shell">
      <header className="portal-header">
        <Brand light href="/" />
        <Link href="/">Home</Link>
      </header>
      <main className="portal-main portal-main-appointment">{children}</main>
    </div>
  );
}

export default async function AppointmentAccessPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!hasSupabaseAdmin()) {
    return (
      <AppointmentShell>
        <div className="portal-card">
          <h2>Appointment access unavailable</h2>
          <p className="portal-lead">Backend is not configured.</p>
          <Link className="button button-navy" href="/">
            Return home
          </Link>
        </div>
      </AppointmentShell>
    );
  }

  const admin = getSupabaseAdmin();
  const { data: grant } = await admin
    .from("participant_access_grants")
    .select("*")
    .eq("token_hash", hashToken(token))
    .is("revoked_at", null)
    .maybeSingle();

  if (!grant || new Date(grant.expires_at) < new Date()) {
    return (
      <AppointmentShell>
        <div className="portal-card">
          <h2>Link expired or invalid</h2>
          <p className="portal-lead">
            Request a new link from the notary, or submit a fresh booking
            request.
          </p>
          <Link className="button button-navy" href="/">
            Return home
          </Link>
        </div>
      </AppointmentShell>
    );
  }

  const { data: appointment } = await admin
    .from("appointments")
    .select(
      "*, reservations(starts_at, ends_at, status, hold_expires_at), inquiries(request_kind, preferred_date, preferred_time_local), quotes(id, status, total_cents, note, created_at, quote_items(id, label, amount_cents, quantity, category))",
    )
    .eq("id", grant.appointment_id)
    .single();

  const reservation = Array.isArray(appointment?.reservations)
    ? appointment?.reservations[0]
    : appointment?.reservations;

  const serviceCode = (appointment?.service_code || "mobile") as Service;
  const status = String(appointment?.status || "requested");
  const statusLabel = appointmentStatusLabels[status] || status;
  const inquiry = Array.isArray(appointment?.inquiries)
    ? appointment?.inquiries[0]
    : appointment?.inquiries;
  const requestKind = String(inquiry?.request_kind || "scheduled");
  const isHold =
    reservation?.status === "hold" &&
    reservation.hold_expires_at &&
    new Date(reservation.hold_expires_at) > new Date();
  const whenLabel = reservation?.starts_at
    ? `${new Date(reservation.starts_at).toLocaleString("en-US", {
        timeZone: "America/New_York",
        dateStyle: "full",
        timeStyle: "short",
      })} ET`
    : inquiry?.preferred_date
      ? `${inquiry.preferred_date}${inquiry.preferred_time_local ? ` · ${inquiry.preferred_time_local}` : ""} — not a held time`
      : "Schedule pending";

  const { data: ronFlag } = await admin
    .from("business_settings")
    .select("value")
    .eq("key", "ron_live_enabled")
    .maybeSingle();
  const ronLive = ronFlag?.value === true;

  const quotes = Array.isArray(appointment?.quotes)
    ? appointment.quotes
    : appointment?.quotes
      ? [appointment.quotes]
      : [];
  const quoteAccepted = hasAcceptedRonQuote(
    quotes as Array<{ status?: string | null }>,
  );

  let ronSessionStatus: string | null = null;
  let ronEligibility: string | null = null;
  let signingRoomUrl: string | null = null;
  let providerLabel = "Proof";
  let ronStep: ReturnType<typeof ronPipelineStep> = "request";

  if (serviceCode === "online") {
    const { data: session } = await admin
      .from("ron_sessions")
      .select("status, eligibility_status")
      .eq("appointment_id", appointment.id)
      .maybeSingle();
    ronSessionStatus = session?.status || "unavailable";
    ronEligibility = session?.eligibility_status || "pending";

    const { data: providerRef } = await admin
      .from("provider_transaction_references")
      .select("provider_name, access_url_encrypted")
      .eq("appointment_id", appointment.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (providerRef?.provider_name) {
      providerLabel = providerDisplayName(providerRef.provider_name);
    }

    const latestQuoteStatus = quoteAccepted
      ? "accepted"
      : String(
          (
            [...quotes].sort((a, b) =>
              String((b as { created_at?: string }).created_at || "").localeCompare(
                String((a as { created_at?: string }).created_at || ""),
              ),
            )[0] as { status?: string } | undefined
          )?.status || "",
        ) || null;

    ronStep = ronPipelineStep({
      eligibility: ronEligibility,
      quoteStatus: latestQuoteStatus,
      appointmentStatus: status,
      sessionStatus: ronSessionStatus,
    });

    if (
      canRevealRonJoinLink({
        ronLive,
        eligibility: ronEligibility,
        quoteAccepted,
        appointmentStatus: status,
        sessionStatus: ronSessionStatus,
        hasAccessUrl: Boolean(providerRef?.access_url_encrypted),
      })
    ) {
      try {
        signingRoomUrl = decryptSecret(providerRef?.access_url_encrypted as string);
      } catch {
        signingRoomUrl = null;
      }
    }
  }
  const latestQuote = [...quotes].sort((a, b) =>
    String((b as { created_at?: string }).created_at || "").localeCompare(
      String((a as { created_at?: string }).created_at || ""),
    ),
  )[0] as
    | {
        id: string;
        status: string;
        total_cents: number;
        note?: string | null;
        quote_items?: unknown;
      }
    | undefined;

  const prepItems =
    serviceCode === "online"
      ? [
          {
            icon: "shield" as const,
            text: "Have a valid government-issued photo ID ready to present on camera.",
          },
          {
            icon: "video" as const,
            text: "Use a quiet, well-lit space with stable internet, camera, and microphone.",
          },
          {
            icon: "document" as const,
            text: "Do not sign until the notary instructs you during the live session.",
          },
          {
            icon: "spark" as const,
            text: "Join from the secure signing room link above when it appears — not from a forwarded email unless the notary asked you to.",
          },
        ]
      : [
          {
            icon: "shield" as const,
            text: "Bring a valid government-issued photo ID.",
          },
          {
            icon: "document" as const,
            text: "Do not sign documents before the notary instructs you.",
          },
          {
            icon: "home" as const,
            text: "Choose a quiet space with a flat writing surface.",
          },
        ];

  return (
    <AppointmentShell>
      <div className="portal-card appointment-card">
        <p className="portal-eyebrow">APPOINTMENT ACCESS</p>
        <h2>
          {requestKind === "scheduled" ? "Your appointment" : "Your request"}
        </h2>
        <div className="appointment-status-row">
          <span className={`status-pill ${status}`}>{statusLabel}</span>
          {isHold ? (
            <span className="appointment-hold-note">
              Time held for review — not confirmed
            </span>
          ) : !reservation?.starts_at ? (
            <span className="appointment-hold-note">
              Request received — we will follow up with availability. Not
              confirmed.
            </span>
          ) : null}
        </div>

        <dl className="appointment-facts">
          <div>
            <dt>
              <Icon name="document" size={20} />
              Service
            </dt>
            <dd>
              {serviceNames[serviceCode]}
              {appointment?.zone_name ? ` · ${appointment.zone_name}` : ""}
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="calendar" size={20} />
              Preferred time
            </dt>
            <dd>{whenLabel}</dd>
          </div>
          <div>
            <dt>
              <Icon name="spark" size={20} />
              {serviceCode === "loan" || serviceCode === "care"
                ? "Starting total"
                : "Notarial estimate"}
            </dt>
            <dd>
              {formatMoneyCents((appointment?.estimate_cents as number) || 0)}
              <small> — not a final total until accepted</small>
            </dd>
          </div>
        </dl>
        {appointment?.prep_notes ? (
          <p className="portal-lead" style={{ whiteSpace: "pre-wrap" }}>
            {String(appointment.prep_notes)}
          </p>
        ) : null}
      </div>

      {serviceCode === "online" ? (
        <div className="portal-card appointment-card">
          <p className="portal-eyebrow">ONLINE NOTARIZATION</p>
          <h2>Hosted session path</h2>
          <RonPipeline current={ronStep} />
          <p className="portal-meta">
            Eligibility review, an accepted itemized quote, and a confirmed time
            all come before a Proof joining link. Opening a room is not the
            completed notarization.
          </p>
        </div>
      ) : null}

      {latestQuote ? (
        <QuoteRespond token={token} quote={latestQuote} />
      ) : null}

      {canCustomerReschedule(status) ? (
        <ReschedulePanel
          token={token}
          serviceCode={serviceCode}
          reservationId={appointment?.reservation_id as string | null}
          currentWhen={whenLabel}
        />
      ) : null}

      {canCustomerCancel(status) ? <CancelAppointment token={token} /> : null}

      {serviceCode === "online" && (
        <RonSigningRoom
          ronLive={ronLive}
          providerLabel={providerLabel}
          sessionStatus={ronSessionStatus}
          signingRoomUrl={signingRoomUrl}
        />
      )}

      <div className="portal-card appointment-card">
        <p className="portal-eyebrow">BEFORE YOU MEET</p>
        <h2>Preparation</h2>
        <ul className="prep-list">
          {prepItems.map((item) => (
            <li key={item.text}>
              <span className="prep-list-icon" aria-hidden="true">
                <Icon name={item.icon} size={22} />
              </span>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </AppointmentShell>
  );
}
