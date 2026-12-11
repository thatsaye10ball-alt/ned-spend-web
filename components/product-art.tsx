// NED SPEND — original retail product illustration (placeholder system).
//
// Until authorized supplier photographs arrive, product tiles show a
// designed studio-style illustration of the department's product type
// (car organizer, pet care, home storage…) instead of an emoji or a
// gradient icon block. This is clearly illustration, never presented
// as photography: cards/gallery keep a "Supplier photo coming soon"
// label. When a real supplier photo exists it replaces this entirely.
//
// Original artwork drawn for NED SPEND — no Amazon/Temu/template assets.

const SCENE_BY_KEY: Record<string, string> = {
  "car-accessories": "car",
  "Car Accessories": "car",
  Automotive: "car",
  "pet-supplies": "pet",
  "Pet Supplies": "pet",
  "home-kitchen": "home",
  "Home & Kitchen": "home",
  "electronics-accessories": "tech",
  "Electronics & Accessories": "tech",
  "Electronics Gadgets": "tech",
  "fashion-accessories": "fashion",
  "Fashion & Accessories": "fashion",
  "beauty-personal-care": "beauty",
  "Beauty & Personal Care": "beauty",
  Beauty: "beauty",
  "sports-fitness": "sports",
  "Sports & Fitness": "sports",
  "toys-games": "toys",
  "Toys & Games": "toys",
};

const BACKDROP: Record<string, [string, string, string]> = {
  // [top, bottom, accent]
  car: ["#e8f1fd", "#cfe2fa", "#1769C2"],
  pet: ["#fdf3e3", "#f7e3c2", "#c47a1a"],
  home: ["#eef0fd", "#d9defa", "#5b5bd6"],
  tech: ["#e6f4fd", "#c9e6f7", "#0b7ea8"],
  fashion: ["#fdf0e6", "#f9ddc8", "#d96c2c"],
  beauty: ["#fdeef4", "#f9d7e6", "#c2437e"],
  sports: ["#e7f7ee", "#c9ecd9", "#1c8a54"],
  toys: ["#fdf6e0", "#f7e7b8", "#c9920a"],
  bag: ["#e8f1fd", "#d3e4fa", "#1769C2"],
};

const NAVY = "#14243A";
const BLUE = "#1769C2";
const SKY = "#5ea3e8";
const WHITE = "#ffffff";
const SOFT = "#dbe7f7";

