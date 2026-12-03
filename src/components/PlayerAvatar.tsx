import { getAvatarPreset } from "@/lib/avatars";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "w-6 h-6",
  sm: "w-8 h-8",
  md: "w-10 h-10",
  lg: "w-13 h-13",
  xl: "w-18 h-18",
};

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
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden border border-[#F4A928]/35 ring-1 ring-white/10 bg-[#12100D] shadow-[0_0_18px_-6px_rgba(244,169,40,0.45)] ${SIZE_CLASSES[size]} ${className}`}
      title={preset.name}
    >
      <img
        src={preset.image}
        alt={preset.name}
        className="w-full h-full object-cover scale-[1.04] select-none"
        draggable={false}
      />
    </span>
  );
}
