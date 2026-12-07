const STEPS = Array.from({ length: 11 }, (_, i) => i * 10);
const RAYS = STEPS.flatMap((v) => [
  [v, 0],
  [v, 100],
  [0, v],
  [100, v],
]);
const FRAMES = 7;
const DURATION_S = 14;

/** Line-only tunnel behind the hero: fixed rays plus frames flying outwards. */
export function HeroGrid() {
  return (
    <div className="landing-tunnel" aria-hidden="true">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        {RAYS.map(([x, y], i) => (
          <line
            key={i}
            x1={50 + (x - 50) * 0.16}
            y1={50 + (y - 50) * 0.16}
            x2={x}
            y2={y}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {Array.from({ length: FRAMES }, (_, i) => (
        <i key={i} style={{ animationDelay: `${(-DURATION_S / FRAMES) * i}s` }} />
      ))}
    </div>
  );
}
