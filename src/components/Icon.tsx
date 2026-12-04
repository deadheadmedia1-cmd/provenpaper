import type { CSSProperties, MouseEvent } from "react";
import Link from "next/link";
export type IconName =
  | "arrow"
  | "arrow-up"
  | "phone"
  | "pin"
  | "calendar"
  | "chevron"
  | "check"
  | "shield"
  | "clock"
  | "globe"
  | "building"
  | "heart"
  | "home"
  | "video"
  | "document"
  | "close"
  | "menu"
  | "plus"
  | "download"
  | "spark"
  | "lock";
const paths: Record<IconName, React.ReactNode> = {
  arrow: (
    <>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </>
  ),
  "arrow-up": (
    <>
      <path d="M6 18 18 6M6 6h12v12" />
    </>
  ),
  phone: (
    <path d="m7 3 3 5-2 2a15 15 0 0 0 6 6l2-2 5 3-1 4C10 22 2 14 3 4l4-1Z" />
  ),
  pin: (
    <>
      <path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 11h18m-13 5h2m4 0h2" />
    </>
  ),
  chevron: <path d="m8 10 4 4 4-4" />,
  check: <path d="m5 12 4 4L19 6" />,
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  building: (
    <>
      <path d="M3 21h18M5 21V7h14v14M3 7l9-4 9 4M9 11v6m6-6v6" />
    </>
  ),
  heart: (
    <>
      <path d="M20 5c-3-3-7-1-8 1-1-2-5-4-8-1-5 5 8 15 8 15S25 10 20 5Z" />
      <path d="M7 12h3l1-3 2 6 1-3h3" />
    </>
  ),
  home: (
    <>
      <path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="12" height="13" rx="3" />
      <path d="m15 10 6-3v11l-6-3" />
    </>
  ),
  document: (
    <>
      <path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 12h8m-8 4h5" />
    </>
  ),
  close: <path d="m6 6 12 12M6 18 18 6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  plus: <path d="M12 5v14M5 12h14" />,
  download: (
    <>
      <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
    </>
  ),
  spark: (
    <>
      <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2" />
    </>
  ),
};
export function Icon({
  name,
  size = 20,
  className = "",
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[name]}
    </svg>
  );
}
export function Brand({
  light = false,
  href = "/",
  onClick,
  tagline = "MOBILE & ONLINE NOTARY",
}: {
  light?: boolean;
  href?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  tagline?: string;
}) {
  return (
    <Link
      className={`brand ${light ? "brand-light" : ""}`}
      href={href}
      aria-label="Provenpaper home"
      onClick={onClick}
    >
      <svg
        width="36"
        height="39"
        viewBox="0 0 36 39"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 35V8h12c11 0 11 17 0 17H10M13 35V3h11c11 0 11 16 0 16h-5"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="m1 38 33-9" stroke="#BA9364" strokeWidth="2" />
      </svg>
      <span>
        provenpaper<span className="brand-dot">.</span>
        <small>{tagline}</small>
      </span>
    </Link>
  );
}
