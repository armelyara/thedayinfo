'use client';

import { useEffect, useState } from 'react';

export type Season = 'noel' | 'nouvel-an';

export type FestiveState = {
  season: Season | null;
  year: number;
  reducedMotion: boolean;
};

// Noël: 1–30 December. Nouvel an: 31 December – 6 January. Visitor's local date.
export function getSeason(d: Date): Season | null {
  const month = d.getMonth();
  const day = d.getDate();
  if (month === 11 && day <= 30) return 'noel';
  if ((month === 11 && day === 31) || (month === 0 && day <= 6)) return 'nouvel-an';
  return null;
}

function newYearOf(d: Date): number {
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
}

// Resolved after mount only: the server cannot know the visitor's date, and rendering
// nothing on the first pass keeps hydration consistent.
// `?fetes=noel|nouvel-an` previews a season outside its dates.
export function useFestive(): FestiveState {
  const [state, setState] = useState<FestiveState>({ season: null, year: 0, reducedMotion: true });

  useEffect(() => {
    const now = new Date();
    const forced = new URLSearchParams(window.location.search).get('fetes');
    const season = forced === 'noel' || forced === 'nouvel-an' ? forced : getSeason(now);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState({ season, year: newYearOf(now), reducedMotion });
  }, []);

  return state;
}

export function fitCanvas(canvas: HTMLCanvasElement, w: number, h: number, maxDpr = 2): CanvasRenderingContext2D | null {
  const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
