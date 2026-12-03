import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3 group select-none rounded-lg">
      <div
        className={`relative rounded-full bg-[#15120E] border border-[#F4A928]/45 group-hover:border-[#F4A928] transition-all duration-300 shrink-0 shadow-[0_0_24px_-6px_rgba(244,169,40,0.72)] ${
          compact ? "p-1" : "p-1.5"
        }`}
      >
        <img
          src="/brand/ieee-cs-logo.png"
          alt="IEEE Computer Society GITAM"
          className={compact ? "h-7 w-auto" : "h-8 sm:h-8 w-auto"}
        />
      </div>
      <span className="h-6 w-px bg-gradient-to-b from-transparent via-[#F4A928]/45 to-transparent" aria-hidden />
      <span className="leading-tight">
        <span className="flex items-center gap-2">
          <span className="font-tech font-bold tracking-[0.06em] text-[#efe9de] group-hover:text-[#FFE7B8] transition-colors text-sm sm:text-base">
            REIGNITE<span className="text-[#F4A928]">.</span>
          </span>
          <span className="hidden xl:inline-flex items-center gap-1.5 font-mono-tech text-[9px] font-bold tracking-[0.18em] uppercase px-2 py-0.5 rounded-full bg-[#F4A928]/14 text-[#FFD68A] border border-[#F4A928]/40">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5ECE7B] opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#5ECE7B]" />
            </span>
            LIVE
          </span>
        </span>
        <span className="hidden sm:block whitespace-nowrap font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8a847a] mt-0.5">
          IEEE CS <span className="text-[#F4A928]/70">//</span> GITAM
        </span>
      </span>
    </Link>
  );
}
