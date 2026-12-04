import { Icon } from "@/components/Icon";

type Props = {
  ronLive: boolean;
  providerLabel: string;
  sessionStatus: string | null;
  signingRoomUrl: string | null;
};

export function RonSigningRoom({
  ronLive,
  providerLabel,
  sessionStatus,
  signingRoomUrl,
}: Props) {
  if (!ronLive) {
    return (
      <div className="portal-card appointment-card ron-room-card">
        <p className="portal-eyebrow">SECURE SIGNING ROOM</p>
        <h2>Remote online session</h2>
        <div className="ron-room-state is-gated" role="status">
          <span className="ron-room-state-icon" aria-hidden="true">
            <Icon name="shield" size={22} />
          </span>
          <div>
            <strong>Not available yet</strong>
            <p>
              Online notarization opens after Florida RON registration and
              provider onboarding are complete.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (signingRoomUrl) {
    return (
      <div className="portal-card appointment-card ron-room-card is-ready">
        <p className="portal-eyebrow">SECURE SIGNING ROOM</p>
        <h2>Join your session</h2>
        <div className="ron-room-state is-ready" role="status">
          <span className="ron-room-state-icon" aria-hidden="true">
            <Icon name="video" size={22} />
          </span>
          <div>
            <strong>Room ready · {providerLabel}</strong>
            <p>
              Damian of ProvenPaper conducts the notarization. Identity checks,
              signing, and sealing happen in {providerLabel}&apos;s official
              workflow.
            </p>
          </div>
        </div>
        <a
          className="button button-navy appointment-ron-join"
          href={signingRoomUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open secure signing room
          <Icon name="video" size={16} />
        </a>
        <p className="portal-meta ron-room-footnote">
          Opens in a new tab. Come back here for preparation tips. Opening the
          link does not mean the notarization is finished.
        </p>
      </div>
    );
  }

  const state =
    sessionStatus === "preparing"
      ? {
          className: "is-preparing",
          title: "Preparing your room",
          body: `Refresh this page after the notary posts the ${providerLabel} link.`,
          icon: "spark" as const,
        }
      : sessionStatus === "completed"
        ? {
            className: "is-completed",
            title: "Session complete",
            body: `Final documents are delivered through ${providerLabel}'s secure channel when available.`,
            icon: "document" as const,
          }
        : sessionStatus === "failed"
          ? {
              className: "is-failed",
              title: "Session could not be completed",
              body: "Contact ProvenPaper for next steps. Do not reuse an old signing link.",
              icon: "shield" as const,
            }
          : {
              className: "is-waiting",
              title: "Waiting on the notary",
              body: `After eligibility review, quote acceptance, and a confirmed time, the notary will create the ${providerLabel} transaction and post your private join link here.`,
              icon: "calendar" as const,
            };

  return (
    <div className={`portal-card appointment-card ron-room-card ${state.className}`}>
      <p className="portal-eyebrow">SECURE SIGNING ROOM</p>
      <h2>Remote online session</h2>
      <div className={`ron-room-state ${state.className}`} role="status">
        <span className="ron-room-state-icon" aria-hidden="true">
          <Icon name={state.icon} size={22} />
        </span>
        <div>
          <strong>{state.title}</strong>
          <p>{state.body}</p>
        </div>
      </div>
    </div>
  );
}
