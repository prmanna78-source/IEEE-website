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
    border: "border-[#F4A928]/55 hover:border-[#F4A928]",
    bg: "bg-gradient-to-br from-[#2B1F0B]/95 via-[#1C1509]/95 to-[#120E08] hover:from-[#38280E] hover:to-[#1B1409]",
    badgeBg:
      "bg-gradient-to-br from-[#FFD074] to-[#F4A928] text-[#090909] shadow-[0_6px_18px_-4px_rgba(244,169,40,0.55)]",
    accentText: "text-[#F4A928]",
    barBg: "bg-gradient-to-t from-[#D99A32] to-[#F4A928]",
    glow: "hover:shadow-[0_14px_34px_-14px_rgba(244,169,40,0.45)]",
  },
  {
    symbol: "◆",
    label: "B",
    border: "border-[#E5534B]/55 hover:border-[#FF6D65]",
    bg: "bg-gradient-to-br from-[#2D1214]/95 via-[#1E0E0F]/95 to-[#130A0B] hover:from-[#3B1719] hover:to-[#1E0D0F]",
    badgeBg:
      "bg-gradient-to-br from-[#FF7B73] to-[#E5534B] text-white shadow-[0_6px_18px_-4px_rgba(229,83,75,0.55)]",
    accentText: "text-[#F07870]",
    barBg: "bg-gradient-to-t from-[#C73D35] to-[#E5534B]",
    glow: "hover:shadow-[0_14px_34px_-14px_rgba(229,83,75,0.45)]",
  },
  {
    symbol: "●",
    label: "C",
    border: "border-[#2EA39D]/55 hover:border-[#49C5BF]",
    bg: "bg-gradient-to-br from-[#0F2628]/95 via-[#0B1B1D]/95 to-[#081213] hover:from-[#143336] hover:to-[#0E2224]",
    badgeBg:
      "bg-gradient-to-br from-[#5ED6D0] to-[#2EA39D] text-[#090909] shadow-[0_6px_18px_-4px_rgba(46,163,157,0.55)]",
    accentText: "text-[#58C9C3]",
    barBg: "bg-gradient-to-t from-[#228580] to-[#2EA39D]",
    glow: "hover:shadow-[0_14px_34px_-14px_rgba(46,163,157,0.45)]",
  },
  {
    symbol: "■",
    label: "D",
    border: "border-[#34A853]/55 hover:border-[#4FD171]",
    bg: "bg-gradient-to-br from-[#102716]/95 via-[#0B1C10]/95 to-[#08120B] hover:from-[#16361F] hover:to-[#0E2414]",
    badgeBg:
      "bg-gradient-to-br from-[#62DF83] to-[#34A853] text-[#090909] shadow-[0_6px_18px_-4px_rgba(52,168,83,0.55)]",
    accentText: "text-[#5ECE7B]",
    barBg: "bg-gradient-to-t from-[#268B41] to-[#34A853]",
    glow: "hover:shadow-[0_14px_34px_-14px_rgba(52,168,83,0.45)]",
  },
];
