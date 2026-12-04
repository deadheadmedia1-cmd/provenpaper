"use client";

import { useEffect, useState } from "react";
import {
  getRonLiveFlagOwnerAction,
  reviewRonEligibilityAction,
  saveRonProviderReferenceAction,
  updateRonSessionStatusAction,
} from "@/app/actions/owner";
import { Icon } from "@/components/Icon";
import { RonPipeline } from "@/components/RonPipeline";
import {
  DEFAULT_RON_PROVIDER,
  RON_PROVIDER_OPTIONS,
  type RonSessionStatus,
} from "@/lib/ron/providers";
import {
  canCreateRonProviderSession,
  ronPipelineStep,
  type RonEligibilityStatus,
} from "@/lib/ron/flow";

type Props = {
  appointmentId: string;
  appointmentStatus: string;
  sessionStatus?: string | null;
  eligibilityStatus?: string | null;
  eligibilityNote?: string | null;
  quoteAccepted: boolean;
  quoteStatus?: string | null;
  providerName?: string | null;
  externalRef?: string | null;
  ronAttestations?: Record<string, unknown> | null;
  onSaved: () => void;
  onError: (message: string) => void;
};

const STATUS_HINT: Record<string, string> = {
  unavailable: "Review eligibility and send a quote before creating a Proof transaction.",
  preparing: "Room is being set up. Save the private link when Proof is ready.",
  ready: "Customers can open the secure signing room after the appointment is confirmed.",
  completed: "Session marked complete. Reconcile documents in Proof.",
  failed: "Session failed. Follow up with the customer outside the room link.",
};

