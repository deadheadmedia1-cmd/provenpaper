"use client";
import {
  OWNER_SECTIONS,
  ownerSectionLabels,
  type OwnerSection,
} from "@/components/owner/owner-sections";

export function OwnerNav({
  section,
  onChange,
}: {
  section: OwnerSection;
  onChange: (next: OwnerSection) => void;
}) {
  return (
    <nav className="owner-nav" aria-label="Owner sections">
      {OWNER_SECTIONS.map((id) => (
        <button
          key={id}
          type="button"
          className={id === section ? "is-active" : undefined}
          aria-current={id === section ? "page" : undefined}
          onClick={() => onChange(id)}
        >
          {ownerSectionLabels[id]}
        </button>
      ))}
    </nav>
  );
}
