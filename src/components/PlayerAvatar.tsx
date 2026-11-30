import { getAvatarPreset } from "@/lib/avatars";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "w-5 h-5 rounded-md",
  sm: "w-7 h-7 rounded-lg",
  md: "w-9 h-9 rounded-xl",
  lg: "w-12 h-12 rounded-2xl",
  xl: "w-16 h-16 rounded-2xl",
};

function AvatarGlyph({ id, accent }: { id: string; accent: string }) {
  switch (id) {
    case "bot":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M16 4v4M13 4h6" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <rect x="6" y="9" width="20" height="16" rx="5" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" />
          <rect x="9.5" y="13.5" width="13" height="6" rx="2.5" fill="#090909" stroke={accent} strokeWidth="1.5" />
          <circle cx="13" cy="16.5" r="1.4" fill={accent} />
          <circle cx="19" cy="16.5" r="1.4" fill={accent} />
        </svg>
      );
    case "rocket":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path
            d="M16 4c4.5 3.5 6 8.5 6 14l-6 4-6-4c0-5.5 1.5-10.5 6-14Z"
            fill={accent}
            fillOpacity="0.2"
            stroke={accent}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="13" r="2.6" fill={accent} />
          <path d="M10 17l-3 4h4M22 17l3 4h-4M14 23l2 5 2-5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "ninja":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <circle cx="16" cy="16" r="10" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="2" />
          <path d="M6.5 14.5h19v4h-19z" fill="#090909" stroke={accent} strokeWidth="1.6" />
          <path d="M11 16.5h3M18 16.5h3" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 12l4-2M25 15l3 1" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "owl":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M8 9l4 3h8l4-3v10a8 8 0 0 1-16 0V9Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12.5" cy="16" r="2.5" fill="#090909" stroke={accent} strokeWidth="1.6" />
          <circle cx="19.5" cy="16" r="2.5" fill="#090909" stroke={accent} strokeWidth="1.6" />
          <path d="M14.8 20l1.2 2 1.2-2z" fill={accent} />
        </svg>
      );
    case "cat":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M7 22V8l5 4h8l5-4v14a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 17l2-2 2 2M17 17l2-2 2 2" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M14 21.5h4" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "dragon":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M8 7l3 5 5-3 5 3 3-5 1 11c0 5-4 9-9 9s-9-4-9-9L8 7Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 16l3 1.5M21 16l-3 1.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M13 22l3-2 3 2" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "knight":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M16 5l8 4v9c0 5-3.5 8-8 9.5C11.5 26 8 23 8 18V9l8-4Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 14h10M16 14v9" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "mage":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M16 4l5 12H11L16 4Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M6 17h20" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12.5" cy="22" r="1.6" fill={accent} />
          <circle cx="19.5" cy="22" r="1.6" fill={accent} />
          <path d="M14 25.5h4" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "wolf":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path d="M7 8l5 4h8l5-4-1 10-8 9-8-9L7 8Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12.5" cy="16.5" r="1.5" fill={accent} />
          <circle cx="19.5" cy="16.5" r="1.5" fill={accent} />
          <path d="M14 21h4l-2 2.5L14 21Z" fill={accent} />
        </svg>
      );
    case "panda":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <circle cx="9.5" cy="9.5" r="3" fill={accent} />
          <circle cx="22.5" cy="9.5" r="3" fill={accent} />
          <circle cx="16" cy="17.5" r="9" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" />
          <ellipse cx="12.5" cy="16.5" rx="2" ry="2.6" fill="#090909" stroke={accent} strokeWidth="1.4" />
          <ellipse cx="19.5" cy="16.5" rx="2" ry="2.6" fill="#090909" stroke={accent} strokeWidth="1.4" />
          <path d="M14.5 21.5c1 .8 2 .8 3 0" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "astro":
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <circle cx="16" cy="16" r="10.5" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2" />
          <rect x="9.5" y="10.5" width="13" height="9" rx="4.5" fill="#090909" stroke={accent} strokeWidth="1.8" />
          <path d="M12.5 13.5c1.5-.8 3-.8 4.5 0" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11 23.5h10" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "crown":
    default:
      return (
        <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none">
          <path
            d="M5.5 22.5L4.5 10.5l7 5 4.5-7 4.5 7 7-5-1 12h-21Z"
            fill={accent}
            fillOpacity="0.22"
            stroke={accent}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M7 25.5h18" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PlayerAvatar({
  avatar,
  size = "md",
  className = "",
}: {
  avatar?: string | null;
  size?: AvatarSize;
  className?: string;
}) {
  const preset = getAvatarPreset(avatar);
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border bg-gradient-to-br shadow-inner ${preset.bg} ${preset.ring} ${SIZE_CLASSES[size]} ${className}`}
      title={preset.name}
    >
      <AvatarGlyph id={preset.id} accent={preset.accent} />
    </span>
  );
}
