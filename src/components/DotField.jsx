import { useEffect, useRef } from "react";

/*
 * DotField: een raster van stipjes dat wegwijkt voor je muis (of vinger) en daarna terugveert.
 * - Zonder muis golft het veld zacht, zodat het nooit stil oogt.
 * - Hoe verder een stip wordt weggeduwd, hoe groter en roder hij wordt.
 * - "Reduce motion": één stilstaand raster, geen beweging.
 * Tekent met canvas 2D; pauzeert als de hero niet in beeld is.
 */

const STONE = [99, 156, 197];
const WHITE = [238, 243, 248];
const RED = [235, 47, 51];
const LEVELS = 8; // aantal kleurstappen (stippen worden per stap in één keer getekend)

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Vooraf berekende kleuren per "intensiteit"-stap: stone → wit → scarlet
const COLORS = Array.from({ length: LEVELS }, (_, i) => {
  const t = i / (LEVELS - 1);
  const c = t < 0.5 ? mix(STONE, WHITE, t * 2) : mix(WHITE, RED, (t - 0.5) * 2);
  const alpha = 0.35 + t * 0.65;
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
});

export default function DotField({ className = "", onReady }) {
  const canvasRef = useRef(null);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots = []; // per stip: [homeX, homeY, x, y, vx, vy]
    let w = 0, h = 0, dpr = 1;
    let raf = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999, active: false };
    const start = performance.now();

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const gap = w < 640 ? 22 : 26;
      const cols = Math.ceil(w / gap) + 1;
      const rows = Math.ceil(h / gap) + 1;
      const ox = (w - (cols - 1) * gap) / 2;
      const oy = (h - (rows - 1) * gap) / 2;
      dots = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * gap;
          const y = oy + r * gap;
          dots.push([x, y, x, y, 0, 0]);
        }
      }
      onReadyRef.current?.(dots.length);
    };

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      const R = w < 640 ? 110 : 150; // straal waarbinnen stippen wegwijken
      const buckets = Array.from({ length: LEVELS }, () => []);

      for (const d of dots) {
        const [hx, hy] = d;
        // Rustige golf als "rustpositie"
        const wave = reduceMotion ? 0 : Math.sin(t * 0.9 + hx * 0.012 + hy * 0.009) * 1.6;
        const tx = hx;
        const ty = hy + wave;

        if (!reduceMotion) {
          // Wegduwen door de muis
          if (pointer.active) {
            const dx = d[2] - pointer.x;
            const dy = d[3] - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < R && dist > 0.01) {
              const f = (1 - dist / R) ** 2 * 6;
              d[4] += (dx / dist) * f;
              d[5] += (dy / dist) * f;
            }
          }
          // Veer terug naar de rustpositie, met demping
          d[4] += (tx - d[2]) * 0.06;
          d[5] += (ty - d[3]) * 0.06;
          d[4] *= 0.82;
          d[5] *= 0.82;
          d[2] += d[4];
          d[3] += d[5];
        } else {
          d[2] = tx;
          d[3] = ty;
        }

        // Intensiteit op basis van hoe ver de stip van huis is
        const off = Math.hypot(d[2] - hx, d[3] - hy);
        const level = Math.min(LEVELS - 1, Math.floor(off / 4));
        buckets[level].push(d[2], d[3], 1.2 + Math.min(off, 28) * 0.06);
      }

      for (let i = 0; i < LEVELS; i++) {
        const b = buckets[i];
        if (!b.length) continue;
        ctx.fillStyle = COLORS[i];
        ctx.beginPath();
        for (let k = 0; k < b.length; k += 3) {
          ctx.moveTo(b[k] + b[k + 2], b[k + 1]);
          ctx.arc(b[k], b[k + 1], b[k + 2], 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    const loop = (now) => {
      raf = 0;
      if (!visible) return;
      draw((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible && !reduceMotion) raf = requestAnimationFrame(loop);
    };

    const setPointer = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.active = pointer.x >= -50 && pointer.y >= -50 && pointer.x <= w + 50 && pointer.y <= h + 50;
    };
    const onPointerMove = (e) => setPointer(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const touch = e.touches[0];
      if (touch) setPointer(touch.clientX, touch.clientY);
    };
    const onLeave = () => {
      pointer.active = false;
    };

    build();
    if (reduceMotion) draw(0);
    else kick();

    const ro = new ResizeObserver(() => {
      build();
      if (reduceMotion) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(canvas);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onLeave, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart", onTouchMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
