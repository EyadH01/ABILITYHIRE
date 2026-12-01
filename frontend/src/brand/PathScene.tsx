const GUIDE_BARS = [456, 474, 492, 510];
const STOP_DOTS = Array.from({ length: 5 }, (_, column) =>
  Array.from({ length: 4 }, (_, row) => ({ cx: 412 + column * 22, cy: 452 + row * 20 })),
).flat();

function CaneUser() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M112 250V338" stroke="var(--clothes-terracotta)" strokeWidth="58" />
      <path d="M98 372 86 440M124 372 144 440" stroke="var(--trousers-denim)" strokeWidth="24" />
      <path d="M128 262 168 320" stroke="var(--skin-deep)" strokeWidth="20" />
      <path d="M170 318 232 466" stroke="var(--cane-edge)" strokeWidth="11" />
      <path d="M170 318 232 466" stroke="var(--cane)" strokeWidth="6" />
      <path d="M218 432 232 466" stroke="var(--cane-tip)" strokeWidth="9" />
      <circle cx="114" cy="186" r="32" fill="var(--skin-deep)" />
      <path d="M86 176a30 30 0 0 1 56-8" stroke="var(--hair-dark)" strokeWidth="16" />
      <path d="M124 184h22" stroke="var(--hair-dark)" strokeWidth="11" />
    </g>
  );
}

function WheelchairUser() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M300 292V352" stroke="var(--clothes-sky)" strokeWidth="56" />
      <path d="M302 376H362L374 432" stroke="var(--trousers-cocoa)" strokeWidth="24" />
      <path d="M262 300V374H330" stroke="var(--wheelchair)" strokeWidth="10" />
      <circle cx="296" cy="398" r="46" stroke="var(--wheelchair)" strokeWidth="10" />
      <circle cx="296" cy="398" r="7" fill="var(--wheelchair)" />
      <circle cx="372" cy="432" r="13" stroke="var(--wheelchair)" strokeWidth="8" />
      <path d="M312 300 344 344 322 366" stroke="var(--skin-medium)" strokeWidth="18" />
      <circle cx="302" cy="228" r="31" fill="var(--skin-medium)" />
      <path d="M274 236c-8-46 58-58 60-12" stroke="var(--scarf)" strokeWidth="20" />
      <path d="M276 236c2 26 14 36 30 38" stroke="var(--scarf)" strokeWidth="18" />
    </g>
  );
}

function Signer() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M470 246V332" stroke="var(--clothes-sage)" strokeWidth="60" />
      <path d="M458 372V440M484 372V440" stroke="var(--trousers-denim)" strokeWidth="24" />
      <path d="M450 258 422 300 448 270" stroke="var(--skin-light)" strokeWidth="18" />
      <path d="M490 258 528 284 516 230" stroke="var(--skin-light)" strokeWidth="18" />
      <path d="M508 224 500 198M517 220V190M526 224 536 200" stroke="var(--skin-light)" strokeWidth="8" />
      <path d="M452 264 464 244" stroke="var(--skin-light)" strokeWidth="9" />
      <circle cx="470" cy="182" r="31" fill="var(--skin-light)" />
      <path d="M444 170c8-30 46-30 52 0" stroke="var(--hair-brown)" strokeWidth="16" />
    </g>
  );
}

function LanyardWearer() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M622 252V336" stroke="var(--clothes-plum)" strokeWidth="58" />
      <path d="M610 372V440M636 372V440" stroke="var(--trousers-cocoa)" strokeWidth="24" />
      <path d="M600 262 590 336M644 262 658 330" stroke="var(--skin-medium)" strokeWidth="18" />
      <path d="M606 230 622 296 638 230" stroke="var(--lanyard)" strokeWidth="7" />
      <rect x="607" y="294" width="30" height="36" rx="5" fill="var(--cane)" />
      <circle cx="622" cy="312" r="10" fill="var(--sunflower)" />
      <circle cx="622" cy="312" r="4" fill="var(--on-guide)" />
      <circle cx="622" cy="184" r="31" fill="var(--skin-medium)" />
      <path d="M596 178c0-40 54-40 54 0" stroke="var(--hair-dark)" strokeWidth="17" />
    </g>
  );
}

export function PathScene({ title, className }: { title: string; className?: string }) {
  return (
    <svg viewBox="0 128 720 410" role="img" aria-label={title} className={`overflow-visible ${className}`}>
      <g stroke="var(--guide)" strokeWidth="6.5" strokeLinecap="round">
        {GUIDE_BARS.map((y) => (
          <path key={y} d={`M-2400 ${y}H386M526 ${y}H3000`} />
        ))}
      </g>
      <g fill="var(--guide)">
        {STOP_DOTS.map(({ cx, cy }) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5.5" />
        ))}
      </g>
      <CaneUser />
      <WheelchairUser />
      <Signer />
      <LanyardWearer />
    </svg>
  );
}
