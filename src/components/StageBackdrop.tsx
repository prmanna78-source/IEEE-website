"use client";

import FluxLines from "./FluxLines";
import type { FluxLinesProps } from "./FluxLines";

type FluxPreset = "hero" | "stage" | "subtle";

const FLUX_PRESETS: Record<FluxPreset, Partial<FluxLinesProps>> = {
  hero: {
    colors: ["#fff4d6", "#eab308", "#f4a928", "#ff981f"],
    speed: 0.42,
    scale: 1.55,
    turbulence: 1,
    fluidity: 0.12,
    rimWidth: 0.2,
    sharpness: 2.5,
    shimmer: 1.4,
    glow: 1.85,
    lineWidth: 1,
    flowDirection: "down",
    opacity: 0.44,
    mouseInteraction: true,
    mouseStrength: 1,
    mouseRadius: 0.35,
    mouseDampening: 0.15,
    clickSwirl: true,
    dpr: 1.5,
  },
  stage: {
    colors: ["#ffffff", "#eab308", "#f4a928"],
    speed: 0.32,
    scale: 1.7,
    turbulence: 0.95,
    fluidity: 0.12,
    rimWidth: 0.2,
    sharpness: 2.6,
    shimmer: 1.45,
    glow: 1.6,
    lineWidth: 0.9,
    flowDirection: "down",
    opacity: 0.34,
    mouseInteraction: true,
    mouseStrength: 0.9,
    mouseRadius: 0.35,
    mouseDampening: 0.15,
    clickSwirl: true,
    dpr: 1.5,
  },
  subtle: {
    colors: ["#fff4d6", "#eab308", "#f4a928"],
    speed: 0.28,
    scale: 1.8,
    turbulence: 0.9,
    fluidity: 0.12,
    rimWidth: 0.2,
    sharpness: 2.6,
    shimmer: 1.5,
    glow: 1.45,
    lineWidth: 0.9,
    flowDirection: "down",
    opacity: 0.28,
    mouseInteraction: true,
    mouseStrength: 0.8,
    mouseRadius: 0.35,
    mouseDampening: 0.15,
    clickSwirl: true,
    dpr: 1.25,
  },
};

// The hall behind every screen: cyber circuit matrix, volumetric stage light,
// interactive WebGL2 FluxLines backdrop where atmosphere matters, and dark vignette.
export function StageBackdrop({
  compact = false,
  flux = false,
}: {
  compact?: boolean;
  flux?: FluxPreset | false;
}) {
  const fluxProps = flux ? FLUX_PRESETS[flux] : null;

  return (
    <div aria-hidden className={`hall-backdrop ${compact ? "hall-backdrop--compact" : ""}`}>
      <span className="hall-light" />
      <span className="bg-stage-grid opacity-75" />

      {fluxProps ? (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            maskImage:
              "radial-gradient(ellipse 92% 86% at 54% 42%, #000 32%, transparent 98%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 92% 86% at 54% 42%, #000 32%, transparent 98%)",
          }}
        >
          <FluxLines {...fluxProps} transparent mixBlendMode="screen" />
        </div>
      ) : null}

      <span className="hall-grain" />
      <span className="hall-vignette" />

      {/* Razor-thin top amber telemetry trace */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F4A928]/45 to-transparent" />

      {/* Subtle corner HUD reticle ticks on desktop */}
      {!compact ? (
        <div className="absolute inset-5 hidden lg:block opacity-35">
          <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[#F4A928]/60" />
          <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[#F4A928]/60" />
          <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#F4A928]/60" />
          <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#F4A928]/60" />
        </div>
      ) : null}

      {/* Fallback static ribbon floor curves when FluxLines is not active */}
      {!compact && !fluxProps ? (
        <div className="absolute inset-x-0 bottom-0 h-44 sm:h-56 overflow-hidden opacity-45">
          <svg
            viewBox="0 0 1440 280"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="stageRibbonA" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#E05324" stopOpacity="0.06" />
                <stop offset="32%" stopColor="#F4A928" stopOpacity="0.6" />
                <stop offset="68%" stopColor="#FF981F" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#F4A928" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id="stageRibbonB" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F4A928" stopOpacity="0.06" />
                <stop offset="50%" stopColor="#F3D49B" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#E5534B" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <path
              d="M-60,185 C230,95 450,255 760,175 C1060,95 1240,235 1500,150"
              fill="none"
              stroke="url(#stageRibbonA)"
              strokeWidth="2"
            />
            <path
              d="M-60,210 C260,130 500,265 810,195 C1100,120 1270,250 1500,175"
              fill="none"
              stroke="url(#stageRibbonB)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
          </svg>
        </div>
      ) : null}
    </div>
  );
}
