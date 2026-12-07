/**
 * Point clouds for the landing hero. Each shape yields `count` points as
 * [x, y, z, tint] in a roughly [-1.35, 1.35] by [-1, 1] space (y grows downwards, like canvas).
 * tint 1 = accent colour, 0 = neutral.
 */
export const SHAPES = ["coin", "curve", "merkle", "chain"] as const;
export type ShapeName = (typeof SHAPES)[number];

type Tint = 0 | 1;
type Point = [x: number, y: number, z: number, tint: Tint];
type Vec3 = [number, number, number];

const jitter = (amount: number) => (Math.random() - 0.5) * 2 * amount;
const pick = <T,>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

function onSegment(a: Vec3, b: Vec3, spread: number, tint: Tint): Point {
  const t = Math.random();
  return [
    a[0] + (b[0] - a[0]) * t + jitter(spread),
    a[1] + (b[1] - a[1]) * t + jitter(spread),
    a[2] + (b[2] - a[2]) * t + jitter(spread),
    tint,
  ];
}

/** True when (x, y) falls inside the Bitcoin "B" (untilted, unit space). */
function insideBitcoinGlyph(x: number, y: number) {
  const stem = x >= -0.36 && x <= -0.14 && Math.abs(y) <= 0.5;
  const serif =
    x >= -0.48 && x <= -0.3 && Math.abs(y) >= 0.37 && Math.abs(y) <= 0.5;
  const bars =
    Math.abs(y) >= 0.48 &&
    Math.abs(y) <= 0.68 &&
    ((x >= -0.2 && x <= -0.08) || (x >= 0.04 && x <= 0.16));

  // A bowl is a half-stadium ring running from the stem to the right.
  const bowl = (top: number, bottom: number, straight: number) => {
    if (x < -0.2 || y < top || y > bottom) return false;
    const cy = (top + bottom) / 2;
    const r = (bottom - top) / 2;
    const d = x <= straight ? Math.abs(y - cy) : Math.hypot(x - straight, y - cy);
    return d <= r && d >= r - 0.14;
  };
  return (
    stem || serif || bars || bowl(-0.5, 0.06, 0.08) || bowl(-0.07, 0.5, 0.14)
  );
}

function coinPoint(): Point {
  const roll = Math.random();
  if (roll < 0.58) {
    let x = 0;
    let y = 0;
    do {
      x = jitter(0.7);
      y = jitter(0.7);
    } while (!insideBitcoinGlyph(x, y));
    const tilt = 0.22;
    return [
      x * Math.cos(tilt) - y * Math.sin(tilt),
      x * Math.sin(tilt) + y * Math.cos(tilt),
      jitter(0.07),
      1,
    ];
  }
  const angle = Math.random() * Math.PI * 2;
  if (roll < 0.9) {
    const face = Math.random() < 0.5 ? -1 : 1;
    const r = roll < 0.8 ? 0.93 + Math.random() * 0.07 : 0.82 + jitter(0.006);
    return [Math.cos(angle) * r, Math.sin(angle) * r, face * 0.08, 0];
  }
  return [Math.cos(angle), Math.sin(angle), jitter(0.08), 0];
}

// secp256k1 over the reals: y^2 = x^3 + 7
const CURVE_MIN_X = -Math.cbrt(7);
const CURVE_MAX_X = 2.9;
const curveY = (x: number) => Math.sqrt(Math.max(0, x ** 3 + 7));
const toCurveSpace = (x: number, y: number): Vec3 => [
  (x - 0.5) / 2.6,
  -y / 5.8,
  0,
];

// P + Q: the chord through P and Q meets the curve at R; the sum is R mirrored.
const P = { x: -1.7, y: curveY(-1.7) };
const Q = { x: 0.3, y: curveY(0.3) };
const slope = (Q.y - P.y) / (Q.x - P.x);
const rx = slope ** 2 - P.x - Q.x;
const R = { x: rx, y: P.y + slope * (rx - P.x) };
const CURVE_POINTS = [P, Q, R, { x: R.x, y: -R.y }].map((p) =>
  toCurveSpace(p.x, p.y),
);

