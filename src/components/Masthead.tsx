// The event poster: monumental Tektur wordmark anchored by the fox stepping onto the lit stage.
export function Masthead() {
  return (
    <section aria-label="REIGNITE" className="pt-7 sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#b4ada1]">
        <span className="inline-flex flex-wrap items-center gap-2 font-mono">
          <span className="w-2 h-2 rounded-full bg-[#F4A928] shrink-0" />
          <span className="text-[#f3eee4]">IEEE Computer Society</span>
          <span className="text-[#837d73]">×</span>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#072622]/90 border border-[#1c7c70]/45">
            <img
              src="/brand/gitam-cse-crest.png"
              alt="GITAM School of Computer Science and Engineering"
              className="w-4 h-4 object-contain shrink-0"
            />
            <span className="text-[#f0e6cb] text-[11px] sm:text-xs font-medium tracking-wide">
              GITAM · School of CSE
            </span>
          </span>
          <span className="hidden sm:inline text-[#837d73]">present</span>
        </span>
        <span className="hidden sm:inline font-mono text-xs text-[#837d73]">
          Live auditorium quiz
        </span>
      </div>

      <div className="masthead-stage relative mt-14 sm:mt-[max(2.5rem,4.2vw)] pb-1">
        {/* Clean asymmetric auditorium follow-spot behind the fox */}
        <div
          aria-hidden
          className="pointer-events-none absolute right-[-2%] sm:right-[2%] bottom-[-8%] w-44 h-44 sm:w-80 sm:h-80 rounded-full bg-[#F4A928]/18 blur-3xl"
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
            className="text-[#F4A928]"
            style={{ animationDelay: "320ms" }}
          >
            .
          </span>
        </h1>

        <img
          src="/brand/mascot-cutout.png"
          alt="The REIGNITE fox in an IEEE CS GITAM varsity jacket"
          className="fox-step z-10 absolute right-[-4%] sm:right-[0%] bottom-[-6px] h-[240%] sm:h-[120%] w-auto object-contain select-none pointer-events-none drop-shadow-[0_24px_30px_rgba(0,0,0,0.85)]"
          draggable={false}
        />
      </div>
    </section>
  );
}