export function OwnerRonPanel({
  appointmentId,
  appointmentStatus,
  sessionStatus,
  eligibilityStatus,
  eligibilityNote,
  quoteAccepted,
  quoteStatus,
  providerName,
  externalRef,
  ronAttestations,
  onSaved,
  onError,
}: Props) {
  const status = sessionStatus || "unavailable";
  const eligibility = (eligibilityStatus || "pending") as RonEligibilityStatus;
  const [provider, setProvider] = useState(providerName || DEFAULT_RON_PROVIDER);
  const [ref, setRef] = useState(externalRef || "");
  const [accessUrl, setAccessUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [note, setNote] = useState(eligibilityNote || "");
  const [open, setOpen] = useState(true);
  const [ronLive, setRonLive] = useState(false);
  const pipeline = ronPipelineStep({
    eligibility,
    quoteStatus: quoteAccepted ? "accepted" : quoteStatus,
    appointmentStatus,
    sessionStatus: status,
  });
  const sessionGate = canCreateRonProviderSession({
    ronLive,
    eligibility,
    quoteAccepted,
  });

  useEffect(() => {
    getRonLiveFlagOwnerAction().then((res) => {
      if (res.ok) setRonLive(res.enabled);
    });
  }, []);

  useEffect(() => {
    setProvider(providerName || DEFAULT_RON_PROVIDER);
    setRef(externalRef || "");
  }, [providerName, externalRef]);

  useEffect(() => {
    setNote(eligibilityNote || "");
  }, [eligibilityNote]);

  async function saveEligibility(next: RonEligibilityStatus) {
    setBusy(true);
    setSavedOk(false);
    const result = await reviewRonEligibilityAction({
      appointmentId,
      eligibility: next,
      note,
    });
    setBusy(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onSaved();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setSavedOk(false);
    const result = await saveRonProviderReferenceAction({
      appointmentId,
      providerName: provider,
      externalRef: ref,
      accessUrl,
      sessionStatus: "ready",
    });
    setBusy(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    setAccessUrl("");
    setSavedOk(true);
    onSaved();
  }

  async function setStatus(next: RonSessionStatus) {
    setBusy(true);
    setSavedOk(false);
    const result = await updateRonSessionStatusAction({
      appointmentId,
      status: next,
    });
    setBusy(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onSaved();
  }

  const attest = ronAttestations || {};

  return (
    <div className={`owner-ron-panel ${open ? "is-open" : ""}`}>
      <button
        type="button"
        className="owner-ron-panel-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="owner-ron-panel-toggle-main">
          <Icon name="video" size={16} />
          <strong>Proof signing room</strong>
          <span className={`status-pill ${eligibility}`}>{eligibility}</span>
          <span className={`status-pill ${status}`}>
            {status.replaceAll("_", " ")}
          </span>
        </span>
        <span className="owner-ron-panel-chevron" aria-hidden="true">
          {open ? "−" : "+"}
        </span>
      </button>

      {open ? (
        <>
          <RonPipeline current={pipeline} />
          <p className="owner-ron-hint">{STATUS_HINT[status] || STATUS_HINT.unavailable}</p>
          <p className="portal-meta">
            Customer attested: ID {attest.has_photo_id ? "yes" : "no"} · camera{" "}
            {attest.camera_ready ? "yes" : "no"} · live signers{" "}
            {attest.all_signers_present ? "yes" : "no"} · not-confirmed{" "}
            {attest.not_confirmed ? "yes" : "no"}
          </p>
          <p className="portal-meta">
            Quote: {quoteAccepted ? "accepted" : quoteStatus || "none yet"}. Session
            links stay hidden until eligibility, quote acceptance, and a confirmed time.
          </p>

          <div className="owner-ron-eligibility">
            <label>
              Eligibility note
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Document type, ID, signer presence — no ID numbers."
                disabled={busy}
              />
            </label>
            <div className="portal-actions">
              <button
                type="button"
                className="button button-navy"
                disabled={busy}
                onClick={() => saveEligibility("eligible")}
              >
                Mark eligible
              </button>
              <button
                type="button"
                className="button button-outline-dark"
                disabled={busy}
                onClick={() => saveEligibility("ineligible")}
              >
                Mark ineligible
              </button>
              <button
                type="button"
                className="button button-outline-dark"
                disabled={busy}
                onClick={() => saveEligibility("pending")}
              >
                Reset to pending
              </button>
            </div>
          </div>

          {externalRef ? (
            <p className="owner-ron-ref">
              Saved ref: <code>{externalRef}</code>
              {providerName ? ` · ${providerName}` : ""}
            </p>
          ) : null}

          {sessionGate.ok ? (
            <form className="owner-ron-form" onSubmit={save}>
              <div className="owner-ron-form-grid">
                <label>
                  Provider
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    disabled={busy}
                  >
                    {RON_PROVIDER_OPTIONS.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Transaction reference
                  <input
                    value={ref}
                    onChange={(e) => setRef(e.target.value)}
                    placeholder="Proof transaction ID"
                    required
                    disabled={busy}
                  />
                </label>
              </div>
              <label>
                Private access URL
                <input
                  type="url"
                  value={accessUrl}
                  onChange={(e) => setAccessUrl(e.target.value)}
                  placeholder="https://…proof.com/…"
                  required
                  disabled={busy}
                  autoComplete="off"
                />
              </label>
              <p className="portal-meta">
                Paste the private participant link from Proof. It is encrypted at rest
                and shown only after the appointment is confirmed.
              </p>
              <div className="portal-actions">
                <button className="button button-navy" type="submit" disabled={busy}>
                  {busy ? "Saving…" : "Save link & mark ready"}
                  {!busy ? <Icon name="spark" size={14} /> : null}
                </button>
              </div>
              <div className="owner-ron-status-row" role="group" aria-label="Session status">
                <span className="owner-ron-status-label">Update status</span>
                {(
                  [
                    ["preparing", "Preparing"],
                    ["completed", "Completed"],
                    ["failed", "Failed"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`owner-ron-status-btn ${status === value ? "is-active" : ""}`}
                    disabled={busy || status === value}
                    onClick={() => setStatus(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {savedOk ? (
                <p className="owner-ron-notice" role="status">
                  Link saved. The customer can open the signing room once the
                  appointment is confirmed.
                </p>
              ) : null}
            </form>
          ) : (
            <p className="owner-ron-hint">{sessionGate.error}</p>
          )}
        </>
      ) : null}
    </div>
  );
}
