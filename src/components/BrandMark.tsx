import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3.5 group select-none">
      <div
        className={`relative rounded-full bg-[#12110E] border border-[#322C21] group-hover:border-[#F4A928]/70 transition-all duration-300 shrink-0 shadow-[0_0_24px_-8px_rgba(244,169,40,0.45)] ${
          compact ? "p-1.5" : "p-2"
        }`}
      >
        {/* Original IEEE CS GITAM emblem preserved cleanly with clear space */}
        <img
          src="/brand/ieee-cs-logo.png"
          alt="IEEE Computer Society GITAM"
          className={compact ? "h-7 w-auto" : "h-9 w-auto"}
        />
      </div>

      <div className="h-7 w-px bg-gradient-to-b from-transparent via-[#3A3327] to-transparent" aria-hidden />

      <div className="leading-tight">
        <div className="flex items-center gap-2.5">
          <span className="font-display font-bold tracking-tight text-white text-base sm:text-lg group-hover:text-[#F5F1E8] transition-colors">
            REIGNITE<span className="text-[#F4A928]">.</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase px-2.5 py-0.5 rounded-full bg-[#F4A928]/12 text-[#F3D49B] border border-[#F4A928]/35 shadow-[0_0_16px_-6px_rgba(244,169,40,0.6)]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F4A928] opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#F4A928]" />
            </span>
            LIVE ARENA
          </span>
        </div>
        <p className="text-[10px] sm:text-[11px] tracking-[0.17em] uppercase text-[#A5A5A5] font-medium mt-0.5">
          IEEE Computer Society · GITAM
        </p>
      </div>
    </Link>
  );
}
