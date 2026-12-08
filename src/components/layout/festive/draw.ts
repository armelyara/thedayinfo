// Canvas drawings for the seasonal decorations (Santa hat, sleigh team, snow on text).
type Ctx = CanvasRenderingContext2D;
type Point = { hx: number; hy: number };
type SleighPoints = Point & { tx: number; ty: number };

const INK = '#1F2A44';

// Santa hat. (cx, cy) = centre of the brim, w = brim width, tilt in radians.
export function drawHat(ctx: Ctx, cx: number, cy: number, w: number, tilt = 0): void {
  const s = w / 100;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt); ctx.scale(s, s);
  // cone, tip folded over to the right
  const g = ctx.createLinearGradient(-40, -80, 60, 0);
  g.addColorStop(0, '#EF4444'); g.addColorStop(.5, '#D32F2F'); g.addColorStop(1, '#9B1C1C');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-40, -6);
  ctx.bezierCurveTo(-38, -50, -10, -84, 26, -82);
  ctx.bezierCurveTo(50, -80, 66, -64, 66, -44);
  ctx.bezierCurveTo(66, -40, 62, -36, 58, -38);
  ctx.bezierCurveTo(56, -54, 46, -62, 36, -56);
  ctx.bezierCurveTo(30, -44, 36, -22, 40, -6);
  ctx.closePath(); ctx.fill();
  // shading on the fold
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  ctx.beginPath(); ctx.moveTo(36, -56); ctx.bezierCurveTo(46, -62, 56, -54, 58, -38); ctx.bezierCurveTo(52, -46, 44, -52, 36, -56); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-24, -18); ctx.bezierCurveTo(-22, -48, 0, -72, 26, -74); ctx.stroke();
  // pompom
  ctx.save(); ctx.shadowColor = 'rgba(60,80,120,.3)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
  const pg = ctx.createRadialGradient(59, -38, 2, 62, -35, 12);
  pg.addColorStop(0, '#FFFFFF'); pg.addColorStop(1, '#E6ECF3');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(62, -35, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // brim: soft rounded band with fur texture on top edge
  ctx.save(); ctx.shadowColor = 'rgba(60,80,120,.3)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  const bg = ctx.createLinearGradient(0, -16, 0, 8);
  bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, '#E3E9F1');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-50, -15, 100, 22, 11);
  ctx.fill(); ctx.restore();
  ctx.fillStyle = '#FFFFFF';
  for (let x = -44; x <= 44; x += 9) { ctx.beginPath(); ctx.arc(x, -14, 4.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Reindeer facing right, origin at the shoulder line. phase in [0,1) drives the gallop.
function drawReindeer(ctx: Ctx, x: number, y: number, s: number, phase: number): Point {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sw = Math.sin(phase * Math.PI * 2);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // legs (behind body first: far legs lighter)
  const leg = (hx: number, hy: number, a1: number, a2: number, l1: number, l2: number, alpha: number): void => {
    ctx.globalAlpha = alpha; ctx.lineWidth = 5.5;
    const kx = hx + Math.cos(a1) * l1, ky = hy + Math.sin(a1) * l1;
    const fx = kx + Math.cos(a2) * l2, fy = ky + Math.sin(a2) * l2;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.globalAlpha = 1;
  };
  // flying gallop: fore legs reach forward, hind legs push back; swing with phase
  leg(60, 4, 0.55 + sw * .25, 1.35 + sw * .35, 16, 15, .55);
  leg(10, 6, 2.35 - sw * .25, 1.9 - sw * .3, 16, 16, .55);
  // body
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.bezierCurveTo(4, -12, 30, -15, 54, -11);
  ctx.bezierCurveTo(62, -11, 68, -19, 74, -30);
  ctx.bezierCurveTo(78, -37, 87, -37, 93, -32);
  ctx.bezierCurveTo(98, -29, 97, -24, 91, -23);
  ctx.bezierCurveTo(85, -22, 80, -21, 76, -16);
  ctx.bezierCurveTo(72, -8, 70, -1, 66, 5);
  ctx.bezierCurveTo(58, 12, 22, 13, 8, 10);
  ctx.bezierCurveTo(1, 9, -3, 6, 0, 2);
  ctx.closePath(); ctx.fill();
  // tail
  ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(-7, -9); ctx.lineTo(-2, 2); ctx.fill();
  // ear
  ctx.beginPath(); ctx.ellipse(76, -35, 6, 2.6, -0.7, 0, Math.PI * 2); ctx.fill();
  // antlers
  ctx.lineWidth = 2.6;
  const antler = (ox: number): void => {
    ctx.beginPath(); ctx.moveTo(80 + ox, -36); ctx.quadraticCurveTo(74 + ox, -52, 84 + ox, -64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(77 + ox, -47); ctx.lineTo(69 + ox, -53); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(79 + ox, -55); ctx.lineTo(89 + ox, -58); ctx.stroke();
  };
  antler(0); ctx.globalAlpha = .6; antler(5); ctx.globalAlpha = 1;
  // near legs
  leg(62, 6, 0.35 - sw * .25, 1.2 - sw * .35, 17, 16, 1);
  leg(12, 8, 2.55 + sw * .25, 2.05 + sw * .3, 17, 17, 1);
  // harness collar (gold)
  ctx.strokeStyle = '#D4A537'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, -14); ctx.quadraticCurveTo(70, -6, 66, 2); ctx.stroke();
  ctx.restore();
  return { hx: x + 66 * s, hy: y - 6 * s }; // harness point
}

// Sleigh facing right with Santa. Returns the hands point (reins start).
function drawSleigh(ctx: Ctx, x: number, y: number, s: number): SleighPoints {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // sack
  ctx.fillStyle = '#2E5E3E';
  ctx.beginPath(); ctx.ellipse(10, -34, 14, 16, -0.3, 0, Math.PI * 2); ctx.fill();
  // Santa body (bigger, readable)
  ctx.fillStyle = '#C62828';
  ctx.beginPath(); ctx.moveTo(26, -22); ctx.bezierCurveTo(24, -56, 62, -58, 62, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(26, -30, 36, 4);
  // arm reaching forward to reins
  ctx.strokeStyle = '#C62828'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(52, -42); ctx.lineTo(70, -32); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(71, -31, 4.2, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = '#F2C9A6'; ctx.beginPath(); ctx.arc(45, -56, 9, 0, Math.PI * 2); ctx.fill();
  // beard
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.moveTo(36, -56); ctx.bezierCurveTo(36, -44, 54, -44, 55, -56); ctx.bezierCurveTo(50, -51, 41, -51, 36, -56); ctx.fill();
  // nose + eye
  ctx.fillStyle = '#E08E79'; ctx.beginPath(); ctx.arc(52, -56, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1F2A44'; ctx.beginPath(); ctx.arc(49, -60, 1.3, 0, Math.PI * 2); ctx.fill();
  // hat trailing back (left)
  ctx.fillStyle = '#C62828';
  ctx.beginPath(); ctx.moveTo(35, -62); ctx.bezierCurveTo(36, -78, 52, -78, 55, -63); ctx.lineTo(35, -62); ctx.fill();
  ctx.beginPath(); ctx.moveTo(38, -73); ctx.quadraticCurveTo(28, -78, 22, -70); ctx.lineTo(40, -68); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(21, -69, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(33, -65, 24, 5, 2.5); ctx.fill();
  // sleigh body (red with gold trim), front scroll on the right
  const g = ctx.createLinearGradient(0, -30, 0, 4);
  g.addColorStop(0, '#B71C1C'); g.addColorStop(1, '#7F1414');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-4, 2); ctx.lineTo(-6, -30); ctx.quadraticCurveTo(-4, -38, 4, -36);
  ctx.quadraticCurveTo(10, -24, 24, -22); ctx.lineTo(62, -22);
  ctx.bezierCurveTo(76, -22, 86, -30, 88, -42);
  ctx.bezierCurveTo(89, -50, 80, -52, 78, -46);
  ctx.bezierCurveTo(77, -42, 82, -40, 84, -43);
  ctx.bezierCurveTo(84, -22, 80, -6, 70, 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#D4A537'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(70, -8); ctx.stroke();
  // runner
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(8, 12); ctx.moveTo(60, 2); ctx.lineTo(58, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(84, 12); ctx.bezierCurveTo(98, 12, 102, 2, 94, -2); ctx.stroke();
  ctx.restore();
  return { hx: x + 72 * s, hy: y - 29 * s, tx: x - 10 * s, ty: y + 12 * s };
}

// Full team: sleigh at left, reindeer IN FRONT (right) pulling it.
export function drawTeam(ctx: Ctx, x: number, y: number, s: number, t: number): SleighPoints {
  const r2 = drawReindeer(ctx, x + 250 * s, y - 14 * s + Math.sin(t * 6 + 1.3) * 3 * s, s * .95, (t * 1.6 + .5) % 1);
  const r1 = drawReindeer(ctx, x + 135 * s, y - 6 * s + Math.sin(t * 6) * 3 * s, s, (t * 1.6) % 1);
  const sl = drawSleigh(ctx, x, y + 6 * s + Math.sin(t * 6 - 1) * 2 * s, s);
  // reins: hands -> reindeer 1 harness -> reindeer 2 harness
  ctx.save(); ctx.strokeStyle = '#D4A537'; ctx.lineWidth = Math.max(1, 1.6 * s); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sl.hx, sl.hy);
  ctx.quadraticCurveTo((sl.hx + r1.hx) / 2, Math.max(sl.hy, r1.hy) + 10 * s, r1.hx, r1.hy);
  ctx.quadraticCurveTo((r1.hx + r2.hx) / 2, Math.max(r1.hy, r2.hy) + 8 * s, r2.hx, r2.hy);
  ctx.stroke(); ctx.restore();
  return sl; // for trail origin
}

// Snow settled on each glyph of a word (sits on the real top of every letter).
export function drawSnowOnWord(ctx: Ctx, x: number, baseY: number, word: string, font: string, fs: number, seed: number): void {
  ctx.save(); ctx.font = font;
  const h = fs * .085;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i]; if (ch === ' ' || ch === '.') continue;
    const x0 = x + ctx.measureText(word.slice(0, i)).width;
    const m = ctx.measureText(ch), cw = m.width;
    const top = baseY - m.actualBoundingBoxAscent;
    const l = x0 + (m.actualBoundingBoxLeft ? -m.actualBoundingBoxLeft : 0) - cw * .04;
    const r = x0 + (m.actualBoundingBoxRight || cw) + cw * .04;
    const jit = ((i * 37 + seed * 11) % 5) / 5;
    const hh = h * (.8 + .45 * jit), ww = r - l;
    const g = ctx.createLinearGradient(0, top - hh, 0, top + hh * .3);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#DCE6F2');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(40,70,120,.28)'; ctx.shadowBlur = hh * .9; ctx.shadowOffsetY = hh * .25;
    ctx.beginPath();
    ctx.moveTo(l, top + hh * .25);
    ctx.bezierCurveTo(l - ww * .02, top - hh * .7, l + ww * .3, top - hh * 1.1, l + ww * .55, top - hh);
    ctx.bezierCurveTo(r - ww * .15, top - hh * .95, r + ww * .03, top - hh * .4, r, top + hh * .25);
    ctx.quadraticCurveTo(l + ww * .5, top + hh * .5, l, top + hh * .25);
    ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(160,185,215,.55)'; ctx.lineWidth = Math.max(.6, fs * .012); ctx.stroke();
  }
  ctx.restore();
}
