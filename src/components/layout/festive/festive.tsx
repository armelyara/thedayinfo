'use client';

import { useEffect, useRef } from 'react';
import { drawHat, drawSnowOnWord, drawTeam } from '@/components/layout/festive/draw';
import { fitCanvas, useFestive } from '@/components/layout/festive/season';

const LOGO_W = 546;
const LOGO_H = 457;
const HAT_PAD = 30;

// Sits inside the (relative) logo wrapper and reads the logo <img> box.
export function FestiveHat() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { season } = useFestive();

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || season !== 'noel') return;
    const draw = (): void => {
      const img = host.querySelector('img');
      if (!img) return;
      const hb = host.getBoundingClientRect();
      const ctx = fitCanvas(canvas, hb.width + HAT_PAD * 2, hb.height + HAT_PAD * 2, 3);
      if (!ctx) return;
      const r = img.getBoundingClientRect();
      const sc = Math.min(r.width / LOGO_W, r.height / LOGO_H);
      const left = r.left + (r.width - LOGO_W * sc) / 2 - hb.left + HAT_PAD;
      const top = r.top + (r.height - LOGO_H * sc) / 2 - hb.top + HAT_PAD;
      const radius = 188.5 * sc;
      drawHat(ctx, left + 272.5 * sc + radius * 0.22, top + 33 * sc + radius * 0.28, radius * 1.3, 0.25);
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [season]);

  if (season !== 'noel') return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: -HAT_PAD, top: -HAT_PAD }}
    />
  );
}

const GARLAND_H = 38;
const BULBS = ['#F68713', '#3871C2', '#50ADE6'];
const BULB_OFF = '#D5D9E0';
const BULB_OFF_EDGE = '#B8BDC7';
// Half the bulbs swap state every BLINK_S seconds (well under WCAG's 3 flashes per second).
const BLINK_S = 0.8;

function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

// Hangs under the header (absolute, top: 100%).
export function FestiveGarland() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { season, reducedMotion } = useFestive();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !season) return;
    let ctx: CanvasRenderingContext2D | null = null;
    let width = 0;
    let raf = 0;
    let phase = 0;
    const size = (): void => {
      width = canvas.parentElement?.clientWidth ?? window.innerWidth;
      ctx = fitCanvas(canvas, width, GARLAND_H);
    };
    // On a white header a lit bulb must read clearly against an unlit one: unlit is grey
    // glass, lit is the brand colour with a glow. With reduced motion every bulb stays lit.
    const draw = (): void => {
      if (!ctx) return;
      const c = ctx;
      c.clearRect(0, 0, width, GARLAND_H);
      const n = Math.max(6, Math.floor(width / 46));
      const seg = width / n;
      c.strokeStyle = '#8B93A1';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(0, 4);
      for (let i = 0; i < n; i++) c.quadraticCurveTo((i + 0.5) * seg, 20, (i + 1) * seg, 4);
      c.stroke();
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * seg;
        const y = 12; // lowest point of each swag
        const on = reducedMotion || (i + phase) % 2 === 0;
        const col = BULBS[i % BULBS.length];
        if (on) {
          const g = c.createRadialGradient(x, y + 7.5, 0, x, y + 7.5, 16);
          g.addColorStop(0, withAlpha(col, 0.75));
          g.addColorStop(0.45, withAlpha(col, 0.3));
          g.addColorStop(1, withAlpha(col, 0));
          c.fillStyle = g;
          c.beginPath();
          c.arc(x, y + 7.5, 16, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#6B7280';
        c.fillRect(x - 2.2, y - 1, 4.4, 3.5);
        c.fillStyle = on ? col : BULB_OFF;
        c.beginPath();
        c.ellipse(x, y + 7.5, 4.6, 6.4, 0, 0, Math.PI * 2);
        c.fill();
        if (!on) {
          c.strokeStyle = BULB_OFF_EDGE;
          c.lineWidth = 1;
          c.stroke();
        }
        c.fillStyle = on ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.45)';
        c.beginPath();
        c.arc(x - 1.5, y + 5.5, 1.4, 0, Math.PI * 2);
        c.fill();
      }
    };
    // Redraw only when the blink state changes, not on every animation frame.
    const loop = (now: number): void => {
      const p = Math.floor(now / 1000 / BLINK_S);
      if (p !== phase) {
        phase = p;
        draw();
      }
      raf = requestAnimationFrame(loop);
    };
    const onResize = (): void => {
      size();
      draw();
    };
    size();
    draw();
    if (!reducedMotion) raf = requestAnimationFrame(loop);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [season, reducedMotion]);

  if (!season) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-full w-full"
      style={{ height: GARLAND_H }}
    />
  );
}

