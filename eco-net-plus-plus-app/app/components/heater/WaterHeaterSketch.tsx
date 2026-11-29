export default function WaterHeaterSketch({
  upperElementOn,
  lowerElementOn,
  compressorOn,
}: {
  upperElementOn?: boolean;
  lowerElementOn?: boolean;
  compressorOn?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 260 620"
      className="h-full w-full"
      role="img"
      aria-label="Monochrome sketch of a Rheem hybrid heat pump water heater"
    >
      <defs>
        <linearGradient id="heaterBody" x1="0" x2="1">
          <stop offset="0" stopColor="var(--heater-surface)" />
          <stop offset="0.5" stopColor="var(--heater-surface-light)" />
          <stop offset="1" stopColor="var(--heater-surface)" />
        </linearGradient>
        <filter id="heaterShadow" x="-30%" y="-10%" width="160%" height="130%">
          <feDropShadow dx="0" dy="12" stdDeviation="10" floodColor="var(--heater-shadow)" floodOpacity=".28" />
        </filter>
      </defs>

      <g filter="url(#heaterShadow)">
        <rect x="54" y="58" width="152" height="500" rx="17" fill="url(#heaterBody)" stroke="var(--heater-outline)" strokeWidth="3" />
        <rect x="54" y="58" width="152" height="94" rx="17" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <path d="M54 152H206" stroke="var(--heater-outline)" strokeWidth="3" />
        <path d="M54 558H206" stroke="var(--heater-outline)" strokeWidth="3" />
        <path d="M54 558C92 572 168 572 206 558V574C168 586 92 586 54 574Z" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />

        <path d="M104 58V44C104 35 114 29 130 29C146 29 156 35 156 44V58" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <rect x="116" y="21" width="28" height="18" rx="5" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />

        <circle cx="130" cy="105" r="48" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <circle cx="130" cy="105" r="38" fill="none" stroke="var(--heater-outline-muted)" strokeWidth="2" />

        <g
          className={compressorOn === true ? "heater-fan-running" : ""}
          style={{
            color:
              compressorOn === undefined
                ? "#64748B"
                : compressorOn
                  ? "var(--mode-heat-pump)"
                  : "var(--heater-inactive)",
            filter:
              compressorOn === true
                ? "drop-shadow(0 0 7px var(--glow-heat-pump))"
                : "none",
            transformOrigin: "130px 105px",
          }}
          aria-label={
            compressorOn === undefined
              ? "Compressor status unavailable"
              : `Compressor ${compressorOn ? "running" : "off"}`
          }
        >
          <circle cx="130" cy="105" r="7" fill="currentColor" />
          {[0, 120, 240].map((angle) => (
            <path key={angle} d="M130 98C123 79 136 70 149 67C157 81 151 94 136 100Z" fill="currentColor" transform={`rotate(${angle} 130 105)`} />
          ))}
        </g>

        <ellipse cx="130" cy="188" rx="22" ry="8" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <ellipse cx="130" cy="188" rx="12" ry="5" fill="none" stroke="var(--heater-outline)" strokeWidth="2" />
        <text x="130" y="193" textAnchor="middle" fill="var(--heater-text)" fontSize="15" fontWeight="700">Rheem</text>

        <rect x="116" y="212" width="28" height="58" rx="3" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <rect x="122" y="224" width="16" height="34" rx="2" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="2" />

        <HeatingElement x={130} y={320} active={upperElementOn} />
        <HeatingElement x={130} y={470} active={lowerElementOn} />

        <rect x="116" y="490" width="28" height="50" rx="3" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <rect x="54" y="568" width="34" height="16" rx="4" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
        <rect x="172" y="568" width="34" height="16" rx="4" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
      </g>

      <style>{`
        .heater-fan-running { animation: heater-fan-spin 2.4s linear infinite; }
        @keyframes heater-fan-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .heater-fan-running { animation: none; } }
      `}</style>
    </svg>
  );
}

function HeatingElement({ x, y, active }: { x: number; y: number; active?: boolean }) {
  const color =
    active === undefined
      ? "#64748B"
      : active
        ? "var(--heater-warning)"
        : "var(--heater-inactive)";
  return (
    <g
      style={{
        filter:
          active === true
            ? "drop-shadow(0 0 7px var(--glow-heater-warning))"
            : "none",
        opacity: active === undefined ? 0.55 : active ? 1 : 0.55,
      }}
      aria-label={
        active === undefined
          ? "Heating element status unavailable"
          : `Heating element ${active ? "on" : "off"}`
      }
    >
      <rect x={x - 26} y={y - 42} width="52" height="84" rx="5" fill="var(--heater-surface)" stroke="var(--heater-outline)" strokeWidth="3" />
      <path
        d={`M${x - 13} ${y - 20} C${x - 13} ${y - 27} ${x - 19} ${y - 27} ${x - 19} ${y - 20} L${x - 19} ${y + 18} C${x - 19} ${y + 25} ${x - 13} ${y + 25} ${x - 13} ${y + 18} L${x - 13} ${y - 20} C${x - 13} ${y - 27} ${x - 7} ${y - 27} ${x - 7} ${y - 20} L${x - 7} ${y + 18} C${x - 7} ${y + 25} ${x - 1} ${y + 25} ${x - 1} ${y + 18} L${x - 1} ${y - 20} C${x - 1} ${y - 27} ${x + 5} ${y - 27} ${x + 5} ${y - 20} L${x + 5} ${y + 18} C${x + 5} ${y + 25} ${x + 11} ${y + 25} ${x + 11} ${y + 18} L${x + 11} ${y - 20} C${x + 11} ${y - 27} ${x + 17} ${y - 27} ${x + 17} ${y - 20} L${x + 17} ${y + 18}`}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={x + 17} cy={y + 20} r="3" fill={color} />
    </g>
  );
}
