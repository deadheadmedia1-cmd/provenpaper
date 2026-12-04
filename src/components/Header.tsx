"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Brand, Icon } from "./Icon";
import { siteConfig } from "@/lib/site-config";

export default function Header({ onBook }: { onBook: () => void }) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const scrollIdleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearIdleTimer = () => {
      if (scrollIdleTimer.current) clearTimeout(scrollIdleTimer.current);
    };

    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      if (y > 12) {
        setScrolling(true);
        clearIdleTimer();
        scrollIdleTimer.current = setTimeout(() => setScrolling(false), 160);
      } else {
        setScrolling(false);
        clearIdleTimer();
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearIdleTimer();
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const headerClass = [
    "site-header",
    scrolled || menu ? "is-scrolled" : "",
    scrolling ? "is-scrolling" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const goToHero = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className={headerClass}>
      <div className="container header-inner">
        <Brand href="#hero" onClick={goToHero} />
        <nav
          aria-label="Main navigation"
          className={menu ? "nav-links nav-open" : "nav-links"}
        >
          <a href="#hero" onClick={goToHero}>
            Home
          </a>
          <a href="#services" onClick={() => setMenu(false)}>
            Our services
          </a>
          <a href="#how-it-works" onClick={() => setMenu(false)}>
            How it works
          </a>
          <a href="#pricing" onClick={() => setMenu(false)}>
            Pricing
          </a>
          <a href="#service-area" onClick={() => setMenu(false)}>
            Service area
          </a>
        </nav>
        <div className="header-actions">
          <a className="header-phone" href={`tel:+1${siteConfig.phone}`}>
            <Icon name="phone" size={19} />
            {siteConfig.phoneDisplay}
          </a>
          <button className="button button-navy button-small" onClick={onBook}>
            Book now
            <Icon name="arrow" size={17} />
          </button>
          <button
            className="menu-toggle"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="mobile-navigation"
            onClick={() => setMenu(!menu)}
          >
            <Icon name={menu ? "close" : "menu"} />
          </button>
        </div>
      </div>
      {menu && (
        <nav
          id="mobile-navigation"
          className="mobile-nav"
          aria-label="Mobile navigation"
        >
          {[
            ["Home", "hero"],
            ["Our services", "services"],
            ["How it works", "how-it-works"],
            ["Pricing", "pricing"],
            ["Service area", "service-area"],
            ["Questions", "faq"],
          ].map(([label, id]) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={id === "hero" ? goToHero : () => setMenu(false)}
            >
              {label}
              <Icon name="arrow" size={16} />
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
