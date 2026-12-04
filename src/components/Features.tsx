"use client";
import { Icon, type IconName } from "./Icon";
import type { RequestKind } from "@/lib/booking/catalog";
import { type Service } from "@/lib/site-config";
const services: {
  id: Service;
  icon: IconName;
  tag: string;
  title: string;
  description: string;
  items: string[];
  cta: string;
}[] = [
  {
    id: "mobile",
    icon: "home",
    tag: "Mobile notary",
    title: "Your location.\nOur signature service.",
    description:
      "We come to you—at headquarters, law firms, and financial offices, as well as homes and other locations that work for everyday notarizations.",
    items: [
      "Acknowledgments & sworn statements",
      "Personal, corporate & financial documents",
      "HQ, law firms, offices, and homes",
    ],
    cta: "Book a mobile notary",
  },
  {
    id: "loan",
    icon: "building",
    tag: "Loan signing · in training",
    title: "A smoother path\nto closing day.",
    description:
      "Loan signing support is in training. You can request a custom quote; we do not currently offer live loan slots or claim specialized certification.",
    items: [
      "Quote-only until training is complete",
      "Starting packages from $175 (local, when live)",
      "Itemized quote after package review",
    ],
    cta: "Request a loan signing quote",
  },
  {
    id: "care",
    icon: "heart",
    tag: "Hospital & senior care",
    title: "A little extra care.\nRight where it matters.",
    description:
      "Considerate notary visits at hospitals, assisted living communities, and senior facilities. We work around your circumstances.",
    items: [
      "Bedside & facility appointments",
      "Starting visits from $85 (local)",
      "Extras quoted upfront before we extend",
    ],
    cta: "Arrange a care visit",
  },
];
export default function Features({
  onBook,
}: {
  onBook: (service: Service, kind?: RequestKind) => void;
}) {
  return (
    <section className="section services-section" id="services">
      <div className="container">
        <div className="section-heading">
          <div>
            <h2>
              Important moments.
              <br />
              Considered service.
            </h2>
            <span className="eyebrow">
              Acknowledgments, closings, and facility visits
            </span>
          </div>
          <p>
            From everyday paperwork to life’s bigger milestones, we make the
            signing part feel simple.
          </p>
        </div>
        <div className="services-grid">
          {services.map((s) => (
            <article key={s.id} className={"service-card service-" + s.id}>
              <div className="service-visual">
                <div className="service-icon">
                  <Icon name={s.icon} size={38} />
                </div>
                <div className="line-art">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="service-visual-tag">{s.tag}</span>
              </div>
              <div className="service-card-body">
                <h3>
                  {s.title.split("\n").map((t, i) => (
                    <span key={i}>
                      {t}
                      {i === 0 && <br />}
                    </span>
                  ))}
                </h3>
                <p>{s.description}</p>
                <ul>
                  {s.items.map((item) => (
                    <li key={item}>
                      <Icon name="check" size={15} />
                      {item}
                    </li>
                  ))}
                </ul>
                <button className="text-link" onClick={() => onBook(s.id)}>
                  {s.cta}
                  <Icon name="arrow-up" size={18} />
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="online-strip group-strip">
          <div className="online-strip-main">
            <div className="online-strip-heading">
              <span className="online-icon" aria-hidden="true">
                <Icon name="building" size={26} />
              </span>
              <div className="online-strip-titles">
                <h3>Organized group signings. We come to the workplace.</h3>
                <span className="eyebrow">Corporate, law, and financial offices</span>
              </div>
            </div>
            <p>
              Need several people to sign at headquarters, a law firm, a
              financial office, or an event? The mobile notary comes to you and
              runs an organized multi-signer session. Request a custom quote
              with an estimated signer count—this is not a confirmed
              appointment.
            </p>
          </div>
          <button
            className="text-link"
            onClick={() => onBook("mobile", "custom_quote")}
          >
            Request a group signing quote
            <Icon name="arrow-up" size={16} />
          </button>
        </div>
        <div className="online-strip">
          <div className="online-strip-main">
            <div className="online-strip-heading">
              <span className="online-icon" aria-hidden="true">
                <Icon name="video" size={26} />
              </span>
              <div className="online-strip-titles">
                <h3>Make it official from wherever you are.</h3>
                <span className="eyebrow">Remote online notarization</span>
              </div>
            </div>
            <p>
              Remote online notarization is in Florida registration. You can
              register interest; we will not take RON appointments or payment
              until registration and the provider account are ready.
            </p>
          </div>
          <button className="text-link" onClick={() => onBook("online")}>
            Register RON interest
            <Icon name="arrow-up" size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
export function HowItWorks() {
  return (
    <section className="how-section section" id="how-it-works">
      <div className="container">
        <div className="section-heading">
          <div>
            <h2>Three steps. One less thing to manage.</h2>
            <span className="eyebrow">Request → prepare → meet and sign</span>
          </div>
        </div>
        <div className="steps-grid">
          {[
            {
              n: "01",
              icon: "calendar" as IconName,
              title: "Tell us what you need.",
              text: "Book an available evening or weekend time, request urgent service, or request a custom quote. Workplace and large-crowd sessions are quoted first, then scheduled after review. We’ll review the details—nothing is confirmed until the notary accepts. You can reschedule or cancel from your request link.",
            },
            {
              n: "02",
              icon: "document" as IconName,
              title: "Have the essentials ready.",
              text: "Bring your complete documents and acceptable identification. Confirm any witness requirements in advance.",
            },
            {
              n: "03",
              icon: "check" as IconName,
              title: "Meet. Sign. Keep moving.",
              text: "Meet your notary in person or through an eligible online session. We verify identity and complete the notarial act.",
            },
          ].map((step) => (
            <div className="step" key={step.n}>
              <div className="step-top">
                <span>{step.n}</span>
                <Icon name={step.icon} size={25} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
        <p className="readiness-note">
          <Icon name="shield" size={22} />
          Every signer must participate willingly and meet the applicable
          identification and legal requirements.
        </p>
      </div>
    </section>
  );
}
