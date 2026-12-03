import Link from "next/link";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3 select-none rounded-lg">
      <img
        src="/brand/ieee-cs-logo.png"
        alt="IEEE Computer Society GITAM"
        className={compact ? "h-8 w-auto" : "h-9 w-auto"}
      />
      <span className="h-6 w-px bg-[#efe9de]/10" aria-hidden />
      <span className="leading-tight">
        <span className="block font-display font-medium text-[#efe9de] text-base sm:text-lg">
          REIGNITE<span className="text-[#F4A928]">.</span>
        </span>
        <span className="hidden sm:block whitespace-nowrap text-xs text-[#8a847a] mt-0.5">
          IEEE Computer Society GITAM
        </span>
      </span>
    </Link>
  );
}
