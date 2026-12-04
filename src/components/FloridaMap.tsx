"use client";
import { Icon } from "./Icon";
const cities = [
  { name: "Lake Mary", x: 66, y: 16 },
  { name: "Winter Park", x: 64, y: 38 },
  { name: "Orlando", x: 56, y: 54 },
  { name: "Winter Garden", x: 25, y: 49 },
  { name: "Kissimmee", x: 51, y: 84 },
  { name: "Oviedo", x: 84, y: 31 },
];
const LAND =
  "M48 28C210 4 410 12 605 10C742 8 868 38 928 118C978 196 992 268 974 338C1008 412 986 498 932 558C978 612 918 668 812 692C668 716 430 704 248 686C112 672 18 552 24 402C12 268 10 92 48 28Z";
export default function FloridaMap({
  selected,
  onSelect,
  compact = false,
}: {
  selected: string;
  onSelect: (city: string) => void;
  compact?: boolean;
}) {
  const uid = compact ? "sm" : "lg";
  return (
    <div
      className={`florida-map ${compact ? "map-compact" : ""}`}
      aria-label="Illustrative Central Florida service map"
    >
      <svg
        className="map-art"
        viewBox="0 0 1000 700"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`ocean-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#08161c" />
            <stop offset="55%" stopColor="#0a1e26" />
            <stop offset="100%" stopColor="#0c2832" />
          </linearGradient>
          <pattern
            id={`graticule-${uid}`}
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M80 0V80M0 80H80"
              stroke="#8fb4b8"
              strokeWidth="0.6"
              opacity="0.22"
            />
          </pattern>
          <pattern
            id={`streets-${uid}`}
            width="42"
            height="42"
            patternTransform="rotate(-16)"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 14H42M0 28H42M14 0V42M28 0V42"
              stroke="#9ec4c8"
              strokeWidth="0.55"
              opacity="0.35"
            />
          </pattern>
          <clipPath id={`land-clip-${uid}`}>
            <path d={LAND} />
          </clipPath>
          <radialGradient id={`city-glow-${uid}`} cx="56%" cy="54%" r="28%">
            <stop offset="0%" stopColor="#c5a171" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#3d6a72" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#102832" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect
          className="map-ocean"
          width="1000"
          height="700"
          fill={`url(#ocean-${uid})`}
        />
        <path
          className="map-coast-glow"
          d={LAND}
          fill="#1b4a52"
          opacity="0.45"
          transform="translate(10 4)"
        />
        <path className="map-land" d={LAND} fill="#184048" />
        <g className="map-water">
          <ellipse cx="292" cy="328" rx="78" ry="52" />
          <ellipse cx="638" cy="92" rx="58" ry="30" />
          <ellipse cx="498" cy="578" rx="68" ry="44" />
          <ellipse cx="582" cy="552" rx="40" ry="30" />
          <ellipse cx="572" cy="428" rx="24" ry="17" />
          <ellipse cx="708" cy="168" rx="32" ry="18" />
          <ellipse cx="738" cy="214" rx="16" ry="11" />
          <ellipse cx="430" cy="250" rx="18" ry="12" />
          <ellipse cx="360" cy="470" rx="22" ry="14" />
        </g>
        <rect
          className="map-graticule"
          width="1000"
          height="700"
          fill={`url(#graticule-${uid})`}
          clipPath={`url(#land-clip-${uid})`}
          opacity="0.55"
        />
        <rect
          className="map-streets"
          width="1000"
          height="700"
          fill={`url(#streets-${uid})`}
          clipPath={`url(#land-clip-${uid})`}
          opacity="0.5"
        />
        <circle
          className="map-metro-glow"
          cx="560"
          cy="380"
          r="210"
          fill={`url(#city-glow-${uid})`}
        />
        <g
          className="map-arterials"
          clipPath={`url(#land-clip-${uid})`}
          stroke="#8eafb4"
          strokeWidth="2.2"
          opacity="0.45"
        >
          <path d="M40 368H960" />
          <path d="M210 20C250 210 280 390 240 690" />
          <path d="M820 20C780 240 760 430 790 690" />
          <path d="M120 240C340 220 620 210 920 250" />
          <path d="M90 520C360 500 640 530 940 500" />
        </g>
        <g className="map-highways" clipPath={`url(#land-clip-${uid})`}>
          <path
            className="map-turnpike"
            d="M710 10C690 160 650 330 600 470C560 560 520 640 490 720"
          />
          <path
            className="map-417"
            d="M470 250C540 210 660 230 710 320C750 410 700 500 600 530C500 555 430 500 430 400C430 310 410 280 470 250Z"
          />
          <path className="map-408" d="M160 372C340 360 560 368 900 354" />
        </g>
        <g className="map-i4-wrap" clipPath={`url(#land-clip-${uid})`}>
          <path
            className="map-i4-bed"
            d="M720 8C680 140 640 250 560 378C470 520 400 600 330 720"
          />
          <path
            className="map-i4"
            d="M720 8C680 140 640 250 560 378C470 520 400 600 330 720"
          />
        </g>
        <circle
          className="map-orlando-ring"
          cx="560"
          cy="378"
          r="118"
          stroke="#c5a171"
          strokeDasharray="5 10"
          opacity="0.28"
        />
        <circle
          className="map-orlando-ring-inner"
          cx="560"
          cy="378"
          r="62"
          stroke="#c5a171"
          opacity="0.16"
        />
      </svg>
      <span className="map-highway">I-4</span>
      {cities.map((city) => (
        <button
          key={city.name}
          className={`map-city ${selected === city.name ? "city-active" : ""} ${city.name === "Orlando" ? "map-city-orlando" : ""}`}
          style={{ left: city.x + "%", top: city.y + "%" }}
          onClick={() => onSelect(city.name)}
          aria-pressed={selected === city.name}
          aria-label={`Choose ${city.name} service area`}
        >
          <span className="map-dot" />
          <span>{city.name}</span>
        </button>
      ))}
      {compact && (
        <div className="map-label">
          <Icon name="pin" size={16} />
          <span>CENTRAL FLORIDA, COVERED.</span>
        </div>
      )}
      <span className="map-caption">
        Illustrative service area · not for navigation
      </span>
    </div>
  );
}
