export interface OptionStyle {
  symbol: string;
  label: string;
  border: string;
  bg: string;
  badgeBg: string;
  accentText: string;
  barBg: string;
  glow: string;
}

export const OPTION_STYLES: OptionStyle[] = [
  {
    symbol: "▲",
    label: "A",
    border: "border-[#F4A928]/40 hover:border-[#F4A928]",
    bg: "bg-[#1f1a12] hover:bg-[#2a2216]",
    badgeBg: "bg-[#F4A928] text-[#12110f]",
    accentText: "text-[#F4A928]",
    barBg: "bg-[#F4A928]",
    glow: "",
  },
  {
    symbol: "◆",
    label: "B",
    border: "border-[#E5534B]/40 hover:border-[#E5534B]",
    bg: "bg-[#211514] hover:bg-[#2c1a19]",
    badgeBg: "bg-[#E5534B] text-[#ffffff]",
    accentText: "text-[#F07870]",
    barBg: "bg-[#E5534B]",
    glow: "",
  },
  {
    symbol: "●",
    label: "C",
    border: "border-[#2EA39D]/40 hover:border-[#2EA39D]",
    bg: "bg-[#121c1c] hover:bg-[#172625]",
    badgeBg: "bg-[#2EA39D] text-[#12110f]",
    accentText: "text-[#58C9C3]",
    barBg: "bg-[#2EA39D]",
    glow: "",
  },
  {
    symbol: "■",
    label: "D",
    border: "border-[#34A853]/40 hover:border-[#34A853]",
    bg: "bg-[#131c16] hover:bg-[#18261c]",
    badgeBg: "bg-[#34A853] text-[#12110f]",
    accentText: "text-[#5ECE7B]",
    barBg: "bg-[#34A853]",
    glow: "",
  },
];
