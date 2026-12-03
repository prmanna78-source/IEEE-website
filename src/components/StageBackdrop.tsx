// The hall behind every screen: a warm stage light falling from above the
// projector, the room dropping into dark at the edges, and a little film grain
// so the dark never reads as a flat fill. Sits behind content (parents use \`isolate\`).
export function StageBackdrop({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden className={`hall-backdrop ${compact ? "hall-backdrop--compact" : ""}`}>
      <span className="hall-light" />
      <span className="hall-grain" />
      <span className="hall-vignette" />
    </div>
  );
}
