"use client";
import FloridaMap from "./FloridaMap";
import { Icon } from "./Icon";
import { siteConfig } from "@/lib/site-config";
export default function ServiceArea({
  city,
  onSelect,
  onBook,
}: {
  city: string;
  onSelect: (s: string) => void;
  onBook: () => void;
}) {
  return (
    <section className="section area-section" id="service-area">
      <div className="container">
        <div className="area-layout">
          <div className="area-map">
            <FloridaMap compact selected={city} onSelect={onSelect} />
            <div className="area-map-card">
              <span className="location-pulse" />
              <div>
                <strong>{city}</strong>
                <small>Mobile service · quote by location</small>
              </div>
              <Icon name="pin" size={24} />
            </div>
          </div>
          <div className="area-copy">
            <h2>
              Around the corner.
              <br />
              <em>Or a click away.</em>
            </h2>
            <p>
              Based in Orlando, serving the places you live and work across
              Central Florida. Choose an area to start planning your visit.
              Nearby communities such as{" "}
              {siteConfig.surroundingCommunities.join(" and ")} can be quoted
              for travel — they are not separate booking sites.
            </p>
            <div
              className="city-chips"
              role="group"
              aria-label="Select your service area"
            >
              {siteConfig.areas.map((c) => (
                <button
                  key={c}
                  aria-pressed={city === c}
                  className={city === c ? "active" : ""}
                  onClick={() => onSelect(c)}
                >
                  {c}
                  {city === c && <Icon name="check" size={16} />}
                </button>
              ))}
            </div>
            <p className="area-small">
              Outside these areas? Call to discuss travel. Evening visits run
              6–9pm ET weeknights; weekends 9am–5pm ET. Online notarization may
              be an alternative for eligible documents and signers once
              registration is live.
            </p>
            <button className="text-link" onClick={onBook}>
              Plan a visit in {city}
              <Icon name="arrow-up" size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
