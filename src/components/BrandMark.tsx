import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3 group select-none">
      <div
        className={`relative rounded-full bg-[#15110B] border border-[#F4A928]/45 group-hover:border-[#F4A928] transition-all duration-300 shrink-0 shadow-[0_0_26px_-6px_rgba(244,169,40,0.75)] ${
          compact ? "p-1" : "p-1.5"
        }`}
      >
        {/* Original IEEE CS GITAM emblem preserved cleanly with clear space */}
        <img
          src="/brand/ieee-cs-logo.png"
          alt="IEEE Computer Society GITAM"
          className={compact ? "h-7 w-auto" : "h-8 sm:h-9 w-auto"}
        />
      </div>

      <div
        className="h-7 w-px bg-gradient-to-b from-transparent via-[#4A3B28] to-transparent"
        aria-hidden
      />

      <div className="leading-tight">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold tracking-tight text-white text-sm sm:text-lg group-hover:text-[#FFE7B8] transition-colors">
            REIGNITE<span className="text-[#F4A928]">.</span>
          </span>
          <span className="hidden xl:inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase px-2 py-0.5 rounded-full bg-[#F4A928]/14 text-[#F3D49B] border border-[#F4A928]/35">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F4A928] opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#F4A928]" />
            </span>
            LIVE
          </span>
        </div>
        <p className="text-[9px] sm:text-[10px] tracking-[0.17em] uppercase text-[#A5A5A5] font-semibold mt-0.5">
          IEEE Computer Society · GITAM
        </p>
      </div>
    </Link>
  );
}
