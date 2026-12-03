"use client";

import FluxLines from "./FluxLines";
import type { FluxLinesProps } from "./FluxLines";

type FluxPreset = "hero" | "stage" | "subtle";

const FLUX_PRESETS: Record<FluxPreset, Partial<FluxLinesProps>> = {
  hero: {
    colors: ["#fff6de", "#eab308", "#f4a928"],
    speed: 0.42,
    scale: 1.55,
    turbulence: 1,
    fluidity: 0.12,
    rimWidth: 0.2,
    sharpness: 2.5,
    shimmer: 1.45,
    glow: 1.85,
    lineWidth: 1,
    flowDirection: "down",
    opacity: 0.42,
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
    scale: 1.68,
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
    colors: ["#fff6de", "#eab308", "#f4a928"],
    speed: 0.26,
    scale: 1.8,
    turbulence: 0.9,
    fluidity: 0.12,
    rimWidth: 0.2,
    sharpness: 2.6,
    shimmer: 1.5,
    glow: 1.4,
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

// The hall behind every screen: subtle volumetric stage light + interactive FluxLines fluid shader.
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
      {!fluxProps ? <span className="bg-stage-grid opacity-80" /> : null}

      {fluxProps ? (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            maskImage:
              "radial-gradient(ellipse 92% 86% at 54% 40%, #000 32%, transparent 98%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 92% 86% at 54% 40%, #000 32%, transparent 98%)",
          }}
        >
          <FluxLines {...fluxProps} transparent mixBlendMode="screen" />
        </div>
      ) : null}

      <span className="hall-grain" />
      <span className="hall-vignette" />
    </div>
  );
}
