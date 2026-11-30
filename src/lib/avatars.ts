export interface AvatarPreset {
  id: string;
  name: string;
  ring: string;
  bg: string;
  accent: string;
}

export const AVATARS: AvatarPreset[] = [
  {
    id: "bot",
    name: "Cyber Bot",
    ring: "border-[#F4A928]/70",
    bg: "from-[#2D210B] to-[#130F08]",
    accent: "#F4A928",
  },
  {
    id: "rocket",
    name: "Orbiter",
    ring: "border-[#2EA39D]/70",
    bg: "from-[#0E2829] to-[#081314]",
    accent: "#58C9C3",
  },
  {
    id: "ninja",
    name: "Shadow Dev",
    ring: "border-[#E5534B]/70",
    bg: "from-[#2D1113] to-[#13090A]",
    accent: "#F07870",
  },
  {
    id: "owl",
    name: "Sage Owl",
    ring: "border-[#F3D49B]/70",
    bg: "from-[#292214] to-[#12100B]",
    accent: "#F3D49B",
  },
  {
    id: "cat",
    name: "Glitch Cat",
    ring: "border-[#A855F7]/70",
    bg: "from-[#231233] to-[#100918]",
    accent: "#C084FC",
  },
  {
    id: "dragon",
    name: "Code Wyrm",
    ring: "border-[#34A853]/70",
    bg: "from-[#102917] to-[#08130B]",
    accent: "#5ECE7B",
  },
  {
    id: "knight",
    name: "Bit Knight",
    ring: "border-[#94A3B8]/70",
    bg: "from-[#1E242E] to-[#0D1015]",
    accent: "#CBD5E1",
  },
  {
    id: "mage",
    name: "Spark Mage",
    ring: "border-[#F59E0B]/70",
    bg: "from-[#2C1C0A] to-[#130D06]",
    accent: "#FBBF24",
  },
  {
    id: "wolf",
    name: "Alpha Wolf",
    ring: "border-[#3B82F6]/70",
    bg: "from-[#101E36] to-[#080E18]",
    accent: "#60A5FA",
  },
  {
    id: "panda",
    name: "Dev Panda",
    ring: "border-[#E5E7EB]/65",
    bg: "from-[#242424] to-[#101010]",
    accent: "#F5F1E8",
  },
  {
    id: "astro",
    name: "Cosmonaut",
    ring: "border-[#06B6D4]/70",
    bg: "from-[#0D252E] to-[#071116]",
    accent: "#38BDF8",
  },
  {
    id: "crown",
    name: "Apex Crown",
    ring: "border-[#F4A928]/80",
    bg: "from-[#35240A] to-[#161006]",
    accent: "#FFD074",
  },
];

const AVATAR_MAP = new Map(AVATARS.map((a) => [a.id, a]));

export function sanitizeAvatarId(raw: unknown): string {
  const clean = String(raw ?? "").trim().toLowerCase();
  return AVATAR_MAP.has(clean) ? clean : "bot";
}

export function getAvatarPreset(id: unknown): AvatarPreset {
  return AVATAR_MAP.get(sanitizeAvatarId(id)) ?? AVATARS[0];
}
