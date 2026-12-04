"use client";
import { useId, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { faqItems } from "@/lib/content/faq";

const questions = faqItems;

export default function FAQ() {
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState(0);

  function toggle(index: number) {
    setOpenIndex((prev) => (prev === index ? -1 : index));
  }

  return (
    <section className="section faq-section" id="faq">
      <div className="container faq-layout">
        <div>
          <span className="eyebrow">A LITTLE CLARITY, BEFORE YOU BOOK.</span>
          <h2>
            Good questions.
            <br />
            <em>Clear answers.</em>
          </h2>
          <p>
            Need to talk it through?
            <br />
            <a href={`tel:+1${siteConfig.phone}`}>We’re a phone call away.</a>
          </p>
        </div>
        <div className="faq-list">
          {questions.map(([q, a], index) => {
            const panelId = `${baseId}-panel-${index}`;
            const buttonId = `${baseId}-button-${index}`;
            const isOpen = openIndex === index;
            return (
              <div
                key={q}
                className={`faq-item${isOpen ? " is-open" : ""}`}
              >
                <button
                  type="button"
                  id={buttonId}
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(index)}
                >
                  <span>{q}</span>
                  <span className="faq-plus" aria-hidden="true">
                    +
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="faq-panel"
                  aria-hidden={!isOpen}
                  inert={!isOpen ? true : undefined}
                >
                  <div className="faq-panel-inner">
                    <p>{a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
