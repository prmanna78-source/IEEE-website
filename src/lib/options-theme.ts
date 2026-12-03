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
    border: "border-[#F4A928]/45 hover:border-[#FFD06B] border-b-[#9A650B]",
    bg: "bg-gradient-to-br from-[#271C0D] via-[#1B140B] to-[#120E09] hover:from-[#322410] hover:to-[#18120B]",
    badgeBg: "bg-gradient-to-br from-[#FFD06B] to-[#E59014] text-[#100E0C] shadow-[0_0_16px_-2px_rgba(244,169,40,0.7)]",
    accentText: "text-[#FFD37A]",
    barBg: "bg-gradient-to-t from-[#D98212] to-[#FFD06B]",
    glow: "shadow-[0_12px_30px_-14px_rgba(244,169,40,0.45),inset_0_1px_0_rgba(255,224,165,0.16)] hover:shadow-[0_14px_34px_-10px_rgba(244,169,40,0.65)]",
  },
  {
    symbol: "◆",
    label: "B",
    border: "border-[#E5534B]/45 hover:border-[#FF7D76] border-b-[#8C2823]",
    bg: "bg-gradient-to-br from-[#281313] via-[#1C1010] to-[#120C0C] hover:from-[#341818] hover:to-[#190F0F]",
    badgeBg: "bg-gradient-to-br from-[#FF7B74] to-[#D93D35] text-white shadow-[0_0_16px_-2px_rgba(229,83,75,0.7)]",
    accentText: "text-[#FF8C85]",
    barBg: "bg-gradient-to-t from-[#C73830] to-[#FF7B74]",
    glow: "shadow-[0_12px_30px_-14px_rgba(229,83,75,0.45),inset_0_1px_0_rgba(255,180,175,0.14)] hover:shadow-[0_14px_34px_-10px_rgba(229,83,75,0.65)]",
  },
  {
    symbol: "●",
    label: "C",
    border: "border-[#2EA39D]/45 hover:border-[#58DDD6] border-b-[#195E5A]",
    bg: "bg-gradient-to-br from-[#102222] via-[#0E1818] to-[#0B1111] hover:from-[#142C2C] hover:to-[#101C1C]",
    badgeBg: "bg-gradient-to-br from-[#58DDD6] to-[#218E88] text-[#091212] shadow-[0_0_16px_-2px_rgba(46,163,157,0.7)]",
    accentText: "text-[#63E4DD]",
    barBg: "bg-gradient-to-t from-[#1E7C77] to-[#58DDD6]",
    glow: "shadow-[0_12px_30px_-14px_rgba(46,163,157,0.45),inset_0_1px_0_rgba(140,245,238,0.14)] hover:shadow-[0_14px_34px_-10px_rgba(46,163,157,0.65)]",
  },
  {
    symbol: "■",
    label: "D",
    border: "border-[#34A853]/45 hover:border-[#5EE381] border-b-[#1C632F]",
    bg: "bg-gradient-to-br from-[#112416] via-[#0E1911] to-[#0A110C] hover:from-[#16301D] hover:to-[#112015]",
    badgeBg: "bg-gradient-to-br from-[#64E386] to-[#269342] text-[#08130B] shadow-[0_0_16px_-2px_rgba(52,168,83,0.7)]",
    accentText: "text-[#6CE88D]",
    barBg: "bg-gradient-to-t from-[#23883E] to-[#64E386]",
    glow: "shadow-[0_12px_30px_-14px_rgba(52,168,83,0.45),inset_0_1px_0_rgba(145,245,172,0.14)] hover:shadow-[0_14px_34px_-10px_rgba(52,168,83,0.65)]",
  },
];
