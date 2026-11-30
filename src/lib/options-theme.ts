export interface OptionStyle {
  symbol: string;
  label: string;
  border: string;
  bg: string;
  badgeBg: string;
  accentText: string;
  barBg: string;
}

export const OPTION_STYLES: OptionStyle[] = [
  {
    symbol: "▲",
    label: "A",
    border: "border-[#F4A928]/70 hover:border-[#F4A928]",
    bg: "bg-[#221909]/90 hover:bg-[#2E210C]",
    badgeBg: "bg-[#F4A928] text-[#090909]",
    accentText: "text-[#F4A928]",
    barBg: "bg-[#F4A928]",
  },
  {
    symbol: "◆",
    label: "B",
    border: "border-[#E5534B]/70 hover:border-[#E5534B]",
    bg: "bg-[#251112]/90 hover:bg-[#331618]",
    badgeBg: "bg-[#E5534B] text-white",
    accentText: "text-[#F07870]",
    barBg: "bg-[#E5534B]",
  },
  {
    symbol: "●",
    label: "C",
    border: "border-[#2EA39D]/70 hover:border-[#2EA39D]",
    bg: "bg-[#0E2021]/90 hover:bg-[#132C2D]",
    badgeBg: "bg-[#2EA39D] text-[#090909]",
    accentText: "text-[#58C9C3]",
    barBg: "bg-[#2EA39D]",
  },
  {
    symbol: "■",
    label: "D",
    border: "border-[#34A853]/70 hover:border-[#34A853]",
    bg: "bg-[#0F2114]/90 hover:bg-[#152E1C]",
    badgeBg: "bg-[#34A853] text-[#090909]",
    accentText: "text-[#5ECE7B]",
    barBg: "bg-[#34A853]",
  },
];

