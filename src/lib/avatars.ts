export interface AvatarPreset {
  id: string;
  name: string;
  image: string;
  ring: string;
  glow: string;
}

export const AVATARS: AvatarPreset[] = [
  {
    id: "bot",
    name: "Cyber Bot",
    image: "/avatars/bot.jpg",
    ring: "border-[#F4A928]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(244,169,40,0.65)]",
  },
  {
    id: "astro",
    name: "Cosmonaut",
    image: "/avatars/astro.jpg",
    ring: "border-[#38BDF8]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(56,189,248,0.6)]",
  },
  {
    id: "ninja",
    name: "Shadow Ninja",
    image: "/avatars/ninja.jpg",
    ring: "border-[#E5534B]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(229,83,75,0.6)]",
  },
  {
    id: "owl",
    name: "Sage Owl",
    image: "/avatars/owl.jpg",
    ring: "border-[#F3D49B]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(243,212,155,0.55)]",
  },
  {
    id: "cat",
    name: "Glitch Cat",
    image: "/avatars/cat.jpg",
    ring: "border-[#C084FC]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(192,132,252,0.6)]",
  },
  {
    id: "dragon",
    name: "Code Dragon",
    image: "/avatars/dragon.jpg",
    ring: "border-[#34A853]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(52,168,83,0.6)]",
  },
  {
    id: "knight",
    name: "Bit Knight",
    image: "/avatars/knight.jpg",
    ring: "border-[#CBD5E1]/75",
    glow: "shadow-[0_0_22px_-6px_rgba(203,213,225,0.5)]",
  },
  {
    id: "panda",
    name: "Dev Panda",
    image: "/avatars/panda.jpg",
    ring: "border-[#F5F1E8]/75",
    glow: "shadow-[0_0_22px_-6px_rgba(245,241,232,0.5)]",
  },
  {
    id: "wolf",
    name: "Alpha Wolf",
    image: "/avatars/wolf.jpg",
    ring: "border-[#60A5FA]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(96,165,250,0.6)]",
  },
  {
    id: "crown",
    name: "Apex Lion",
    image: "/avatars/crown.jpg",
    ring: "border-[#FFD074]/85",
    glow: "shadow-[0_0_24px_-5px_rgba(255,208,116,0.7)]",
  },
];

const EXTRA_COMPAT: Record<string, AvatarPreset> = {
  rocket: {
    id: "rocket",
    name: "Orbiter",
    image: "/avatars/rocket.jpg",
    ring: "border-[#2EA39D]/80",
    glow: "shadow-[0_0_22px_-6px_rgba(46,163,157,0.6)]",
  },
  mage: AVATARS[3], // maps smoothly to Sage Owl
};

const AVATAR_MAP = new Map<string, AvatarPreset>([
  ...AVATARS.map((a): [string, AvatarPreset] => [a.id, a]),
  ...Object.entries(EXTRA_COMPAT),
]);

export function sanitizeAvatarId(raw: unknown): string {
  const clean = String(raw ?? "").trim().toLowerCase();
  return AVATAR_MAP.has(clean) ? clean : "bot";
}

export function getAvatarPreset(id: unknown): AvatarPreset {
  return AVATAR_MAP.get(sanitizeAvatarId(id)) ?? AVATARS[0];
}
