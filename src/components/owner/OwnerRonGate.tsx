"use client";

import { useEffect, useState } from "react";
import {
  getRonLiveFlagOwnerAction,
  setRonLiveEnabledAction,
} from "@/app/actions/owner";
import { Icon } from "@/components/Icon";

type Props = {
  onError: (message: string) => void;
};

export function OwnerRonGate({ onError }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getRonLiveFlagOwnerAction().then((res) => {
      if (res.ok) setEnabled(res.enabled);
      setLoaded(true);
    });
  }, []);

  async function toggle(next: boolean) {
    setBusy(true);
    setNotice("");
    const result = await setRonLiveEnabledAction({
      enabled: next,
      acknowledged: next ? ack : true,
    });
    setBusy(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    setEnabled(next);
    if (!next) setAck(false);
    setNotice(
      next
        ? "Online booking is live. Customers can request RON appointments."
        : "Online booking is gated again. Mobile, loan, and care remain available.",
    );
  }

  return (
    <div className="portal-card owner-ron-gate">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="video" size={20} />
        </span>
        <div>
          <h2>Remote online notarization</h2>
          <p className="portal-meta">
            ProvenPaper books and preps → eligibility and quote → you run the
            session in Proof NST.
          </p>
        </div>
      </div>

      {!loaded ? (
        <p className="slot-loading" role="status">
          Checking RON gate…
        </p>
      ) : (
        <>
          <div
            className={`owner-ron-banner ${enabled ? "is-live" : "is-gated"}`}
            role="status"
          >
            <span className="owner-ron-banner-dot" aria-hidden="true" />
            <div>
              <strong>{enabled ? "Live booking on" : "Coming soon (gated)"}</strong>
              <p>
                {enabled
                  ? "Confirm only after eligibility review and an accepted quote. Then paste the Proof participant link."
                  : "Keep off until Florida DOS registration and your Proof account are both active. Practice in the simulator first."}
              </p>
            </div>
          </div>

          {!enabled && (
            <label className="owner-ron-ack">
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                disabled={busy}
              />
              <span>
                I confirm Florida RON registration is active, I have a Proof NST
                contract/account, and I will not treat simulator sessions as live.
              </span>
            </label>
          )}

          <div className="portal-actions owner-ron-gate-actions">
            {enabled ? (
              <button
                type="button"
                className="button button-outline-dark"
                disabled={busy}
                onClick={() => toggle(false)}
              >
                {busy ? "Updating…" : "Disable RON booking"}
              </button>
            ) : (
              <button
                type="button"
                className="button button-navy"
                disabled={busy || !ack}
                onClick={() => toggle(true)}
              >
                {busy ? "Enabling…" : "Enable RON booking"}
                {!busy ? <Icon name="spark" size={16} /> : null}
              </button>
            )}
          </div>

          {notice ? (
            <p className="owner-ron-notice" role="status">
              {notice}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
