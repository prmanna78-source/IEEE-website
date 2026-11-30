export function StageBackdrop({ compact = false }: { compact?: boolean }) {
  return (
    <>
      {/* Cosmic architectural dot matrix */}
      <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-55" />

      {/* Molten amber spotlight atmosphere */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background: compact
            ? "radial-gradient(65% 42% at 50% 0%, rgba(244, 162, 35, 0.16), transparent 72%), radial-gradient(50% 35% at 85% 95%, rgba(224, 118, 18, 0.1), transparent 70%)"
            : "radial-gradient(48% 44% at 72% 24%, rgba(255, 152, 31, 0.22), transparent 70%), radial-gradient(42% 38% at 15% 88%, rgba(224, 118, 18, 0.14), transparent 72%), radial-gradient(55% 40% at 50% 0%, rgba(244, 169, 40, 0.1), transparent 70%)",
        }}
      />

      {/* Luminous molten light-wave ribbons across bottom horizon */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-56 sm:h-72 overflow-hidden opacity-75">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="w-full h-full"
          aria-hidden
        >
          <defs>
            <linearGradient id="reigniteWaveA" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E05324" stopOpacity="0.1" />
              <stop offset="30%" stopColor="#F4A928" stopOpacity="0.65" />
              <stop offset="68%" stopColor="#FF7A2F" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#F4A928" stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id="reigniteWaveB" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F4A928" stopOpacity="0.12" />
              <stop offset="50%" stopColor="#F3D49B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#E5534B" stopOpacity="0.15" />
            </linearGradient>
            <radialGradient id="reigniteFloorGlow" cx="50%" cy="100%" r="70%">
              <stop offset="0%" stopColor="#F49D1E" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#070606" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1440" height="320" fill="url(#reigniteFloorGlow)" />

          <path
            d="M-60,210 C220,110 420,295 740,205 C1040,120 1230,270 1500,170"
            fill="none"
            stroke="url(#reigniteWaveA)"
            strokeWidth="2.5"
          />
          <path
            d="M-60,235 C250,145 480,310 790,225 C1090,140 1260,290 1500,195"
            fill="none"
            stroke="url(#reigniteWaveB)"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
          <path
            d="M-60,260 C290,185 520,315 840,250 C1120,195 1290,295 1500,225"
            fill="none"
            stroke="url(#reigniteWaveA)"
            strokeWidth="1.2"
            strokeOpacity="0.6"
          />
        </svg>
      </div>
    </>
  );
}

