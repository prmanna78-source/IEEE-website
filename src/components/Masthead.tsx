// The event poster: a wall-wide REIGNITE with the fox stepping in front of it.
export function Masthead() {
  return (
    <section aria-label="REIGNITE" className="pt-8 sm:pt-12">
      <div className="flex items-baseline justify-between gap-4 font-mono text-sm sm:text-base text-white">
        <span>IEEE Computer Society GITAM presents</span>
        <span className="hidden sm:inline">A live auditorium quiz</span>
      </div>

      <div className="masthead-stage relative mt-16 sm:mt-[max(2.5rem,4.5vw)]">
        <h1 className="wordmark select-none" aria-label="REIGNITE">
          {"REIGNITE".split("").map((ch, i) => (
            <span key={i} aria-hidden style={{ animationDelay: `${i * 40}ms` }}>
              {ch}
            </span>
          ))}
          <span aria-hidden className="text-[#F4A928]" style={{ animationDelay: "320ms" }}>
            .
          </span>
        </h1>

        <img
          src="/brand/mascot-cutout.png"
          alt="The REIGNITE fox in an IEEE CS GITAM varsity jacket"
          className="fox-step absolute right-[-4%] sm:right-[0%] bottom-[-6px] h-[250%] sm:h-[116%] w-auto object-contain select-none pointer-events-none drop-shadow-[0_20px_24px_rgba(0,0,0,0.6)]"
          draggable={false}
        />
      </div>

    </section>
  );
}
