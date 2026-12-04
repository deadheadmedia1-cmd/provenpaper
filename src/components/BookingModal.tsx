"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "./Icon";
import Toast, { useToast } from "./Toast";
import {
  appointmentStatusLabels,
  formatDate,
  formatMoneyCents,
  localDate,
  serviceNames,
  serviceStartingPrices,
  siteConfig,
  type Service,
} from "@/lib/site-config";
import type { Appointment } from "./Hero";
import {
  fetchAvailabilityAction,
  fetchServiceStatusesAction,
  getRonLiveFlagAction,
  submitBookingAction,
} from "@/app/actions/booking";
import type { Slot } from "@/lib/availability/slots";
import {
  DOCUMENT_TYPES,
  documentTypeLabels,
  PREFERRED_WINDOWS,
  preferredWindowLabels,
  requestKindLabels,
  WITNESS_OPTIONS,
  witnessLabels,
  type DocumentType,
  type PreferredWindow,
  type RequestKind,
  type ServicePublicStatus,
  type WitnessOption,
} from "@/lib/booking/catalog";

export default function BookingModal({
  open,
  onClose,
  appointment,
  setAppointment,
  requestKind,
  setRequestKind,
}: {
  open: boolean;
  onClose: () => void;
  appointment: Appointment;
  setAppointment: (a: Appointment) => void;
  requestKind: RequestKind;
  setRequestKind: (kind: RequestKind) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const checklistRef = useRef<HTMLFieldSetElement>(null);
  const [error, setError] = useState("");
  const { toast, ticket, show: setToast, dismiss: dismissToast } = useToast();
  const [success, setSuccess] = useState<{
    accessToken: string;
    status: string;
    estimateCents: number;
    requestKind: RequestKind;
  } | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedStartsAt, setSelectedStartsAt] = useState("");
  const [ronLive, setRonLive] = useState(false);
  const [ronBlocked, setRonBlocked] = useState(false);
  const [bookable, setBookable] = useState(true);
  const [serviceStatuses, setServiceStatuses] = useState<
    Record<string, ServicePublicStatus>
  >({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [signers, setSigners] = useState(1);
  const [documentType, setDocumentType] = useState<DocumentType>("general");
  const [documentOther, setDocumentOther] = useState("");
  const [witnesses, setWitnesses] = useState<WitnessOption>("none");
  const [addressStreet, setAddressStreet] = useState("");
  const [preferredWindow, setPreferredWindow] =
    useState<PreferredWindow>("evening");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [ronHasPhotoId, setRonHasPhotoId] = useState(false);
  const [ronCameraReady, setRonCameraReady] = useState(false);
  const [ronAllSignersPresent, setRonAllSignersPresent] = useState(false);
  const [ronNotConfirmed, setRonNotConfirmed] = useState(false);
  const [pending, startTransition] = useTransition();

  const scheduled = requestKind === "scheduled";

  useEffect(() => {
    if (open) {
      setError("");
      dismissToast();
      setSuccess(null);
      setSelectedStartsAt("");
      setMarketingOptIn(false);
      setRonHasPhotoId(false);
      setRonCameraReady(false);
      setRonAllSignersPresent(false);
      setRonNotConfirmed(false);
      ref.current?.showModal();
      document.body.style.overflow = "hidden";
      getRonLiveFlagAction().then(setRonLive).catch(() => setRonLive(false));
      fetchServiceStatusesAction()
        .then(setServiceStatuses)
        .catch(() => setServiceStatuses({}));
    } else {
      ref.current?.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, dismissToast]);

  useEffect(() => {
    if (!open || !appointment.date || !scheduled) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetchAvailabilityAction({
      serviceCode: appointment.service,
      dateLocal: appointment.date,
    })
      .then((res) => {
        if (cancelled) return;
        setSlots(res.slots);
        setRonBlocked(Boolean(res.ronBlocked));
        setBookable(res.bookable !== false);
        if (res.error && res.ronBlocked) setError(res.error);
        else if (res.error && !res.slots.length) setError(res.error);
        else setError("");
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, appointment.date, appointment.service, scheduled]);

  const set = (patch: Partial<Appointment>) => {
    setAppointment({ ...appointment, ...patch });
    setError("");
    setSuccess(null);
    if (patch.service || patch.date) setSelectedStartsAt("");
  };

  function flashNotice(
    tone: "error" | "info",
    title: string,
    msg: string,
    target?: "error" | "checklist",
  ) {
    setError(msg);
    setToast({ tone, title, detail: msg, durationMs: tone === "error" ? 8000 : 6500 });
    queueMicrotask(() => {
      const node =
        target === "checklist" ? checklistRef.current : errorRef.current;
      node?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!appointment.date || appointment.date < localDate()) {
      flashNotice("error", "Date needed", "Choose today or a future date.");
      return;
    }
    if (scheduled && !selectedStartsAt) {
      flashNotice(
        "error",
        "Time needed",
        "Choose an available time, or switch to urgent / custom quote.",
      );
      return;
    }
    if (!fullName.trim() || !email.trim()) {
      flashNotice("error", "Contact needed", "Name and email are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      flashNotice("error", "Contact needed", "Enter a valid email address.");
      return;
    }
    if (
      appointment.service !== "online" &&
      addressStreet.trim().length < 5
    ) {
      flashNotice(
        "error",
        "Address needed",
        "A travel or meeting address is required for in-person requests.",
      );
      return;
    }
    if (documentType === "other" && !documentOther.trim()) {
      flashNotice(
        "error",
        "Document type needed",
        "Please describe the document type. Do not include document contents.",
      );
      return;
    }
    if (requestKind === "urgent" && !phone.trim()) {
      flashNotice(
        "error",
        "Phone needed",
        "Phone is required so we can call about same-day availability.",
      );
      return;
    }
    if (appointment.service === "online") {
      if (!ronHasPhotoId || !ronCameraReady || !ronAllSignersPresent || !ronNotConfirmed) {
        flashNotice(
          "error",
          "Online checklist",
          "Confirm the online session checklist: photo ID, camera, live signers, and that this is not a confirmed appointment.",
          "checklist",
        );
        return;
      }
    }
    if (appointment.service === "online" && scheduled && !ronLive) {
      flashNotice(
        "info",
        "Online notarization pending",
        "Remote online notarization is not open for timed appointments yet. Request a custom quote to register interest.",
      );
      return;
    }

    startTransition(async () => {
      const result = await submitBookingAction({
        requestKind,
        service: appointment.service,
        city: appointment.city,
        date: appointment.date,
        startsAt: scheduled ? selectedStartsAt : undefined,
        preferredWindow: scheduled ? undefined : preferredWindow,
        acts: appointment.acts,
        signers,
        documentType,
        documentOther: documentOther.trim() || undefined,
        witnesses,
        addressStreet:
          appointment.service === "online" ? undefined : addressStreet.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: message.trim() || undefined,
        marketingOptIn,
        ronHasPhotoId,
        ronCameraReady,
        ronAllSignersPresent,
        ronNotConfirmed,
      });
      if (!result.ok) {
        flashNotice("error", "Request not sent", result.error);
        if (result.ronBlocked) setRonBlocked(true);
        return;
      }
      setSuccess({
        accessToken: result.accessToken,
        status: result.status,
        estimateCents: result.estimateCents,
        requestKind: result.requestKind,
      });
    });
  }

  const starting = serviceStartingPrices[appointment.service];
  const isPackageStart =
    appointment.service === "loan" || appointment.service === "care";
  const estimateDisplay = isPackageStart
    ? starting.label
    : `$${(starting.fromCents / 100) * appointment.acts}`;
  const serviceStatus = serviceStatuses[appointment.service];
  const onlineComingSoon =
    appointment.service === "online" && !ronLive && scheduled;
  const loanQuoteOnly =
    appointment.service === "loan" && serviceStatus === "in_training";

  const title = success
    ? "Request received."
    : requestKind === "urgent"
      ? "Urgent service request."
      : requestKind === "custom_quote"
        ? "Custom quote request."
        : "A time that works for you.";

  const intro = success
    ? "Thank you. We’ve logged your request and will follow up. This is not a confirmed appointment until the notary accepts."
    : requestKind === "urgent"
      ? "Same-day and short-notice visits depend on the notary’s actual availability. Submitting this form does not hold a time and does not guarantee we can take the appointment."
      : requestKind === "custom_quote"
        ? "For hospitals, facilities, multiple signers, loan packages in training, and complicated assignments. We will review and send an itemized quote. Do not include document contents or ID numbers."
        : onlineComingSoon
          ? "Online notarization is pending Florida registration. Choose mobile or a care visit, or switch to a custom quote to register interest."
          : loanQuoteOnly
            ? "Loan signing is in training. Use Request a custom quote — we do not offer live loan slots or claim certification."
            : "Choose a real available time and share your contact details. Requests are held briefly for review — not confirmed until the notary accepts.";

  return (
    <dialog
      ref={ref}
      className="booking-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="booking-title"
    >
      <Toast
        toast={toast}
        ticket={ticket}
        onDismiss={dismissToast}
        placement="dialog"
      />
      <div className="dialog-inner">
        <div className="dialog-heading">
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close booking planner"
          >
            <Icon name="close" />
          </button>
        </div>
        <h2 id="booking-title">
          {title.split(" ").slice(0, -1).join(" ")}{" "}
          <em>{title.split(" ").slice(-1)[0]}</em>
        </h2>
        <p className="dialog-subhead">Your next signature, simplified</p>
        <p className="dialog-intro">{intro}</p>
        {success ? (
          <div className="confirm-panel" role="status">
            <div className="confirm-panel-top">
              <span className="confirm-panel-badge" aria-hidden="true">
                <Icon name="check" size={22} />
              </span>
              <div>
                <p className="confirm-panel-eyebrow">STATUS</p>
                <strong className="confirm-panel-title">
                  {appointmentStatusLabels[success.status] || success.status}
                </strong>
              </div>
            </div>
            <dl className="confirm-panel-meta">
              <div>
                <dt>Request</dt>
                <dd>{requestKindLabels[success.requestKind]}</dd>
              </div>
              <div>
                <dt>Service</dt>
                <dd>{serviceNames[appointment.service]}</dd>
              </div>
              <div>
                <dt>
                  {appointment.service === "loan" || appointment.service === "care"
                    ? "Starting total"
                    : "Notarial estimate"}
                </dt>
                <dd>{formatMoneyCents(success.estimateCents)}</dd>
              </div>
              {appointment.time || appointment.date ? (
                <div>
                  <dt>Preferred time</dt>
                  <dd>
                    {formatDate(appointment.date)}
                    {appointment.time ? ` · ${appointment.time} ET` : ""}
                    {!scheduled && preferredWindow
                      ? ` · ${preferredWindowLabels[preferredWindow]}`
                      : ""}
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="confirm-panel-note">
              {success.requestKind !== "scheduled"
                ? "No calendar hold was placed. We will follow up if we can take this request."
                : appointment.service === "loan" || appointment.service === "care"
                  ? "Final price is confirmed in an itemized quote after we review your package. Notarial acts are listed separately."
                  : "Extras such as travel may still require a separate quote. Notarial fees follow Florida’s per-act limits."}
            </p>
            <a
              className="button button-navy confirm-panel-cta"
              href={`/appointment/${success.accessToken}/`}
            >
              Open your appointment page
              <Icon name="arrow" size={18} />
            </a>
            <button
              type="button"
              className="text-link confirm-panel-secondary"
              onClick={onClose}
            >
              Return to the home page
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div
              className="booking-path-tabs"
              role="tablist"
              aria-label="Booking path"
            >
              {(
                [
                  ["scheduled", "Appointment"],
                  ["urgent", "Urgent"],
                  ["custom_quote", "Custom quote"],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  role="tab"
                  aria-selected={requestKind === kind}
                  className={requestKind === kind ? "selected" : ""}
                  onClick={() => {
                    setRequestKind(kind);
                    setSelectedStartsAt("");
                    setError("");
                    if (kind !== "scheduled" && appointment.service === "loan") {
                      /* keep loan on quote/urgent */
                    }
                    if (kind === "scheduled" && appointment.service === "loan") {
                      set({ service: "mobile" });
                    }
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="modal-fields">
              <label>
                Service
                <select
                  value={appointment.service}
                  onChange={(e) => set({ service: e.target.value as Service })}
                >
                  {Object.entries(serviceNames).map(([value, name]) => {
                    const status = serviceStatuses[value];
                    const suffix =
                      value === "online" && !ronLive
                        ? " (registration pending)"
                        : status === "in_training"
                          ? " (in training)"
                          : "";
                    return (
                      <option key={value} value={value}>
                        {name}
                        {suffix}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label>
                {appointment.service === "online"
                  ? "Appointment format"
                  : "Service area"}
                {appointment.service === "online" ? (
                  <input value="Online video session" readOnly />
                ) : (
                  <select
                    value={appointment.city}
                    onChange={(e) => set({ city: e.target.value })}
                  >
                    {siteConfig.areas.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                )}
              </label>
              <label>
                Preferred date
                <input
                  aria-label="Appointment date"
                  type="date"
                  required
                  min={localDate()}
                  value={appointment.date}
                  onInput={(e) => set({ date: e.currentTarget.value })}
                  onChange={(e) => set({ date: e.target.value })}
                />
              </label>
              <label>
                Number of notarial acts
                <select
                  value={appointment.acts}
                  onChange={(e) => set({ acts: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "notarial act" : "notarial acts"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Number of signers
                <select
                  value={signers}
                  onChange={(e) => setSigners(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "signer" : "signers"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Witnesses
                <select
                  value={witnesses}
                  onChange={(e) =>
                    setWitnesses(e.target.value as WitnessOption)
                  }
                >
                  {WITNESS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {witnessLabels[opt]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-span">
                Document type
                <select
                  value={documentType}
                  onChange={(e) =>
                    setDocumentType(e.target.value as DocumentType)
                  }
                >
                  {DOCUMENT_TYPES.map((opt) => (
                    <option key={opt} value={opt}>
                      {documentTypeLabels[opt]}
                    </option>
                  ))}
                </select>
              </label>
              {documentType === "other" ? (
                <label className="field-span">
                  Describe the document (no contents)
                  <input
                    value={documentOther}
                    onChange={(e) => setDocumentOther(e.target.value)}
                    maxLength={120}
                    required
                  />
                </label>
              ) : null}
              {appointment.service !== "online" ? (
                <label className="field-span">
                  Travel or meeting address
                  <input
                    required
                    autoComplete="street-address"
                    placeholder="Street, building, or facility name"
                    value={addressStreet}
                    onChange={(e) => setAddressStreet(e.target.value)}
                  />
                </label>
              ) : null}
              <label>
                Full name
                <input
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
              <label>
                Email
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="field-span">
                {requestKind === "urgent" ? "Phone (required)" : "Phone (optional)"}
                <input
                  type="tel"
                  autoComplete="tel"
                  required={requestKind === "urgent"}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
            </div>
            <label className="booking-message">
              Notes for the notary (optional — no document contents)
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            {scheduled ? (
            <fieldset className="time-field">
              <legend>
                Available times <span>Eastern Time · live availability</span>
              </legend>
              {loadingSlots ? (
                <div className="slot-wait" aria-live="polite">
                  <div className="time-grid time-grid-skeleton" aria-hidden="true">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <span key={index} className="slot-skel" />
                    ))}
                  </div>
                  <p className="slot-loading">
                    Checking evening and weekend times…
                  </p>
                </div>
              ) : onlineComingSoon || ronBlocked ? (
                <div className="booking-ron-soon" role="status">
                  <strong>Registration pending</strong>
                  <p>
                    Remote online notarization opens after Florida registration
                    and Proof onboarding. Switch to Custom quote to register
                    interest, or choose mobile / hospital visit.
                  </p>
                </div>
              ) : !bookable || loanQuoteOnly ? (
                <div className="booking-ron-soon" role="status">
                  <strong>Not open for live times</strong>
                  <p>
                    {loanQuoteOnly
                      ? "Loan signing is in training. Use Custom quote for an itemized estimate. We do not claim specialized certification."
                      : "Scheduled times are not open for this service. Request urgent service or a custom quote instead."}
                  </p>
                  <div className="booking-empty-actions">
                    <button
                      type="button"
                      className="button button-navy"
                      onClick={() => setRequestKind("custom_quote")}
                    >
                      Request a custom quote
                    </button>
                  </div>
                </div>
              ) : slots.length === 0 ? (
                <div className="booking-empty-slots" role="status">
                  <p>No open times on this date.</p>
                  <p>
                    Try another day, or send an urgent or custom-quote request.
                    Those do not hold a calendar slot.
                  </p>
                  <div className="booking-empty-actions">
                    <button
                      type="button"
                      className="button button-navy"
                      onClick={() => setRequestKind("urgent")}
                    >
                      Request urgent service
                    </button>
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => setRequestKind("custom_quote")}
                    >
                      Request a custom quote
                    </button>
                  </div>
                </div>
              ) : (
                <div className="time-grid">
                  {slots.map((s) => (
                    <button
                      key={s.startsAt}
                      type="button"
                      aria-pressed={selectedStartsAt === s.startsAt}
                      onClick={() => {
                        setSelectedStartsAt(s.startsAt);
                        set({ time: s.label });
                      }}
                      className={
                        selectedStartsAt === s.startsAt ? "selected" : ""
                      }
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              <small>
                Selecting a time places a short hold for review. It is not a
                confirmation.
              </small>
            </fieldset>
            ) : (
            <fieldset className="time-field">
              <legend>
                Preferred window <span>Eastern Time · no calendar hold</span>
              </legend>
              <div className="time-grid">
                {PREFERRED_WINDOWS.map((window) => (
                  <button
                    key={window}
                    type="button"
                    aria-pressed={preferredWindow === window}
                    className={preferredWindow === window ? "selected" : ""}
                    onClick={() => {
                      setPreferredWindow(window);
                      set({ time: preferredWindowLabels[window] });
                    }}
                  >
                    {preferredWindowLabels[window]}
                  </button>
                ))}
              </div>
              <small>
                {requestKind === "urgent"
                  ? "Urgent availability is not guaranteed. We will call if we can take the visit."
                  : "This is a quote request, not a booked appointment."}
              </small>
            </fieldset>
            )}
            <div className="booking-summary">
              <div>
                <span>
                  {isPackageStart
                    ? "Starting appointment total"
                    : "Notarial fee estimate"}
                </span>
                <strong>
                  {estimateDisplay}
                  {!isPackageStart && (
                    <small>
                      {" "}
                      / {appointment.acts}{" "}
                      {appointment.acts === 1 ? "act" : "acts"}
                    </small>
                  )}
                </strong>
              </div>
              <p>
                {appointment.service === "loan"
                  ? "Loan signing is in training. Any quote is an estimate after package review—notarial acts listed separately. Not a certification claim."
                  : appointment.service === "care"
                    ? "Starting total includes local travel & coordination plus one notarial act ($10). Additional acts, wait time, and extended travel are quoted upfront."
                    : appointment.service === "online"
                      ? "Online jobs need eligibility review and an itemized quote before a Proof session. Any platform fee is quoted separately. RON stays gated until registration is complete."
                      : "Travel and additional service charges require a separate quote."}{" "}
                This is not your final accepted total.
              </p>
              <div className="summary-selection">
                <Icon name="calendar" size={15} />
                {formatDate(appointment.date)}
                {appointment.time && ` · ${appointment.time}`}
                <span>ET</span>
              </div>
            </div>
            {appointment.service === "online" ? (
              <fieldset className="ron-attest" ref={checklistRef}>
                <legend>Online session checklist</legend>
                <p>
                  Florida remote online notarization happens in a hosted Proof
                  session after we review eligibility and you accept an itemized
                  quote. Checking these boxes does not confirm an appointment.
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={ronHasPhotoId}
                    onChange={(e) => setRonHasPhotoId(e.target.checked)}
                    required
                  />
                  <span>Every signer has a valid government photo ID.</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={ronCameraReady}
                    onChange={(e) => setRonCameraReady(e.target.checked)}
                    required
                  />
                  <span>
                    We can join with a camera, microphone, and stable internet.
                  </span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={ronAllSignersPresent}
                    onChange={(e) => setRonAllSignersPresent(e.target.checked)}
                    required
                  />
                  <span>
                    All signers will appear live on camera. We cannot use a recording.
                  </span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={ronNotConfirmed}
                    onChange={(e) => setRonNotConfirmed(e.target.checked)}
                    required
                  />
                  <span>
                    I understand this request is not confirmed until the notary
                    accepts, after eligibility and quote.
                  </span>
                </label>
              </fieldset>
            ) : null}
            <label className="marketing-opt-in">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
              />
              <span>
                Optional: email me ProvenPaper updates. Booking works without
                this. You will get a confirmation link to verify.
              </span>
            </label>
            {error ? (
              <p className="form-error" role="alert" ref={errorRef}>
                <Icon name="shield" size={16} />
                <span>{error}</span>
              </p>
            ) : null}
            <button
              type="submit"
              className="button button-navy modal-submit"
              disabled={pending || (scheduled && onlineComingSoon)}
            >
              {pending ? (
                <span className="wait-dot" aria-hidden="true" />
              ) : (
                <Icon name="calendar" size={18} />
              )}
              {pending
                ? "Submitting request…"
                : scheduled
                  ? "Request this time"
                  : requestKind === "urgent"
                    ? "Submit urgent request"
                    : "Request a custom quote"}
              {!pending ? <Icon name="arrow" size={18} /> : null}
            </button>
            <p className="modal-privacy">
              <Icon name="lock" size={13} />
              No documents or ID uploads here. We store only what is needed to
              process your request.
            </p>
          </form>
        )}
      </div>
    </dialog>
  );
}
