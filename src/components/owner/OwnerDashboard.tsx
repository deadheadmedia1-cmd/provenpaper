"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import Toast, { useToast } from "@/components/Toast";
import { OwnerRonGate } from "@/components/owner/OwnerRonGate";
import { OwnerServiceStatus } from "@/components/owner/OwnerServiceStatus";
import { OwnerNav } from "@/components/owner/OwnerNav";
import { OwnerOverview } from "@/components/owner/OwnerOverview";
import { OwnerBookings } from "@/components/owner/OwnerBookings";
import { OwnerCalendar } from "@/components/owner/OwnerCalendar";
import { OwnerCustomers } from "@/components/owner/OwnerCustomers";
import { OwnerQuotes } from "@/components/owner/OwnerQuotes";
import { OwnerPricing } from "@/components/owner/OwnerPricing";
import { OwnerAvailability } from "@/components/owner/OwnerAvailability";
import { OwnerPayments } from "@/components/owner/OwnerPayments";
import { OwnerAnalytics } from "@/components/owner/OwnerAnalytics";
import { OwnerSettings } from "@/components/owner/OwnerSettings";
import {
  isOwnerSection,
  type OwnerSection,
} from "@/components/owner/owner-sections";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function OwnerDashboard() {
  const [section, setSection] = useState<OwnerSection>("overview");
  const [error, setError] = useState("");
  const [quoteAppointmentId, setQuoteAppointmentId] = useState<string>();
  const { toast, ticket, show, dismiss } = useToast();

  function onError(message: string) {
    setError(message);
    if (message) {
      show({
        tone: "error",
        title: "Couldn’t complete that",
        detail: message,
        durationMs: 8000,
      });
    }
  }

  function onNotice(next: Parameters<typeof show>[0]) {
    if (next.tone !== "error") setError("");
    show(next);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("s");
    if (isOwnerSection(requested)) setSection(requested);
  }, []);

  function go(next: OwnerSection, appointmentId?: string) {
    setError("");
    setSection(next);
    if (appointmentId) setQuoteAppointmentId(appointmentId);
    const url = new URL(window.location.href);
    url.searchParams.set("s", next);
    window.history.replaceState({}, "", url);
  }

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    window.location.reload();
  }

  return (
    <div>
      <Toast toast={toast} ticket={ticket} onDismiss={dismiss} />
      <div className="portal-card owner-shell-head">
        <div className="portal-card-head">
          <div className="portal-card-head-copy">
            <div className="portal-card-title-row">
              <span className="portal-card-icon" aria-hidden="true">
                <Icon name="calendar" size={20} />
              </span>
              <h2>Owner operations</h2>
            </div>
            <p className="portal-meta">
              One shared calendar. Holds expire automatically. Never treat a
              hold or a sent quote as a confirmed appointment.
            </p>
          </div>
          <button className="portal-ghost-btn" type="button" onClick={signOut}>
            Sign out
          </button>
        </div>
        <OwnerNav section={section} onChange={(next) => go(next)} />
        {error ? (
          <p className="owner-alert" role="alert">
            <Icon name="shield" size={16} />
            <span>{error}</span>
          </p>
        ) : null}
      </div>

      {section === "overview" ? (
        <OwnerOverview
          onOpenSection={(next) => go(next)}
        />
      ) : null}
      {section === "bookings" ? (
        <>
          <OwnerRonGate onError={onError} />
          <OwnerBookings
            onError={onError}
            focusId={quoteAppointmentId}
            onComposeQuote={(id) => go("quotes", id)}
          />
        </>
      ) : null}
      {section === "calendar" ? <OwnerCalendar onError={onError} /> : null}
      {section === "customers" ? <OwnerCustomers onError={onError} /> : null}
      {section === "quotes" ? (
        <OwnerQuotes
          onError={onError}
          onNotice={onNotice}
          appointmentId={quoteAppointmentId}
        />
      ) : null}
      {section === "services" ? <OwnerServiceStatus onError={onError} /> : null}
      {section === "pricing" ? <OwnerPricing onError={onError} /> : null}
      {section === "availability" ? (
        <OwnerAvailability onError={onError} />
      ) : null}
      {section === "payments" ? <OwnerPayments onError={onError} /> : null}
      {section === "analytics" ? <OwnerAnalytics onError={onError} /> : null}
      {section === "settings" ? <OwnerSettings onError={onError} /> : null}
    </div>
  );
}
