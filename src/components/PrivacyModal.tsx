"use client";
import { useEffect, useRef } from "react";
import { Icon } from "./Icon";
export default function PrivacyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog
      className="privacy-dialog"
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="privacy-title"
    >
      <div className="dialog-inner">
        <div className="dialog-heading">
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close privacy notice"
          >
            <Icon name="close" />
          </button>
        </div>
        <h2 id="privacy-title">Privacy & website terms</h2>
        <p className="dialog-subhead">Website information</p>
        <p>
          This is a private design and scheduling preview. It does not provide a
          live notary session, confirm appointments, or take payments.
        </p>
        <h3>Your information</h3>
        <p>
          The planner does not request your name, email, identification, or
          documents. Appointment preferences are held in page memory and
          included only in a calendar file if you choose to download one. No
          analytics, marketing cookies, or document uploads are included in this
          application. The hosting provider may process routine connection and
          access logs.
        </p>
        <h3>External services</h3>
        <p>
          Telephone links open your device’s calling application. Links to
          Florida statutes open the official legislative website. If a live
          scheduling provider is configured, continuing to that provider is
          subject to its privacy policy and terms.
        </p>
        <h3>Service information</h3>
        <p>
          Notarial services are subject to applicable law, identification
          requirements, signer willingness, eligibility, and availability. Rates
          for travel or additional services require an agreed quote. Sample
          reviews and the phone number in this preview must be replaced with
          verified business information before public launch.
        </p>
        <h3>Legal guidance</h3>
        <p>
          Provenpaper does not provide legal advice. Ask a Florida-licensed
          attorney or your document issuer about legal requirements or a
          document’s legal effect.
        </p>
        <button className="button button-navy" onClick={onClose}>
          Back to Provenpaper
          <Icon name="arrow" size={18} />
        </button>
      </div>
    </dialog>
  );
}
