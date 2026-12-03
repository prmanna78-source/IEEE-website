// The hall behind every screen: cyber circuit matrix, warm volumetric amber
// stage spotlight, subtle corner viewfinder ticks, film grain, and molten horizon trace.
export function StageBackdrop({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden className={`hall-backdrop ${compact ? "hall-backdrop--compact" : ""}`}>
      <span className="hall-light" />
      <span className="bg-stage-grid opacity-80" />
      <span className="hall-grain" />
      <span className="hall-vignette" />

      {/* Razor-thin top amber telemetry trace */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F4A928]/45 to-transparent" />

      {/* Subtle corner HUD reticle ticks on desktop */}
      {!compact ? (
        <div className="absolute inset-5 hidden lg:block opacity-35">
          <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[#F4A928]/60" />
          <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[#F4A928]/60" />
          <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#F4A928]/60" />
          <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#F4A928]/60" />
        </div>
      ) : null}

      {/* Luminous horizon light-wave curves along auditorium floor */}
      {!compact ? (
        <div className="absolute inset-x-0 bottom-0 h-44 sm:h-56 overflow-hidden opacity-45">
          <svg
            viewBox="0 0 1440 280"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="stageRibbonA" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#E05324" stopOpacity="0.06" />
                <stop offset="32%" stopColor="#F4A928" stopOpacity="0.6" />
                <stop offset="68%" stopColor="#FF981F" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#F4A928" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id="stageRibbonB" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F4A928" stopOpacity="0.06" />
                <stop offset="50%" stopColor="#F3D49B" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#E5534B" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <path
              d="M-60,185 C230,95 450,255 760,175 C1060,95 1240,235 1500,150"
              fill="none"
              stroke="url(#stageRibbonA)"
              strokeWidth="2"
            />
            <path
              d="M-60,210 C260,130 500,265 810,195 C1100,120 1270,250 1500,175"
              fill="none"
              stroke="url(#stageRibbonB)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
          </svg>
        </div>
      ) : null}
    </div>
  );
}
