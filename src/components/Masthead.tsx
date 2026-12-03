// The event poster: a full-width Tektur cyber wordmark paired with a holographic fox arena stage.
export function Masthead() {
  return (
    <section aria-label="REIGNITE" className="pt-7 sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs sm:text-sm tracking-[0.06em] text-[#efe9de]">
        <span className="inline-flex items-center gap-2.5">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F4A928] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F4A928]" />
          </span>
          <span>IEEE Computer Society GITAM presents</span>
        </span>
        <span className="clip-chamfer hidden sm:inline-flex items-center gap-2 px-3 py-1 bg-[#1A140C] border border-[#F4A928]/35 text-[#FFD480] uppercase tracking-[0.18em] text-[10px] font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#5ECE7B] animate-pulse" />
          Live Multiplayer Arena // 2026
        </span>
      </div>

      <div className="masthead-stage relative mt-14 sm:mt-[max(2.5rem,4.5vw)] pb-1">
        {/* Volumetric stage amber glow + dual gyroscopic orbital arcs behind the fox */}
        <div
          aria-hidden
          className="pointer-events-none absolute right-[-2%] sm:right-[2%] bottom-[-10%] w-44 h-44 sm:w-80 sm:h-80 rounded-full bg-[#F4A928]/22 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none hidden sm:block absolute right-[1%] top-1/2 -translate-y-1/2 w-56 h-56 lg:w-76 lg:h-76 rounded-full border border-dashed border-[#F4A928]/30 animate-spin-slow"
        />
        <div
          aria-hidden
          className="pointer-events-none hidden sm:block absolute right-[3%] top-1/2 -translate-y-1/2 w-48 h-48 lg:w-64 lg:h-64 rounded-full border-2 border-transparent border-t-[#F4A928]/65 border-r-[#FF981F]/35 animate-spin-reverse"
        />

        <h1 className="wordmark select-none relative z-[1]" aria-label="REIGNITE">
          {"REIGNITE".split("").map((ch, i) => (
            <span
              key={i}
              aria-hidden
              className="wordmark-letter"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              {ch}
            </span>
          ))}
          <span
            aria-hidden
            className="text-[#F4A928] drop-shadow-[0_0_28px_rgba(244,169,40,0.9)]"
            style={{ animationDelay: "320ms" }}
          >
            .
          </span>
        </h1>

        <img
          src="/brand/mascot-cutout.png"
          alt="The REIGNITE fox in an IEEE CS GITAM varsity jacket"
          className="fox-step z-10 absolute right-[-4%] sm:right-[0%] bottom-[-6px] h-[240%] sm:h-[120%] w-auto object-contain select-none pointer-events-none drop-shadow-[0_24px_34px_rgba(0,0,0,0.88)]"
          draggable={false}
        />
      </div>

      {/* Crisp laser divider + tactical telemetry rule anchoring the masthead stage */}
      <div
        aria-hidden
        className="mt-2 h-px w-full bg-gradient-to-r from-[#F4A928]/65 via-[#F4A928]/20 to-transparent"
      />
    </section>
  );
}
