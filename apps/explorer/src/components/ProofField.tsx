import { useEffect, useRef } from "react";

/** Deterministic noise in 0..1 for a tile, so the field looks the same on every visit. */
function noise(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * The hero scene: a floor of batch tiles running to a light on the horizon.
 * Tiles light up as they near it, and thin beams tie a few of them to it, the
 * way many entries fold into one proof. Decorative, so it is hidden from
 * assistive tech, still with reduced motion, and paused off screen.
 */
export function ProofField({ horizon = 0.6 }: { horizon?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let frame = 0;
    let visible = true;

    const draw = (ms: number) => {
      const t = ms / 1000;
      ctx.clearRect(0, 0, w, h);
      const hy = h * horizon;
      const cx = w / 2;
      const reach = Math.max(w, 900);

      const glow = ctx.createRadialGradient(cx, hy, 0, cx, hy, reach * 0.46);
      glow.addColorStop(0, "rgba(255, 176, 112, 0.62)");
      glow.addColorStop(0.08, "rgba(250, 128, 57, 0.36)");
      glow.addColorStop(0.35, "rgba(180, 74, 22, 0.13)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Tile corners: a point (x, z) on the floor lands at this pixel.
      const depth = h - hy;
      const px = (x: number, z: number) => cx + (x / z) * reach * 0.42;
      const py = (z: number) => hy + depth / z;
      const drift = (t * 0.12) % 1;
      const step = Math.floor(t * 0.12);

      for (let row = 34; row >= 0; row--) {
        const z = 0.72 + (row + 1 - drift) * 0.36;
        const z2 = z + 0.2;
        const half = Math.min(26, Math.ceil((cx / (reach * 0.42)) * z * 2.6) + 1);
        for (let col = -half; col <= half; col++) {
          const n = noise(col, row + step);
          const x = col * 0.4;
          const away = Math.abs(x) / (1.2 + z * 0.5);
          const lit = n > 0.74 ? 0.5 + 0.5 * Math.sin(t * 0.9 + n * 40) : 0;
          const near = Math.max(0, 1 - away) * Math.min(1, z / 5);
          const a = (0.05 + near * 0.3 + lit * 0.5 * Math.max(0.15, 1 - away * 0.7)) * 0.95;
          if (a < 0.03) continue;
          ctx.fillStyle =
            lit > 0.2 ? `rgba(255, 226, 200, ${a})` : `rgba(214, 122, 70, ${a * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(px(x, z), py(z));
          ctx.lineTo(px(x + 0.24, z), py(z));
          ctx.lineTo(px(x + 0.24, z2), py(z2));
          ctx.lineTo(px(x, z2), py(z2));
          ctx.fill();
        }
      }

      ctx.lineWidth = 1;
      for (const [x, z, p] of [
        [-1.9, 2.1, 0.1],
        [-0.8, 1.6, 0.5],
        [0.7, 1.9, 0.8],
        [2.1, 2.4, 0.3],
      ] as const) {
        const pulse = 0.25 + 0.2 * Math.sin(t * 0.8 + p * 6);
        const g = ctx.createLinearGradient(px(x, z), py(z), cx, hy);
        g.addColorStop(0, "rgba(255, 190, 140, 0)");
        g.addColorStop(1, `rgba(255, 210, 170, ${pulse + 0.25})`);
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(px(x, z), py(z));
        ctx.lineTo(cx, hy);
        ctx.stroke();
      }

      const line = ctx.createLinearGradient(cx - reach * 0.5, 0, cx + reach * 0.5, 0);
      line.addColorStop(0, "rgba(250, 128, 57, 0)");
      line.addColorStop(0.5, "rgba(255, 220, 190, 0.85)");
      line.addColorStop(1, "rgba(250, 128, 57, 0)");
      ctx.fillStyle = line;
      ctx.fillRect(0, hy - 0.5, w, 1);

      const core = ctx.createRadialGradient(cx, hy, 0, cx, hy, 46);
      core.addColorStop(0, "rgba(255, 250, 242, 1)");
      core.addColorStop(0.2, "rgba(255, 214, 170, 0.8)");
      core.addColorStop(1, "rgba(250, 128, 57, 0)");
      ctx.fillStyle = core;
      ctx.fillRect(cx - 46, hy - 46, 92, 92);
    };

    const loop = (ms: number) => {
      draw(ms);
      if (!still && visible) frame = requestAnimationFrame(loop);
    };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(still ? 4000 : performance.now());
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e?.isIntersecting ?? true;
      cancelAnimationFrame(frame);
      if (visible && !still) frame = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, [horizon]);

  return (
    <div className="proof-field" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
