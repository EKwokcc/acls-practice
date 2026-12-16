import { buildStripPath } from "./rhythms";
import type { RhythmId } from "../types";

export function EcgStrip({ rhythm, width = 600, height = 130 }: {
  rhythm: RhythmId;
  width?: number;
  height?: number;
}) {
  const d = buildStripPath(rhythm, width);
  const grid = Array.from({ length: Math.floor(width / 25) }, (_, i) => (
    <line key={i} x1={i * 25} y1={10} x2={i * 25} y2={height - 10} stroke="#1e2a3d" strokeWidth={1} />
  ));
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="ecg-strip" role="img" aria-label="ECG rhythm strip">
      <rect width={width} height={height} fill="#0b1220" />
      {grid}
      <line x1={0} y1={70} x2={width} y2={70} stroke="#27364e" strokeWidth={1} />
      <path d={d} fill="none" stroke="#3ce07a" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
