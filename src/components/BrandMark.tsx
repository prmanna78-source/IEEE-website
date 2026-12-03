import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3 group select-none rounded-lg">
      <div
        className={`relative rounded-full bg-[#161411] border border-white/15 group-hover:border-[#F4A928]/70 transition-colors duration-200 shrink-0 ${compact ? "p-1" : "p-1.5"
          }`}
      >
        <img
          src="/brand/ieee-cs-logo.png"
          alt="IEEE Computer Society GITAM"
          className={compact ? "h-7 w-auto" : "h-8 w-auto"}
        />
      </div>
      <span className="h-6 w-px bg-white/10" aria-hidden />
      <span className="leading-tight">
        <span className="block font-burst font-bold tracking-tight text-[#f3eee4] group-hover:text-white transition-colors text-sm sm:text-base">
          REIGNITE<span className="text-[#F4A928]">.</span>
        </span>
        <span className="hidden sm:block whitespace-nowrap text-[11px] text-[#837d73] mt-0.5">
          IEEE Computer Society · GITAM
        </span>
      </span>
    </Link>
  );
}
