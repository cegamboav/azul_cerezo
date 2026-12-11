const scenes = {
  living: {
    wall: "#E9DDD0",
    floor: "#D5C6B4",
    glass: "#FBF7F2",
    window: { x: 168, y: 78, w: 300, h: 390 },
    seat: { x: 64, y: 560, w: 280, h: 64 },
    accent: { x: 470, y: 458 },
  },
  bedroom: {
    wall: "#E6DFD4",
    floor: "#D8CBBA",
    glass: "#F8F4EE",
    window: { x: 210, y: 64, w: 250, h: 300 },
    seat: { x: 78, y: 548, w: 420, h: 64 },
    accent: { x: 120, y: 490 },
  },
  kitchen: {
    wall: "#E7E1D8",
    floor: "#D2C4B2",
    glass: "#F7F5F1",
    window: { x: 86, y: 90, w: 460, h: 220 },
    seat: { x: 48, y: 500, w: 544, h: 36 },
    accent: { x: 560, y: 430 },
  },
  entry: {
    wall: "#EFE6DA",
    floor: "#D9CDBD",
    glass: "#FBF8F4",
    window: { x: 230, y: 48, w: 180, h: 460 },
    seat: { x: 72, y: 600, w: 180, h: 40 },
    accent: { x: 96, y: 500 },
  },
  wide: {
    wall: "#E8DDD0",
    floor: "#D4C5B3",
    glass: "#FBF7F2",
    window: { x: 70, y: 48, w: 500, h: 280 },
    seat: { x: 90, y: 540, w: 240, h: 56 },
    accent: { x: 500, y: 390 },
  },
};

export function InteriorVisual({ tone = "living", label, className = "" }) {
  const scene = scenes[tone] ?? scenes.living;
  const { window: frame, seat } = scene;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 640 760"
      className={`h-auto w-full ${className}`}
    >
      <rect width="640" height="760" fill={scene.wall} />
      <rect y="512" width="640" height="248" fill={scene.floor} />
      <rect y="508" width="640" height="4" fill="#101820" opacity="0.08" />
      <rect x={frame.x - 12} y={frame.y - 12} width={frame.w + 24} height={frame.h + 24} fill="#101820" opacity="0.06" />
      <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} fill={scene.glass} />
      <rect x={frame.x + frame.w / 2 - 1} y={frame.y} width="2" height={frame.h} fill="#101820" opacity="0.16" />
      <rect x={frame.x} y={frame.y + frame.h / 2 - 1} width={frame.w} height="2" fill="#101820" opacity="0.16" />
      <rect x={seat.x} y={seat.y - 46} width={Math.max(seat.w - 28, 40)} height="40" fill="#1D4E89" opacity="0.12" />
      <rect x={seat.x} y={seat.y} width={seat.w} height={seat.h} fill="#1D4E89" opacity="0.2" />
    </svg>
  );
}
