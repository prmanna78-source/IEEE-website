// The event poster: a full-width Tektur cyber wordmark with the fox stepping onto an illuminated orbital stage.
export function Masthead() {
  return (
    <section aria-label="REIGNITE" className="pt-8 sm:pt-12">
      <div className="flex items-center justify-between gap-4 font-mono-tech text-xs sm:text-sm tracking-[0.06em] text-[#efe9de]">
        <span className="inline-flex items-center gap-2.5">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F4A928] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F4A928]" />
          </span>
          <span>IEEE Computer Society GITAM presents</span>
        </span>
        <span className="hidden sm:inline text-[#F3D49B]/85 uppercase tracking-[0.18em] text-[11px]">
          Live Auditorium Engine // REIGNITE
        </span>
      </div>

      <div className="masthead-stage relative mt-14 sm:mt-[max(2.5rem,4.5vw)] pb-1">
        {/* Volumetric stage amber glow + futuristic subtle orbital arc behind the fox */}
        <div
          aria-hidden
          className="pointer-events-none absolute right-[-2%] sm:right-[2%] bottom-[-10%] w-40 h-40 sm:w-72 sm:h-72 rounded-full bg-[#F4A928]/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none hidden sm:block absolute right-[2%] top-1/2 -translate-y-1/2 w-56 h-56 lg:w-72 lg:h-72 rounded-full border border-dashed border-[#F4A928]/25 animate-spin-slow"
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
            className="text-[#F4A928] drop-shadow-[0_0_28px_rgba(244,169,40,0.85)]"
            style={{ animationDelay: "320ms" }}
          >
            .
          </span>
        </h1>

        <img
          src="/brand/mascot-cutout.png"
          alt="The REIGNITE fox in an IEEE CS GITAM varsity jacket"
          className="fox-step z-10 absolute right-[-4%] sm:right-[0%] bottom-[-6px] h-[240%] sm:h-[120%] w-auto object-contain select-none pointer-events-none drop-shadow-[0_22px_30px_rgba(0,0,0,0.82)]"
          draggable={false}
        />
      </div>

      {/* Crisp laser divider anchoring the masthead stage */}
      <div
        aria-hidden
        className="mt-2 h-px w-full bg-gradient-to-r from-[#F4A928]/55 via-[#F4A928]/18 to-transparent"
      />
    </section>
  );
}
