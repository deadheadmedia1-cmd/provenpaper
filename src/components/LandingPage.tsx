"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import Header from "./Header";
import Hero, { type Appointment } from "./Hero";
import Features, { HowItWorks } from "./Features";
import Pricing from "./Pricing";
import ServiceArea from "./ServiceArea";
import FAQ from "./FAQ";
import Footer from "./Footer";
import NewsletterSignup from "./NewsletterSignup";
import { Icon } from "./Icon";
import { localDate, type Service, siteConfig } from "@/lib/site-config";
import type { RequestKind } from "@/lib/booking/catalog";
const BookingModal = dynamic(() => import("./BookingModal"), { ssr: false });
const PrivacyModal = dynamic(() => import("./PrivacyModal"), { ssr: false });
export default function LandingPage() {
  const [appointment, setAppointment] = useState<Appointment>({
    service: "mobile",
    city: "Orlando",
    date: "",
    time: "",
    acts: 1,
  });
  const [requestKind, setRequestKind] = useState<RequestKind>("scheduled");
  const [booking, setBooking] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const book = (service?: Service, kind: RequestKind = "scheduled") => {
    const nextKind =
      (service === "loan" || service === "online") && kind === "scheduled"
        ? "custom_quote"
        : kind;
    setRequestKind(nextKind);
    setAppointment((a) => ({
      ...a,
      service: service || a.service,
      date: a.date || localDate(),
    }));
    setBooking(true);
  };
  return (
    <>
      <a className="skip-link" href="#main" suppressHydrationWarning>
        Skip to main content
      </a>
      <Header onBook={() => book()} />
      <main id="main">
        <Hero
          appointment={appointment}
          setAppointment={setAppointment}
          onBook={() => book()}
          onUrgent={() => book(appointment.service, "urgent")}
          onQuote={() => book(appointment.service, "custom_quote")}
        />
        <div className="values-band">
          <div className="container values-inner">
            <span>
              <Icon name="pin" size={26} />
              Mobile visits across Central Florida
            </span>
            <span>
              <Icon name="video" size={26} />
              Online notarization when gated live
            </span>
            <span>
              <Icon name="document" size={26} />
              Itemized fees before you commit
            </span>
            <span>
              <Icon name="clock" size={26} />
              Weeknights 6–9pm · weekends 9–5
            </span>
          </div>
        </div>
        <Features onBook={book} />
        <HowItWorks />
        <Pricing
          onBook={() => book()}
          onQuote={() => book("care", "custom_quote")}
        />
        <ServiceArea
          city={appointment.city}
          onSelect={(city) => setAppointment((a) => ({ ...a, city }))}
          onBook={() => book()}
        />
        <FAQ />
        <NewsletterSignup />
        <Footer onBook={() => book()} onPrivacy={() => setPrivacy(true)} />
      </main>
      <div className="mobile-booking-bar">
        <a href={`tel:+1${siteConfig.phone}`}>
          <Icon name="phone" size={19} />
          Call us
        </a>
        <button className="button button-gold" onClick={() => book()}>
          Book Now
          <Icon name="arrow" size={17} />
        </button>
      </div>
      {booking && (
        <BookingModal
          open={booking}
          onClose={() => setBooking(false)}
          appointment={appointment}
          setAppointment={setAppointment}
          requestKind={requestKind}
          setRequestKind={setRequestKind}
        />
      )}{" "}
      {privacy && (
        <PrivacyModal open={privacy} onClose={() => setPrivacy(false)} />
      )}
    </>
  );
}