function Scene({ scene, accent }: { scene: string; accent: string }) {
  switch (scene) {
    case "car":
      return (
        <g>
          {/* car body */}
          <path d="M70 196 L86 140 Q90 126 108 124 L150 122 Q172 92 210 90 L258 90 Q292 92 312 122 L330 126 Q344 130 344 146 L344 196 Q344 208 332 208 L82 208 Q70 208 70 196 Z" fill={WHITE} stroke={NAVY} strokeWidth="5" strokeLinejoin="round" />
          <path d="M158 122 Q178 100 208 98 L250 98 Q278 100 296 122 Z" fill={SOFT} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
          <line x1="228" y1="98" x2="228" y2="122" stroke={NAVY} strokeWidth="4" />
          <rect x="70" y="168" width="274" height="10" fill={accent} opacity="0.85" />
          <circle cx="126" cy="208" r="24" fill={NAVY} /><circle cx="126" cy="208" r="11" fill={WHITE} /><circle cx="126" cy="208" r="4" fill={accent} />
          <circle cx="292" cy="208" r="24" fill={NAVY} /><circle cx="292" cy="208" r="11" fill={WHITE} /><circle cx="292" cy="208" r="4" fill={accent} />
          <rect x="82" y="146" width="26" height="12" rx="6" fill="#ffd34d" stroke={NAVY} strokeWidth="3" />
          <rect x="306" y="146" width="26" height="12" rx="6" fill="#ff8a7a" stroke={NAVY} strokeWidth="3" />
          {/* organizer box in front */}
          <g>
            <rect x="168" y="196" width="86" height="52" rx="8" fill={accent} stroke={NAVY} strokeWidth="4" />
            <line x1="168" y1="214" x2="254" y2="214" stroke={WHITE} strokeWidth="4" opacity="0.7" />
            <line x1="197" y1="196" x2="197" y2="248" stroke={NAVY} strokeWidth="3" opacity="0.35" />
            <line x1="226" y1="196" x2="226" y2="248" stroke={NAVY} strokeWidth="3" opacity="0.35" />
            <rect x="196" y="222" width="30" height="10" rx="5" fill={WHITE} opacity="0.9" />
          </g>
        </g>
      );
    case "pet":
      return (
        <g>
          {/* dog */}
          <ellipse cx="196" cy="196" rx="86" ry="52" fill={WHITE} stroke={NAVY} strokeWidth="5" />
          <circle cx="276" cy="146" r="42" fill={WHITE} stroke={NAVY} strokeWidth="5" />
          <path d="M248 118 Q232 84 258 74 Q276 92 268 124 Z" fill={accent} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
          <circle cx="288" cy="140" r="6" fill={NAVY} />
          <ellipse cx="314" cy="158" rx="12" ry="9" fill={NAVY} />
          <path d="M296 172 Q306 180 316 172" fill="none" stroke={NAVY} strokeWidth="4" strokeLinecap="round" />
          <circle cx="262" cy="162" r="10" fill="#f6c9a0" opacity="0.8" />
          <path d="M118 176 Q84 160 88 128" fill="none" stroke={NAVY} strokeWidth="9" strokeLinecap="round" />
          <rect x="146" y="232" width="18" height="34" rx="8" fill={WHITE} stroke={NAVY} strokeWidth="4" />
          <rect x="224" y="232" width="18" height="34" rx="8" fill={WHITE} stroke={NAVY} strokeWidth="4" />
          <path d="M240 178 Q268 190 292 182" fill="none" stroke={accent} strokeWidth="10" strokeLinecap="round" />
          <circle cx="268" cy="196" r="8" fill="#ffd34d" stroke={NAVY} strokeWidth="3" />
          {/* bowl */}
          <path d="M78 238 L150 238 L138 266 Q136 272 128 272 L100 272 Q92 272 90 266 Z" fill={accent} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="114" cy="238" rx="36" ry="7" fill={WHITE} stroke={NAVY} strokeWidth="3" />
          {/* paw prints */}
          <g fill={accent} opacity="0.55">
            <ellipse cx="322" cy="238" rx="13" ry="10" /><circle cx="306" cy="224" r="5" /><circle cx="318" cy="218" r="5" /><circle cx="331" cy="220" r="5" /><circle cx="340" cy="228" r="5" />
          </g>
        </g>
      );
    case "home":
      return (
        <g>
          {/* shelving unit */}
          <rect x="104" y="62" width="192" height="204" rx="10" fill={WHITE} stroke={NAVY} strokeWidth="5" />
          <line x1="104" y1="130" x2="296" y2="130" stroke={NAVY} strokeWidth="4" />
          <line x1="104" y1="198" x2="296" y2="198" stroke={NAVY} strokeWidth="4" />
          <line x1="200" y1="62" x2="200" y2="266" stroke={NAVY} strokeWidth="4" />
          {/* storage boxes */}
          <rect x="120" y="88" width="64" height="36" rx="6" fill={accent} stroke={NAVY} strokeWidth="3.5" />
          <rect x="140" y="100" width="24" height="8" rx="4" fill={WHITE} />
          <rect x="216" y="88" width="64" height="36" rx="6" fill={SKY} stroke={NAVY} strokeWidth="3.5" />
          <rect x="236" y="100" width="24" height="8" rx="4" fill={WHITE} />
          <rect x="120" y="156" width="64" height="36" rx="6" fill="#ffd34d" stroke={NAVY} strokeWidth="3.5" />
          <rect x="140" y="168" width="24" height="8" rx="4" fill={WHITE} />
          {/* plant */}
          <path d="M248 192 L240 164 L272 164 L264 192 Z" fill="#e2725b" stroke={NAVY} strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M256 164 Q240 138 222 140 Q232 162 252 164 M256 164 Q258 132 276 124 Q282 150 262 164 M256 164 Q256 140 246 128" fill="none" stroke="#1c8a54" strokeWidth="5" strokeLinecap="round" />
          {/* folded linens */}
          <rect x="120" y="238" width="64" height="14" rx="6" fill={SOFT} stroke={NAVY} strokeWidth="3" />
          <rect x="124" y="222" width="56" height="14" rx="6" fill={WHITE} stroke={NAVY} strokeWidth="3" />
          {/* lamp */}
          <path d="M232 252 L248 216 L264 252 Z" fill="#ffd34d" stroke={NAVY} strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="248" y1="252" x2="248" y2="262" stroke={NAVY} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case "tech":
      return (
        <g>
          {/* headphones */}
          <path d="M118 208 L118 160 Q118 84 200 84 Q282 84 282 160 L282 208" fill="none" stroke={NAVY} strokeWidth="14" strokeLinecap="round" />
          <rect x="92" y="182" width="52" height="84" rx="24" fill={accent} stroke={NAVY} strokeWidth="5" />
          <rect x="256" y="182" width="52" height="84" rx="24" fill={accent} stroke={NAVY} strokeWidth="5" />
          <rect x="108" y="202" width="20" height="44" rx="10" fill={WHITE} opacity="0.85" />
          <rect x="272" y="202" width="20" height="44" rx="10" fill={WHITE} opacity="0.85" />
          {/* smart watch */}
          <rect x="300" y="196" width="52" height="64" rx="14" fill={NAVY} />
          <rect x="308" y="206" width="36" height="44" rx="8" fill={SKY} />
          <circle cx="326" cy="228" r="11" fill="none" stroke={WHITE} strokeWidth="3.5" />
          <path d="M326 220 L326 228 L332 232" fill="none" stroke={WHITE} strokeWidth="3" strokeLinecap="round" />
          <rect x="314" y="168" width="24" height="30" rx="6" fill={accent} stroke={NAVY} strokeWidth="3" />
          <rect x="314" y="258" width="24" height="22" rx="6" fill={accent} stroke={NAVY} strokeWidth="3" />
          {/* earbuds case */}
          <rect x="52" y="216" width="62" height="52" rx="16" fill={WHITE} stroke={NAVY} strokeWidth="4" />
          <line x1="52" y1="236" x2="114" y2="236" stroke={NAVY} strokeWidth="3" />
          <circle cx="83" cy="252" r="4" fill={accent} />
        </g>
      );
    case "fashion":
      return (
        <g>
          {/* hoodie */}
          <path d="M168 84 Q200 66 232 84 L268 104 L292 168 L258 180 L258 262 Q258 272 248 272 L152 272 Q142 272 142 262 L142 180 L108 168 L132 104 Z" fill={accent} stroke={NAVY} strokeWidth="5" strokeLinejoin="round" />
          <path d="M172 86 Q200 108 228 86 Q224 66 200 64 Q176 66 172 86 Z" fill={WHITE} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
          <line x1="188" y1="104" x2="184" y2="128" stroke={WHITE} strokeWidth="5" strokeLinecap="round" />
          <line x1="212" y1="104" x2="216" y2="128" stroke={WHITE} strokeWidth="5" strokeLinecap="round" />
          <path d="M168 272 L176 228 L224 228 L232 272" fill="none" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" opacity="0.55" />
          {/* sneaker */}
          <path d="M238 262 Q240 238 268 232 L306 222 Q330 216 344 234 L352 244 Q356 252 348 256 L252 270 Q238 272 238 262 Z" fill={WHITE} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
          <path d="M238 262 L352 248" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <path d="M282 230 L292 240 M296 226 L306 236" stroke={NAVY} strokeWidth="3.5" strokeLinecap="round" />
          {/* cap */}
          <path d="M62 140 Q66 104 104 102 Q142 104 146 140 Z" fill={BLUE} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
          <path d="M52 140 L158 140 Q166 140 164 148 Q162 156 150 156 L62 156 Q50 156 48 148 Q47 140 52 140 Z" fill={NAVY} />
          <circle cx="104" cy="100" r="7" fill={WHITE} stroke={NAVY} strokeWidth="3" />
        </g>
      );
    case "beauty":
      return (
        <g>
          <rect x="150" y="118" width="64" height="148" rx="14" fill={WHITE} stroke={NAVY} strokeWidth="5" />
          <rect x="166" y="92" width="32" height="28" rx="6" fill={accent} stroke={NAVY} strokeWidth="4" />
          <rect x="162" y="150" width="40" height="58" rx="8" fill={SOFT} />
          <circle cx="182" cy="172" r="11" fill={accent} opacity="0.8" />
          <rect x="166" y="192" width="32" height="6" rx="3" fill={NAVY} opacity="0.45" />
          <rect x="172" y="204" width="20" height="6" rx="3" fill={NAVY} opacity="0.3" />
          {/* pump bottle */}
          <rect x="236" y="152" width="52" height="114" rx="12" fill={accent} stroke={NAVY} strokeWidth="5" />
          <path d="M262 152 L262 126 L292 126" fill="none" stroke={NAVY} strokeWidth="9" strokeLinecap="round" />
          <rect x="248" y="182" width="28" height="44" rx="7" fill={WHITE} opacity="0.92" />
          <circle cx="262" cy="198" r="8" fill={accent} />
          {/* jar */}
          <rect x="84" y="206" width="72" height="60" rx="14" fill="#ffd9e8" stroke={NAVY} strokeWidth="5" />
          <rect x="78" y="190" width="84" height="20" rx="9" fill={WHITE} stroke={NAVY} strokeWidth="4" />
          <path d="M104 238 Q120 224 136 238 Q120 252 104 238 Z" fill={accent} opacity="0.75" />
          {/* sparkles */}
          <g fill="#ffd34d" stroke={NAVY} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M310 96 l5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5 Z" />
            <path d="M96 110 l4 11 11 4 -11 4 -4 11 -4 -11 -11 -4 11 -4 Z" />
          </g>
        </g>
      );
    case "sports":
      return (
        <g>
          {/* yoga mat roll */}
          <rect x="86" y="108" width="54" height="158" rx="24" fill={accent} stroke={NAVY} strokeWidth="5" />
          <ellipse cx="113" cy="112" rx="24" ry="10" fill={WHITE} stroke={NAVY} strokeWidth="4" />
          <ellipse cx="113" cy="112" rx="11" ry="5" fill={SOFT} stroke={NAVY} strokeWidth="3" />
          <line x1="86" y1="168" x2="140" y2="168" stroke={NAVY} strokeWidth="4" opacity="0.4" />
          <line x1="86" y1="214" x2="140" y2="214" stroke={NAVY} strokeWidth="4" opacity="0.4" />
          {/* dumbbell */}
          <g transform="rotate(-14 240 200)">
            <rect x="182" y="188" width="116" height="24" rx="12" fill={NAVY} />
            <rect x="168" y="158" width="30" height="84" rx="12" fill={accent} stroke={NAVY} strokeWidth="4" />
            <rect x="282" y="158" width="30" height="84" rx="12" fill={accent} stroke={NAVY} strokeWidth="4" />
            <rect x="198" y="170" width="20" height="60" rx="9" fill={SKY} stroke={NAVY} strokeWidth="3.5" />
            <rect x="262" y="170" width="20" height="60" rx="9" fill={SKY} stroke={NAVY} strokeWidth="3.5" />
          </g>
          {/* water bottle */}
          <rect x="316" y="168" width="40" height="98" rx="14" fill={WHITE} stroke={NAVY} strokeWidth="4" />
          <rect x="326" y="146" width="20" height="24" rx="6" fill={accent} stroke={NAVY} strokeWidth="3.5" />
          <path d="M316 206 Q336 194 356 206 L356 252 Q356 266 342 266 L330 266 Q316 266 316 252 Z" fill={SKY} opacity="0.75" />
        </g>
      );
    case "toys":
      return (
        <g>
          <rect x="108" y="196" width="76" height="76" rx="10" fill={accent} stroke={NAVY} strokeWidth="5" />
          <text x="146" y="248" textAnchor="middle" fontFamily="Manrope, Arial, sans-serif" fontSize="42" fontWeight="800" fill={WHITE}>N</text>
          <rect x="196" y="196" width="76" height="76" rx="10" fill={BLUE} stroke={NAVY} strokeWidth="5" />
          <text x="234" y="248" textAnchor="middle" fontFamily="Manrope, Arial, sans-serif" fontSize="42" fontWeight="800" fill={WHITE}>S</text>
          <rect x="152" y="118" width="76" height="76" rx="10" fill="#e2725b" stroke={NAVY} strokeWidth="5" />
          <path d="M190 136 l7 16 17 2 -12 12 3 17 -15 -8 -15 8 3 -17 -12 -12 17 -2 Z" fill={WHITE} />
          {/* ball */}
          <circle cx="312" cy="234" r="40" fill={WHITE} stroke={NAVY} strokeWidth="5" />
          <path d="M276 216 Q312 238 348 216 M282 258 Q312 240 342 258" fill="none" stroke={accent} strokeWidth="6" />
          <circle cx="312" cy="234" r="9" fill={accent} stroke={NAVY} strokeWidth="3" />
          {/* puzzle piece */}
          <path d="M70 120 h26 a13 13 0 1 1 26 0 h22 v26 a13 13 0 1 0 0 26 v22 h-74 Z" fill="#7fc8a9" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" transform="translate(-8 6) scale(0.92)" />
        </g>
      );
    default:
      return (
        <g>
          {/* shopping bag */}
          <path d="M128 128 L272 128 L288 262 Q289 276 275 276 L125 276 Q111 276 112 262 Z" fill={BLUE} stroke={NAVY} strokeWidth="5" strokeLinejoin="round" />
          <path d="M164 128 Q164 84 200 84 Q236 84 236 128" fill="none" stroke={NAVY} strokeWidth="10" strokeLinecap="round" />
          <circle cx="164" cy="146" r="8" fill={WHITE} /><circle cx="236" cy="146" r="8" fill={WHITE} />
          <path d="M158 196 Q200 226 242 196" fill="none" stroke={WHITE} strokeWidth="9" strokeLinecap="round" />
          <circle cx="172" cy="182" r="7" fill={WHITE} /><circle cx="228" cy="182" r="7" fill={WHITE} />
        </g>
      );
  }
}

export function ProductArt({
  category,
  className = "",
  label,
}: {
  /** Category display name or slug; unknown → shopping bag scene. */
  category: string;
  className?: string;
  label?: string;
}) {
  const scene = SCENE_BY_KEY[category] ?? "bag";
  const [top, bottom, accent] = BACKDROP[scene];
  const gid = `pa-${scene}`;
  return (
    <svg
      viewBox="0 0 400 300"
      className={className}
      role="img"
      aria-label={label ?? `${category} product illustration — supplier photo coming soon`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="100%" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${gid})`} />
      <circle cx="332" cy="52" r="70" fill="#ffffff" opacity="0.35" />
      <circle cx="52" cy="262" r="56" fill="#ffffff" opacity="0.3" />
      <ellipse cx="200" cy="272" rx="138" ry="16" fill={NAVY} opacity="0.14" />
      <Scene scene={scene} accent={accent} />
    </svg>
  );
}
