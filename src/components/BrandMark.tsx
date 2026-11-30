import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3.5 group">
      <div className="p-1.5 rounded-full bg-[#141414] border border-[#2B2720] group-hover:border-[#F4A928]/60 transition-colors shrink-0">
        {/* Original IEEE CS GITAM emblem preserved cleanly with clear space */}
        <img
          src="/brand/ieee-cs-logo.png"
          alt="IEEE Computer Society GITAM"
          className={compact ? "h-7 w-auto" : "h-9 w-auto"}
        />
      </div>
      <div className="h-7 w-px bg-[#2B2720]" aria-hidden />
      <div className="leading-tight">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold tracking-tight text-white text-base sm:text-lg">
            REIGNITE<span className="text-[#F4A928]">.</span>
          </span>
          <span className="hidden sm:inline-block text-[10px] font-semibold tracking-[0.18em] uppercase px-2 py-0.5 rounded-full bg-[#F4A928]/15 text-[#F4A928] border border-[#F4A928]/30">
            LIVE QUIZ
          </span>
        </div>
        <p className="text-[11px] tracking-[0.16em] uppercase text-[#A5A5A5] font-medium">
          IEEE Computer Society · GITAM
        </p>
      </div>
    </Link>
  );
}