const SKY_H = 260;
const FLY = 8.5;
const EVERY = 22;

type Spark = { x: number; y: number; vx: number; vy: number; l: number; r: number };

// Santa's sleigh crossing the top of the viewport every EVERY seconds.
export function FestiveSky() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { season, reducedMotion } = useFestive();
  const active = season === 'noel' && !reducedMotion;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !active) return;
    let ctx: CanvasRenderingContext2D | null = null;
    let width = 0;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let flyStart = 1.2;
    let trail: Spark[] = [];
    const size = (): void => {
      width = window.innerWidth;
      ctx = fitCanvas(canvas, width, SKY_H);
    };
    const loop = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const k = dt * 60;
      const c = ctx;
      if (c) {
        c.clearRect(0, 0, width, SKY_H);
        const p = (t - flyStart) / FLY;
        if (p > 1.35) flyStart = t + EVERY - FLY;
        const s = Math.max(0.42, Math.min(0.75, width / 1500));
        const teamW = 350 * s;
        if (p >= 0 && p <= 1) {
          const x = -teamW - 20 + (width + teamW + 40) * p;
          const y = 118 - Math.sin(p * Math.PI) * 34 + Math.sin(p * 9) * 3;
          const sl = drawTeam(c, x, y, s, t);
          for (let i = 0; i < 3; i++) {
            trail.push({
              x: sl.tx + Math.random() * 6,
              y: sl.ty + Math.random() * 4 - 2,
              vx: -0.4 - Math.random() * 0.6,
              vy: 0.2 + Math.random() * 0.5,
              l: 1,
              r: 0.8 + Math.random() * 1.6,
            });
          }
        }
        for (const q of trail) {
          q.x += q.vx * k;
          q.y += q.vy * k;
          q.l -= 0.012 * k;
          c.globalAlpha = Math.max(0, q.l);
          c.fillStyle = Math.random() < 0.15 ? '#FFF1C2' : '#E8B44A';
          c.beginPath();
          c.arc(q.x, q.y, q.r, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
        trail = trail.filter((q) => q.l > 0);
      }
      raf = requestAnimationFrame(loop);
    };
    size();
    raf = requestAnimationFrame(loop);
    window.addEventListener('resize', size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
    };
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-40"
      style={{ height: SKY_H }}
    />
  );
}

const SNOW_PAD = 30;

// Place inside a relative wrapper next to the <h1>: snow settles on the given words.
export function HeroSnow({ words }: { words: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { season } = useFestive();

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const h1 = host?.querySelector('h1');
    const node = h1?.firstChild;
    if (!canvas || !host || !h1 || !node || node.nodeType !== Node.TEXT_NODE || season !== 'noel') return;
    const draw = (): void => {
      const hb = host.getBoundingClientRect();
      const ctx = fitCanvas(canvas, hb.width + SNOW_PAD * 2, hb.height + SNOW_PAD * 2);
      if (!ctx) return;
      const cs = getComputedStyle(h1);
      const fs = parseFloat(cs.fontSize);
      const font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      const text = node.textContent ?? '';
      words.forEach((word, idx) => {
        const i = text.indexOf(word);
        if (i < 0) return;
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + word.length);
        const b = range.getClientRects()[0];
        if (!b) return;
        ctx.font = font;
        const m = ctx.measureText(word);
        const fA = m.fontBoundingBoxAscent || fs * 0.9;
        const fD = m.fontBoundingBoxDescent || fs * 0.25;
        const base = b.top + (b.height - (fA + fD)) / 2 + fA;
        drawSnowOnWord(ctx, b.left - hb.left + SNOW_PAD, base - hb.top + SNOW_PAD, word, font, fs, idx + 1);
      });
    };
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) draw();
    });
    // The hero fades/slides in (data-reveal): redraw once it has settled.
    const settle = window.setTimeout(draw, 1200);
    window.addEventListener('resize', draw);
    return () => {
      cancelled = true;
      window.clearTimeout(settle);
      window.removeEventListener('resize', draw);
    };
  }, [season, words]);

  if (season !== 'noel') return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: -SNOW_PAD, top: -SNOW_PAD }}
    />
  );
}

