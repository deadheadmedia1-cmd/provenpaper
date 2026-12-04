"use client";
import { Brand, Icon } from "./Icon";
import { siteConfig } from "@/lib/site-config";
export default function Footer({
  onBook,
  onPrivacy,
}: {
  onBook: () => void;
  onPrivacy: () => void;
}) {
  return (
    <>
      <section className="final-cta">
        <div className="container final-cta-inner">
          <div>
            <h2>
              Let’s put a little <em>certainty</em> in your day.
            </h2>
            <span className="eyebrow">YOUR NEXT SIGNATURE, SIMPLIFIED.</span>
          </div>
          <button className="button button-navy" onClick={onBook}>
            Book Now
            <Icon name="arrow" size={18} />
          </button>
        </div>
      </section>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand">
              <Brand
                light
                href="#hero"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
              <p>
                Important documents.
                <br />
                Human-first service.
                <br />
                Orlando, Florida.
              </p>
            </div>
            <div className="footer-links">
              <span>EXPLORE</span>
              <a
                href="#hero"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Home
              </a>
              <a href="#services">Our services</a>
              <a href="#how-it-works">How it works</a>
              <a href="#pricing">Fee schedule</a>
              <a href="#faq">Common questions</a>
            </div>
            <div className="footer-links">
              <span>LET’S CONNECT</span>
              <a href={`tel:+1${siteConfig.phone}`}>
                <Icon name="phone" size={18} />
                {siteConfig.phoneDisplay}
              </a>
              <a href="#service-area">
                <Icon name="pin" size={18} />
                Orlando & Central Florida
              </a>
              <button onClick={onBook}>
                Plan an appointment
                <Icon name="arrow-up" size={16} />
              </button>
            </div>
          </div>
          <div className="legal-notice">
            <Icon name="shield" size={22} />
            <div>
              <strong>FLORIDA NOTARY NOTICE</strong>
              <p>
                I AM NOT AN ATTORNEY LICENSED TO PRACTICE LAW IN THE STATE OF
                FLORIDA, AND I MAY NOT GIVE LEGAL ADVICE OR ACCEPT FEES FOR
                LEGAL ADVICE.
              </p>
              <span>
                Provenpaper provides notarial services, not legal
                representation. We do not select legal forms, determine the
                appropriate notarial act, or advise on a document’s legal
                effect.
              </span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} Provenpaper. All rights reserved.
            </span>
            <button onClick={onPrivacy}>
              Privacy & website terms
              <Icon name="arrow-up" size={13} />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
