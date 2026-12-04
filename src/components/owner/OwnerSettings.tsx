"use client";
import { useEffect, useState, useTransition } from "react";
import { listFailedNotificationsAction } from "@/app/actions/owner";
import { listOwnerSettingsAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";

export function OwnerSettings({ onError }: { onError: (message: string) => void }) {
  const [settings, setSettings] = useState<
    NonNullable<Awaited<ReturnType<typeof listOwnerSettingsAction>>["settings"]> | null
  >(null);
  const [failures, setFailures] = useState<
    Awaited<ReturnType<typeof listFailedNotificationsAction>>["items"]
  >([]);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const [s, f] = await Promise.all([
        listOwnerSettingsAction(),
        listFailedNotificationsAction(),
      ]);
      if (!s.ok) onError(s.error);
      setSettings(s.settings);
      setFailures(f.items);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="portal-card">
        <div className="portal-card-title-row">
          <span className="portal-card-icon" aria-hidden="true">
            <Icon name="lock" size={20} />
          </span>
          <h2>Settings</h2>
        </div>
        {pending && !settings ? <p className="slot-loading">Loading settings…</p> : null}
        {settings ? (
          <dl className="appointment-facts">
            <div>
              <dt>Timezone</dt>
              <dd>{settings.timezone}</dd>
            </div>
            <div>
              <dt>RON live flag</dt>
              <dd>{settings.ronLive ? "Enabled" : "Gated — registration still required"}</dd>
            </div>
            <div>
              <dt>Stripe live charging</dt>
              <dd>{settings.stripeLiveCharging ? "On" : "Off"}</dd>
            </div>
            <div>
              <dt>Search indexing</dt>
              <dd>
                {settings.indexing
                  ? "Allowed — only after verified NAP and real reviews"
                  : "Blocked (noindex). Keep this until launch."}
              </dd>
            </div>
            <div>
              <dt>Customer reschedule</dt>
              <dd>
                {settings.customerReschedule
                  ? "On — new times are holds, never self-confirmed"
                  : "Off"}
              </dd>
            </div>
            <div>
              <dt>Business accounts</dt>
              <dd>
                {settings.businessAccounts
                  ? "Enabled"
                  : "Flagged off — tables exist, no public B2B portal"}
              </dd>
            </div>
          </dl>
        ) : null}
        <p className="portal-meta">
          Booking windows, daily cap, and hold length are edited under
          Availability. Service honesty status stays under Services. RON enablement
          remains on the Bookings / RON gate card.
        </p>
      </div>
      <div className="portal-card">
        <div className="portal-card-title-row">
          <span className="portal-card-icon" aria-hidden="true">
            <Icon name="shield" size={20} />
          </span>
          <h2>Failed notifications</h2>
        </div>
        <p className="portal-meta">
          Delivery errors from Resend jobs. Fix credentials, then re-run the
          notification cron.
        </p>
        {!failures.length ? (
          <div className="portal-empty">No failures.</div>
        ) : (
          <ul className="portal-fail-list">
            {failures.map((f) => (
              <li key={f.id}>
                <span className={`status-pill ${f.status}`}>{f.status}</span>
                <span>
                  {f.template_key} → {f.to_email}
                  {f.last_error ? `: ${f.last_error}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
