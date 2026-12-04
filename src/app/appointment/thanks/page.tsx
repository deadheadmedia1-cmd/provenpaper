import Link from "next/link";
import PortalChrome from "@/components/PortalChrome";
import { Icon } from "@/components/Icon";

export default function ThanksPage() {
  return (
    <PortalChrome>
      <div className="portal-status-card portal-status-enter">
        <div className="portal-status-icon" aria-hidden>
          <Icon name="lock" size={26} />
        </div>
        <p className="portal-eyebrow">Payments</p>
        <h1 className="portal-status-title">Payment return</h1>
        <p className="portal-lead">
          If you completed a Stripe payment link, confirmation is based on
          verified webhook evidence — not this page alone. Live charging remains
          disabled until rates and policies are approved.
        </p>
        <div className="portal-status-actions">
          <Link className="button button-navy" href="/">
            Return home
          </Link>
        </div>
      </div>
    </PortalChrome>
  );
}