function curvePoint(): Point {
  const roll = Math.random();
  if (roll < 0.6) {
    // Squaring packs samples near the vertex, where the curve is steepest.
    const x = CURVE_MIN_X + (CURVE_MAX_X - CURVE_MIN_X) * Math.random() ** 2;
    const [px, py] = toCurveSpace(x, curveY(x) * (Math.random() < 0.5 ? -1 : 1));
    return [px + jitter(0.018), py + jitter(0.018), jitter(0.09), 0];
  }
  if (roll < 0.76) {
    const [cx, cy] = pick(CURVE_POINTS);
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.055;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, jitter(0.05), 1];
  }
  if (roll < 0.86) return onSegment(CURVE_POINTS[0], CURVE_POINTS[2], 0.004, 1);
  if (roll < 0.91) return onSegment(CURVE_POINTS[2], CURVE_POINTS[3], 0.004, 1);
  return roll < 0.96
    ? onSegment([-1, 0, 0], [1, 0, 0], 0.003, 0)
    : onSegment([-0.19, -1, 0], [-0.19, 1, 0], 0.003, 0);
}

const CUBE_CORNERS: Vec3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  i & 1 ? 1 : -1,
  i & 2 ? 1 : -1,
  i & 4 ? 1 : -1,
]);
const CUBE_EDGES = CUBE_CORNERS.flatMap((_, i) =>
  [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => [i, i | bit] as const),
);

function cubePoint(center: Vec3, half: number, tint: Tint, fill: number): Point {
  if (Math.random() < fill) {
    const p: Vec3 = [jitter(half), jitter(half), jitter(half)];
    p[Math.floor(Math.random() * 3)] = Math.random() < 0.5 ? -half : half;
    return [center[0] + p[0], center[1] + p[1], center[2] + p[2], tint];
  }
  const [from, to] = pick(CUBE_EDGES);
  const corner = (i: number): Vec3 => [
    center[0] + CUBE_CORNERS[i][0] * half,
    center[1] + CUBE_CORNERS[i][1] * half,
    center[2] + CUBE_CORNERS[i][2] * half,
  ];
  return onSegment(corner(from), corner(to), half * 0.03, tint);
}

const MERKLE_LEVELS: Vec3[][] = [0, 1, 2, 3].map((level) => {
  const nodes = 2 ** level;
  return Array.from({ length: nodes }, (_, i): Vec3 => [
    (((i + 0.5) / nodes) * 2 - 1) * 1.35,
    -0.75 + level * 0.5,
    0,
  ]);
});
// Highlighted branch: the path from one leaf up to the Merkle root.
const PROOF_PATH = [0, 1, 2, 5];

function merklePoint(): Point {
  const level = Math.floor(Math.random() * 4);
  const index = Math.floor(Math.random() * MERKLE_LEVELS[level].length);
  const tint = PROOF_PATH[level] === index ? 1 : 0;
  const node = MERKLE_LEVELS[level][index];
  if (level > 0 && Math.random() < 0.35) {
    return onSegment(node, MERKLE_LEVELS[level - 1][index >> 1], 0.005, tint);
  }
  return cubePoint(node, 0.16 - level * 0.025, tint, 0.25);
}

const CHAIN: Vec3[] = [
  [-0.95, 0.42, 0],
  [0, 0, 0],
  [0.95, -0.42, 0],
];

function chainPoint(): Point {
  if (Math.random() < 0.12) {
    const i = Math.random() < 0.5 ? 0 : 1;
    return onSegment(CHAIN[i], CHAIN[i + 1], 0.012, 1);
  }
  const i = Math.floor(Math.random() * 3);
  return cubePoint(CHAIN[i], 0.27, i === 2 ? 1 : 0, 0.2);
}

const SAMPLERS: Record<ShapeName, () => Point> = {
  coin: coinPoint,
  curve: curvePoint,
  merkle: merklePoint,
  chain: chainPoint,
};

export function createShape(name: ShapeName, count: number) {
  const points = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) points.set(SAMPLERS[name](), i * 4);
  return points;
}
