"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Brand, Icon } from "./Icon";
import NewsletterSignup from "./NewsletterSignup";

const PrivacyModal = dynamic(() => import("./PrivacyModal"), { ssr: false });

const SERVICES = [
  {
    icon: "home" as const,
    title: "Mobile notary",
    body: "We come to your home, office, or care facility across Central Florida.",
  },
  {
    icon: "document" as const,
    title: "Loan signing support",
    body: "Closing-day coordination once training is complete. Quote-only for now.",
  },
  {
    icon: "video" as const,
    title: "Online notarization",
    body: "Remote sessions after Florida registration and our provider account are ready.",
    badge: "Later phase",
  },
];

export default function ComingSoonPage() {
  const [privacy, setPrivacy] = useState(false);
  const [about, setAbout] = useState(false);

  return (
    <>
      <a className="skip-link" href="#main" suppressHydrationWarning>
        Skip to main content
      </a>
      <header className="soon-header">
        <div className="container soon-header-inner">
          <Brand href="/" tagline="Central Florida notary" />
          <div className="soon-header-meta">
            <span className="soon-badge">
              <span className="soon-dot" aria-hidden="true" />
              Launching soon
            </span>
          </div>
        </div>
      </header>
      <main id="main">
        <section className="soon-hero" aria-labelledby="soon-title">
          <div className="soon-map" aria-hidden="true">
            <div className="soon-map-grid" />
            <div className="soon-map-coords">
              <span>Service area</span>
              <strong>Orlando &amp; Central Florida</strong>
            </div>
            <svg className="soon-compass" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="18" />
              <path d="M24 8v6M24 34v6M8 24h6M34 24h6" />
              <path d="m24 14 3 10-3 10-3-10z" fill="currentColor" />
            </svg>
            <span className="soon-map-est">Est. in Central Florida</span>
          </div>
          <div className="container soon-hero-inner">
            <div className="soon-copy">
              <h1 id="soon-title">
                <span className="soon-title-lead">Make it official.</span>
                <br />
                Keep life moving.
              </h1>
              <p>
                ProvenPaper is a mobile and in-person notary for Orlando and
                Central Florida. This page announces the launch—it does not take
                bookings, holds, or payments.
              </p>
              <a className="button button-gold soon-cta" href="#whats-ahead">
                See what’s coming
                <Icon name="chevron" size={18} />
              </a>
              <p className="soon-note">
                Want a launch note?{" "}
                <a href="#newsletter">Join the mailing list</a>. Confirm by
                email; leave anytime.
              </p>
            </div>
            <div className="soon-stage" aria-hidden="true">
              <div className="soon-paper soon-paper-back" />
              <article className="soon-paper soon-paper-front">
                <div className="soon-paper-head">
                  <svg
                    className="soon-paper-mark"
                    viewBox="0 0 36 39"
                    width="28"
                    height="30"
                  >
                    <path
                      d="M4 35V8h12c11 0 11 17 0 17H10M13 35V3h11c11 0 11 16 0 16h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path d="m1 38 33-9" stroke="#BA9364" strokeWidth="1.7" />
                  </svg>
                  <span className="soon-paper-place">
                    ProvenPaper
                    <br />
                    Orlando, Florida
                  </span>
                </div>
                <h2>
                  Your next chapter.
                  <br />
                  <span className="soon-title-lead">Made official.</span>
                </h2>
                <div className="soon-paper-rules">
                  <span />
                  <span />
                </div>
                <div className="soon-sign">
                  <svg viewBox="0 0 168 58" fill="none">
                    <path
                      d="M10 50L13 11C15 4 25 4 24 14C21 28 16 50 14 50C26 18 40 12 38 32C37 46 48 42 56 26C62 12 74 14 71 34C69 48 82 40 96 28C108 16 134 22 158 26"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M18 52c38 5 84 0 138-7"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div className="soon-stamp">
                  <svg viewBox="0 0 100 100">
                    <defs>
                      <radialGradient id="soon-wax" cx="36%" cy="30%">
                        <stop offset="0%" stopColor="#f1e0b8" />
                        <stop offset="46%" stopColor="#d1ae74" />
                        <stop offset="100%" stopColor="#9a7540" />
                      </radialGradient>
                      <radialGradient id="soon-wax-shine" cx="30%" cy="26%">
                        <stop
                          offset="0%"
                          stopColor="#fff8e6"
                          stopOpacity="0.42"
                        />
                        <stop
                          offset="62%"
                          stopColor="#c5a171"
                          stopOpacity="0"
                        />
                      </radialGradient>
                    </defs>
                    <path
                      fill="#6f542c"
                      transform="translate(1.4 2.2)"
                      d="M50.00 10.80 Q58.16 3.71 63.41 13.16 Q73.50 9.30 75.20 19.97 Q86.00 19.79 83.95 30.40 Q94.17 33.93 88.60 43.19 Q97.00 50.00 88.60 56.81 Q94.17 66.07 83.95 69.60 Q86.00 80.21 75.20 80.03 Q73.50 90.70 63.41 86.84 Q58.16 96.29 50.00 89.20 Q41.84 96.29 36.59 86.84 Q26.50 90.70 24.80 80.03 Q14.00 80.21 16.05 69.60 Q5.83 66.07 11.40 56.81 Q3.00 50.00 11.40 43.19 Q5.83 33.93 16.05 30.40 Q14.00 19.79 24.80 19.97 Q26.50 9.30 36.59 13.16 Q41.84 3.71 50.00 10.80Z"
                    />
                    <path
                      fill="url(#soon-wax)"
                      d="M50.00 10.80 Q58.16 3.71 63.41 13.16 Q73.50 9.30 75.20 19.97 Q86.00 19.79 83.95 30.40 Q94.17 33.93 88.60 43.19 Q97.00 50.00 88.60 56.81 Q94.17 66.07 83.95 69.60 Q86.00 80.21 75.20 80.03 Q73.50 90.70 63.41 86.84 Q58.16 96.29 50.00 89.20 Q41.84 96.29 36.59 86.84 Q26.50 90.70 24.80 80.03 Q14.00 80.21 16.05 69.60 Q5.83 66.07 11.40 56.81 Q3.00 50.00 11.40 43.19 Q5.83 33.93 16.05 30.40 Q14.00 19.79 24.80 19.97 Q26.50 9.30 36.59 13.16 Q41.84 3.71 50.00 10.80Z"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="31.5"
                      fill="none"
                      stroke="#7a5a32"
                      strokeOpacity="0.45"
                      strokeWidth="1.1"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="28"
                      fill="url(#soon-wax-shine)"
                      stroke="#f3e4c4"
                      strokeOpacity="0.55"
                      strokeWidth="0.7"
                    />
                    <g
                      fill="none"
                      transform="translate(38.2 34.6) scale(0.66)"
                    >
                      <path
                        d="M4 35V8h12c11 0 11 17 0 17H10M13 35V3h11c11 0 11 16 0 16h-5"
                        stroke="#7a5c30"
                        strokeWidth="2.35"
                      />
                    </g>
                  </svg>
                </div>
              </article>
              <aside className="soon-care">
                <span className="soon-care-mark">
                  <Icon name="document" size={16} />
                </span>
                <div>
                  <span className="soon-care-kicker">This page</span>
                  <strong>No bookings yet—only a launch notice.</strong>
                </div>
              </aside>
            </div>
          </div>
          <div className="soon-hero-bar">
            <div className="container soon-hero-bar-inner">
              <span>
                Home, closing table, or online—when we open, we meet you there.
              </span>
            </div>
          </div>
        </section>
        <section
          id="whats-ahead"
          className="soon-ahead"
          aria-labelledby="ahead-title"
        >
          <div className="container">
            <div className="soon-ahead-head">
              <div>
                <h2 id="ahead-title">What opens with us</h2>
                <p className="soon-ahead-sub">Services planned for launch</p>
              </div>
              <p>
                Mobile and in-person first.
                <br />
                Online notarization later.
              </p>
            </div>
            <div className="soon-cards">
              {SERVICES.map((item) => (
                <article key={item.title} className="soon-card">
                  <div className="soon-card-icon" aria-hidden="true">
                    <Icon name={item.icon} size={22} />
                  </div>
                  <div className="soon-card-copy">
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                    {item.badge ? (
                      <span className="soon-card-badge">{item.badge}</span>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <NewsletterSignup
          className="soon-launch"
          source="coming_soon"
          title="Get a note when booking opens."
          description="We’ll email you when ProvenPaper takes requests in Orlando and Central Florida. Confirm by email; leave anytime. This is not an appointment."
          buttonLabel="Notify me at launch"
        />
      </main>
      <footer className="soon-footer">
        <div className="container soon-footer-inner">
          <span>
            <span className="soon-foot-mark">© 2026 – 2027 ProvenPaper. </span>
            Every signature matters.
          </span>
          <nav aria-label="Coming soon">
            <button type="button" onClick={() => setAbout(true)}>
              About the launch
            </button>
            <button type="button" onClick={() => setPrivacy(true)}>
              Privacy
            </button>
          </nav>
        </div>
      </footer>
      <PrivacyModal open={privacy} onClose={() => setPrivacy(false)} />
      <AboutLaunchDialog open={about} onClose={() => setAbout(false)} />
    </>
  );
}

function AboutLaunchDialog({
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
      aria-labelledby="about-launch-title"
    >
      <div className="dialog-inner">
        <div className="dialog-heading">
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close about the launch"
          >
            <Icon name="close" />
          </button>
        </div>
        <h2 id="about-launch-title">About the launch</h2>
        <p className="dialog-subhead">What this page is—and is not</p>
        <p>
          ProvenPaper is preparing mobile and in-person notary service for
          Orlando and Central Florida. This page is a public launch notice. It
          does not take bookings, hold times, or payments.
        </p>
        <p>
          When we open, you can request a visit at home, at a closing table, or
          at a care facility. Online notarization stays gated until Florida
          registration and our provider account are ready.
        </p>
        <p>
          On the full site, a selected time is a short hold for review—not a
          confirmation—until we accept the request.
        </p>
        <button className="button button-navy" onClick={onClose}>
          Back to ProvenPaper
          <Icon name="arrow" size={18} />
        </button>
      </div>
    </dialog>
  );
}
