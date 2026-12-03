import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  const iconSize = compact ? "h-6 w-6 sm:h-7 sm:w-7" : "h-7 w-7 sm:h-8 sm:w-8";

  return (
    <Link
      href="/"
      className={`inline-flex items-center group select-none rounded-lg ${
        compact ? "gap-2 sm:gap-2.5" : "gap-2.5 sm:gap-3"
      }`}
    >
      <div
        className={`relative inline-flex items-center rounded-full bg-[#161411] border border-white/15 group-hover:border-[#F4A928]/70 transition-colors duration-200 shrink-0 ${
          compact ? "gap-1 px-1 py-1 sm:gap-1.5 sm:px-1.5" : "gap-1.5 px-1.5 py-1"
        }`}
      >
        <img
          src="/brand/ieee-cs-logo.png"
          alt="IEEE Computer Society"
          className={`${iconSize} object-contain shrink-0`}
        />
        <span className="h-4 w-px bg-white/15 shrink-0" aria-hidden />
        <span
          className={`${iconSize} rounded-full bg-[#063832] border border-[#1c7c70]/50 p-0.5 inline-flex items-center justify-center shrink-0 overflow-hidden`}
        >
          <img
            src="/brand/gitam-cse-crest.png"
            alt="GITAM School of Computer Science and Engineering"
            className="w-full h-full object-contain"
          />
        </span>
      </div>
      <span className="h-6 w-px bg-white/10 shrink-0" aria-hidden />
      <span className="leading-tight">
        <span className="block font-burst font-bold tracking-tight text-[#f3eee4] group-hover:text-white transition-colors text-sm sm:text-base">
          REIGNITE<span className="text-[#F4A928]">.</span>
        </span>
        <span className="hidden sm:block whitespace-nowrap text-[11px] text-[#837d73] mt-0.5">
          IEEE CS · GITAM School of CSE
        </span>
      </span>
    </Link>
  );
}
