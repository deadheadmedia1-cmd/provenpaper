"use client";
import { Icon } from "./Icon";
import { LOCAL_TRAVEL_MILES, serviceStartingPrices } from "@/lib/site-config";

export default function Pricing({
  onBook,
  onQuote,
}: {
  onBook: () => void;
  onQuote?: () => void;
}) {
  return (
    <section className="section pricing-section" id="pricing">
      <div className="container pricing-layout">
        <div className="pricing-copy">
          <h2>
            Clear fees.
            <br />
            <em>From the start.</em>
          </h2>
          <span className="eyebrow">
            NO GUESSWORK. NO FINE-PRINT SURPRISES.
          </span>
          <p>
            Starting appointment totals are shown for loan signings and facility
            visits. Every booking still receives an itemized quote before you
            confirm—notarial acts listed separately from travel and coordination.
          </p>
          <div className="fee-promise">
            <Icon name="document" size={28} />
            <div>
              <strong>One clear, itemized quote.</strong>
              <p>
                Your service, location, package size, number of notarial acts,
                and timing determine the final accepted total.
              </p>
            </div>
          </div>
          <button className="text-link" onClick={onBook}>
            Plan your appointment
            <Icon name="arrow-up" size={16} />
          </button>
          {onQuote ? (
            <button className="text-link" onClick={onQuote}>
              Request a custom quote
              <Icon name="arrow-up" size={16} />
            </button>
          ) : null}
        </div>
        <div className="pricing-table-wrap">
          <div className="table-top">
            <span>THE FEE SCHEDULE</span>
            <span>USD</span>
          </div>
          <table>
            <caption className="sr-only">
              Florida notarial fee limits and starting appointment totals with
              separately quoted extras
            </caption>
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Fee</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>In-person notarization</strong>
                  <small>Per notarial act · Florida statutory maximum</small>
                </td>
                <td>$10</td>
              </tr>
              <tr>
                <td>
                  <strong>Remote online notarization</strong>
                  <small>
                    Per online notarial act · Florida statutory maximum
                  </small>
                </td>
                <td>$25</td>
              </tr>
              <tr>
                <td>
                  <strong>Mobile travel & convenience</strong>
                  <small>
                    Outside a starting package · based on location and needs
                  </small>
                </td>
                <td>Quoted upfront</td>
              </tr>
              <tr>
                <td>
                  <strong>Loan signing appointments</strong>
                  <small>
                    In training — custom quote only. {serviceStartingPrices.loan.blurb}
                  </small>
                </td>
                <td>{serviceStartingPrices.loan.label}</td>
              </tr>
              <tr>
                <td>
                  <strong>Hospital & senior facility visits</strong>
                  <small>{serviceStartingPrices.care.blurb}</small>
                </td>
                <td>{serviceStartingPrices.care.label}</td>
              </tr>
            </tbody>
          </table>
          <div className="pricing-includes">
            <p>
              <strong>Loan signing starting package (local)</strong> includes
              travel within {LOCAL_TRAVEL_MILES} road miles of our business base,
              up to 60 minutes on-site, two printed sets of a package up to 100
              pages each, one nearby carrier drop using a client-provided prepaid
              shipping label, and an agreed number of notarial acts itemized in
              the quote. Larger packages, scanbacks, additional travel, and
              extended appointments are quoted separately. More involved
              buyer/refinance appointments commonly land in the $200–$250 range
              after package review.
            </p>
            <p>
              <strong>Facility visit starting total (${(serviceStartingPrices.care.fromCents / 100).toFixed(0)})</strong>{" "}
              is structured as $75 travel &amp; coordination + $10 for one
              completed notarial act. Extras, agreed before extending: additional
              notarial acts $10 each; waiting beyond the included 30 minutes $20
              per additional 15 minutes; parking, tolls, witnesses, and extended
              travel quoted beforehand.
            </p>
          </div>
          <p className="table-footnote">
            Notarial fees follow{" "}
            <a
              href="https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.05.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              Fla. Stat. § 117.05
            </a>{" "}
            (ordinary in-person acts generally capped at $10 per act, with
            statutory exceptions) and{" "}
            <a
              href="https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.275.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              § 117.275
            </a>{" "}
            (online acts). Starting package totals are appointment prices, not a
            substitute for the itemized notarial line. “Local” means within{" "}
            {LOCAL_TRAVEL_MILES} road miles of our business base—cross-metro
            travel is quoted separately. No fee is charged for notarizing a
            vote-by-mail ballot.
          </p>
        </div>
      </div>
    </section>
  );
}
