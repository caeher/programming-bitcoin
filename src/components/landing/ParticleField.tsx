import { useEffect, useRef } from "react";
import { createShape, SHAPES, type ShapeName } from "../../lib/particleShapes";

const POINTER_RADIUS = 90;
const CAMERA = 3.6;

/** Canvas particle cloud that morphs between shapes and scatters near the pointer. */
export function ParticleField({ shape }: { shape: ShapeName }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shapeRef = useRef(shape);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    shapeRef.current = shape;
    redrawRef.current();
  }, [shape]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const count = window.innerWidth < 768 ? 4000 : 9000;
    const targets = Object.fromEntries(
      SHAPES.map((name) => [name, createShape(name, count)]),
    ) as Record<ShapeName, Float32Array>;

    const styles = getComputedStyle(canvas);
    const colors = [
      styles.getPropertyValue("--foreground").trim() || "#f0efe9",
      styles.getPropertyValue("--btc").trim() || "#f7931a",
    ];

    // Particles start scattered and assemble into the first shape.
    const position = new Float32Array(count * 3).map(() => (Math.random() - 0.5) * 5);
    const offset = new Float32Array(count * 2);
    const speed = new Float32Array(count).map(() => 2 + Math.random() * 3.5);
    const pointer = { x: -9999, y: -9999 };
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let visible = true;

    const draw = (dt: number, still: boolean) => {
      const target = targets[shapeRef.current];
      const yaw = still ? -0.3 : Math.sin(clock * 0.5) * 0.55;
      const pitch = still ? 0.15 : Math.sin(clock * 0.37) * 0.16;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const scale = Math.min(width / 2.9, height * 0.44);
      const damping = Math.exp(-dt * 5);

      ctx.clearRect(0, 0, width, height);
      for (let tint = 0; tint < 2; tint++) {
        ctx.fillStyle = colors[tint];
        for (let i = 0; i < count; i++) {
          if (target[i * 4 + 3] !== tint) continue;
          const p = i * 3;
          const ease = still ? 1 : 1 - Math.exp(-dt * speed[i]);
          for (let axis = 0; axis < 3; axis++) {
            position[p + axis] += (target[i * 4 + axis] - position[p + axis]) * ease;
          }
          const x = position[p] * cosY + position[p + 2] * sinY;
          const z0 = position[p + 2] * cosY - position[p] * sinY;
          const y = position[p + 1] * cosP - z0 * sinP;
          const z = position[p + 1] * sinP + z0 * cosP;
          const depth = CAMERA / Math.max(0.5, CAMERA + z);
          const sx = width / 2 + x * scale * depth;
          const sy = height / 2 + y * scale * depth;

          const o = i * 2;
          offset[o] *= damping;
          offset[o + 1] *= damping;
          const dx = sx + offset[o] - pointer.x;
          const dy = sy + offset[o + 1] - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (!still && distance < POINTER_RADIUS && distance > 0.01) {
            const push =
              ((POINTER_RADIUS - distance) / distance) * Math.min(1, dt * 9);
            offset[o] += dx * push;
            offset[o + 1] += dy * push;
          }
          const size = depth > 1.02 ? 1.7 : 1.15;
          ctx.fillRect(sx + offset[o], sy + offset[o + 1], size, size);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      clock += dt;
      draw(dt, false);
      frame = requestAnimationFrame(tick);
    };

    const drawStill = () => {
      if (motion.matches) draw(0, true);
    };
    redrawRef.current = drawStill;

    const sync = () => {
      cancelAnimationFrame(frame);
      if (motion.matches) {
        drawStill();
      } else if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawStill();
    });
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };

    resize.observe(canvas);
    viewport.observe(canvas);
    motion.addEventListener("change", sync);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      redrawRef.current = () => {};
      resize.disconnect();
      viewport.disconnect();
      motion.removeEventListener("change", sync);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  return (
    <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
  );
}
