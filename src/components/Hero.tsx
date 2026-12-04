"use client";
import { Icon } from "./Icon";
import FloridaMap from "./FloridaMap";
import {
  heroTickerServices,
  localDate,
  siteConfig,
  type Service,
} from "@/lib/site-config";
export type Appointment = {
  service: Service;
  city: string;
  date: string;
  time: string;
  acts: number;
};
export default function Hero({
  appointment,
  setAppointment,
  onBook,
  onUrgent,
  onQuote,
}: {
  appointment: Appointment;
  setAppointment: (a: Appointment) => void;
  onBook: () => void;
  onUrgent: () => void;
  onQuote: () => void;
}) {
  const set = (patch: Partial<Appointment>) =>
    setAppointment({ ...appointment, ...patch });
  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      <div className="hero-map" aria-hidden="true">
        <div className="hero-map-stage">
          <FloridaMap
            selected={appointment.city}
            onSelect={(city) => set({ city })}
          />
        </div>
      </div>
      <div className="hero-map-glow" aria-hidden="true" />
      <div className="hero-grain" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <h1 id="hero-title">
            <span className="hero-title-lead">Make it official.</span>
            <br />
            Keep life moving.
          </h1>
          <p>
            A notary that meets you where you are—at home, at the closing table,
            or online—for life’s important signatures across Central Florida.
          </p>
          <div className="hero-cta">
            <div className="hero-buttons">
              <button className="button button-gold hero-book" onClick={onBook}>
                Book Now
                <Icon name="arrow" size={22} />
              </button>
            </div>
          </div>
        </div>
        <div className="booking-widget" id="booking">
          <div className="widget-topline">
            <h2>Let’s make it happen.</h2>
            <span className="widget-calendar-icon" aria-hidden="true">
              <Icon name="calendar" size={28} />
            </span>
          </div>
          <p className="widget-subhead">
            Find the right notary service for you.
          </p>
          <div
            className="booking-tabs"
            role="group"
            aria-label="Appointment format"
          >
            <button
              aria-pressed={appointment.service !== "online"}
              className={appointment.service !== "online" ? "selected" : ""}
              onClick={() => set({ service: "mobile" })}
            >
              <Icon name="pin" size={18} />
              Come to me
            </button>
            <button
              aria-pressed={appointment.service === "online"}
              className={appointment.service === "online" ? "selected" : ""}
              onClick={() => set({ service: "online" })}
            >
              <Icon name="video" size={18} />
              Meet online
            </button>
          </div>
          <div className="widget-fields">
            <label className="field-label">
              I need help with
              <div className="select-wrap">
                <Icon name="document" size={18} />
                <select
                  aria-label="Notary service"
                  value={appointment.service}
                  onChange={(e) => set({ service: e.target.value as Service })}
                >
                  <option value="mobile">Mobile notarization</option>
                  <option value="online">Remote online notarization</option>
                  <option value="loan">Loan signing</option>
                  <option value="care">Hospital & senior care</option>
                </select>
                <Icon name="chevron" size={16} />
              </div>
            </label>
            <div className="field-pair">
              <label className="field-label">
                {appointment.service === "online" ? "Meeting" : "Your area"}
                <div className="select-wrap">
                  <Icon
                    name={appointment.service === "online" ? "globe" : "pin"}
                    size={18}
                  />
                  {appointment.service === "online" ? (
                    <span className="field-static">Online video</span>
                  ) : (
                    <select
                      aria-label="Service area"
                      value={appointment.city}
                      onChange={(e) => set({ city: e.target.value })}
                    >
                      {siteConfig.areas.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </div>
              </label>
              <label className="field-label">
                Preferred date
                <div className="select-wrap date-wrap">
                  <Icon name="calendar" size={18} />
                  <input
                    type="date"
                    aria-label="Preferred date"
                    min={localDate()}
                    value={appointment.date}
                    onInput={(e) => set({ date: e.currentTarget.value })}
                    onChange={(e) => set({ date: e.target.value })}
                    required
                    suppressHydrationWarning
                  />
                </div>
              </label>
            </div>
          </div>
          <button className="button button-navy widget-submit" onClick={onBook}>
            Choose a time
            <Icon name="arrow" size={18} />
          </button>
          <p className="hero-alt-paths">
            <button type="button" className="text-link" onClick={onUrgent}>
              Request urgent service
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="text-link" onClick={onQuote}>
              Request a custom quote
            </button>
          </p>
          <div className="widget-bottom">
            <span className="small-availability-dot" />
            <span>In person or online. Always personal.</span>
          </div>
        </div>
      </div>
      <div className="hero-bottom">
        <div className="hero-bottom-bar">
          <div className="hero-ticker" aria-label="Services we offer">
            <div className="hero-ticker-track">
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="hero-ticker-group"
                  aria-hidden={copy === 1 ? true : undefined}
                >
                  {heroTickerServices.map((label) => (
                    <span key={`${copy}-${label}`} className="hero-ticker-item">
                      {label}
                      <small aria-hidden="true">·</small>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <a
            className="hero-bottom-scroll"
            href="#services"
            aria-label="Explore our services"
          >
            <Icon name="arrow" size={20} className="arrow-down" />
          </a>
        </div>
      </div>
    </section>
  );
}