const PALETTE = ['#F5C451', '#FFE7A8', '#F68713', '#7CC4F0', '#FFFFFF'];

type Rocket = { x: number; y: number; vy: number; ty: number; col: string; dead?: boolean };
type Particle = { x: number; y: number; px: number; py: number; vx: number; vy: number; l: number; col: string };

export function NewYearBanner() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { season, year, reducedMotion } = useFestive();
  const active = season === 'nouvel-an';

  useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    if (!canvas || !box || !active || reducedMotion) return;
    let ctx: CanvasRenderingContext2D | null = null;
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let nextRocket = 0.3;
    let rockets: Rocket[] = [];
    let parts: Particle[] = [];
    const size = (): void => {
      w = box.clientWidth;
      h = box.clientHeight;
      ctx = fitCanvas(canvas, w, h);
    };
    const loop = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const k = dt * 60;
      const c = ctx;
      if (c) {
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = `rgba(0,0,0,${Math.min(1, 0.28 * k)})`;
        c.fillRect(0, 0, w, h);
        if (t > nextRocket) {
          nextRocket = t + 0.9 + Math.random() * 0.7;
          const left = Math.random() < 0.5;
          rockets.push({
            x: w * (left ? 0.08 + Math.random() * 0.22 : 0.7 + Math.random() * 0.22),
            y: h + 4,
            vy: -(2.6 + Math.random() * 1.2),
            ty: h * (0.22 + Math.random() * 0.25),
            col: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          });
        }
        c.globalCompositeOperation = 'lighter';
        for (const r of rockets) {
          r.y += r.vy * k;
          c.fillStyle = r.col;
          c.globalAlpha = 0.9;
          c.beginPath();
          c.arc(r.x, r.y, 1.6, 0, Math.PI * 2);
          c.fill();
          if (r.y <= r.ty) {
            r.dead = true;
            const n = 55 + Math.floor(Math.random() * 30);
            for (let i = 0; i < n; i++) {
              const a = Math.random() * Math.PI * 2;
              const sp = 0.6 + Math.random() * 2.2;
              parts.push({
                x: r.x, y: r.y, px: r.x, py: r.y,
                vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1,
                col: Math.random() < 0.25 ? '#FFF1C2' : r.col,
              });
            }
          }
        }
        rockets = rockets.filter((r) => !r.dead);
        for (const q of parts) {
          q.px = q.x;
          q.py = q.y;
          q.x += q.vx * k;
          q.y += q.vy * k;
          q.vy += 0.025 * k;
          q.vx *= Math.pow(0.985, k);
          q.vy *= Math.pow(0.985, k);
          q.l -= 0.011 * k;
          c.globalAlpha = Math.max(0, q.l) * (0.65 + 0.35 * Math.sin(t * 20 + q.x));
          c.strokeStyle = q.col;
          c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(q.px, q.py);
          c.lineTo(q.x, q.y);
          c.stroke();
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        parts = parts.filter((q) => q.l > 0);
      }
      raf = requestAnimationFrame(loop);
    };
    size();
    raf = requestAnimationFrame(loop);
    window.addEventListener('resize', size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
    };
  }, [active, reducedMotion]);

  if (!active) return null;
  return (
    <div className="festive-ny relative mx-auto mb-8 h-[150px] max-w-[640px] overflow-hidden rounded-[22px]">
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center">
        <p className="mb-1 text-base text-white/75">The Day Info vous souhaite une</p>
        <p className="text-[clamp(30px,6vw,44px)] font-bold tracking-wide text-white">
          Bonne année <span className="festive-gold">{year}</span>
        </p>
      </div>
    </div>
  );
}
