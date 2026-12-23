(() => {
'use strict';
window.SCENES = window.SCENES || {};
const TAU = Math.PI * 2;

const C = {
  PAPER: '#F8F4F0',
  OBSIDIAN: '#141518',
  INK: '#18191B',
  MUTED: '#655C5D',
  IVORY: '#F4EFE6',
  LIGHT_MUTED: '#9BA3B4',
  COBALT: '#2472C1',
  COBALT_TINT: '#E8F1FB',
  CRIMSON: '#D93829',
  CRIMSON_TINT: '#FDECEB',
  EMERALD: '#168A5B',
  EMERALD_TINT: '#E4F6EE',
  GOLD: '#F2C14E',
  AMBER: '#C98212',
  GOLD_TINT: '#FEF6DF',
  CARD_LIGHT: '#FFFFFF',
  CARD_DARK: '#1C2029',
  BORDER_LIGHT: '#DDD6C9',
  BORDER_DARK: '#313746',
};

const F = {
  SANS: '"Noto Sans CJK SC", "Noto Sans SC", "DejaVu Sans", sans-serif',
  SERIF: '"Noto Serif CJK SC", "Noto Serif SC", "DejaVu Serif", serif',
  MONO: '"DejaVu Sans Mono", monospace',
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutBack = (t) => {
  const u = clamp01(t) - 1;
  return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
};
const easeInOutCubic = (t) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
};
const rawP = (t, cueTime, dur = 0.55) => clamp01((t - cueTime) / Math.max(0.001, dur));
const cueP = (t, cueTime, dur = 0.55) => easeOutCubic(rawP(t, cueTime, dur));
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
const cueAt = (beat, key, fallbackOffset = 0) => {
  const v = beat && beat.cues && beat.cues[key];
  return typeof v === 'number' ? v : (beat ? beat.start + fallbackOffset : fallbackOffset);
};

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCard(ctx, x, y, w, h, opts = {}) {
  const {
    dark = false,
    r = 14,
    accent = null,
    accentSide = 'left',
    accentSize = 7,
    fill = null,
    border = null,
    borderWidth = 1.6,
    shadow = true,
    alpha = 1,
  } = opts;
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);
  if (shadow) {
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.48)' : 'rgba(56,42,26,0.14)';
    ctx.shadowBlur = dark ? 26 : 22;
    ctx.shadowOffsetY = 8;
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill || (dark ? C.CARD_DARK : C.CARD_LIGHT);
    ctx.fill();
    ctx.restore();
  } else {
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill || (dark ? C.CARD_DARK : C.CARD_LIGHT);
    ctx.fill();
  }
  if (accent) {
    ctx.save();
    roundRect(ctx, x, y, w, h, r);
    ctx.clip();
    ctx.fillStyle = accent;
    if (accentSide === 'top') ctx.fillRect(x, y, w, accentSize);
    else if (accentSide === 'bottom') ctx.fillRect(x, y + h - accentSize, w, accentSize);
    else if (accentSide === 'right') ctx.fillRect(x + w - accentSize, y, accentSize, h);
    else ctx.fillRect(x, y, accentSize, h);
    ctx.restore();
  }
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = border || (dark ? C.BORDER_DARK : C.BORDER_LIGHT);
  ctx.lineWidth = borderWidth;
  ctx.stroke();
  ctx.restore();
}

function drawSelectionBox(ctx, x, y, w, h, p, color = C.COBALT) {
  if (p <= 0.001) return;
  const expand = (1 - easeOutCubic(p)) * 12;
  const rx = x - expand, ry = y - expand, rw = w + expand * 2, rh = h + expand * 2;
  ctx.save();
  ctx.globalAlpha *= clamp01(p * 1.6);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(rx, ry, rw, rh);
  const hs = 12 * easeOutBack(clamp01(p));
  const corners = [
    [rx, ry],
    [rx + rw, ry],
    [rx, ry + rh],
    [rx + rw, ry + rh],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - hs / 2, cy - hs / 2, hs, hs);
  }
  ctx.restore();
}

function drawHighlightSweep(ctx, x, y, w, h, p, color = 'rgba(242,193,78,0.46)') {
  if (p <= 0.001) return;
  const sw = w * easeOutCubic(p);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x + sw, y);
  ctx.lineTo(Math.max(x, x + sw - 4), y + h);
  ctx.lineTo(x + 2, y + h - 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBadge(ctx, x, y, text, bg, fg = '#FFFFFF', fontSize = 18, padX = 16) {
  ctx.save();
  ctx.font = `700 ${fontSize}px ${F.SANS}`;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  const h = fontSize * 1.85;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return w;
}

function drawArrow(ctx, x1, y1, x2, y2, color, width = 3.5, p = 1, headSize = 13) {
  if (p <= 0.001) return;
  const k = clamp01(p);
  const ex = lerp(x1, x2, k);
  const ey = lerp(y1, y2, k);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  const hs = headSize * clamp01(k * 2.5);
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - hs * Math.cos(ang - 0.45), ey - hs * Math.sin(ang - 0.45));
  ctx.lineTo(ex - hs * Math.cos(ang + 0.45), ey - hs * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCurvedArrow(ctx, x1, y1, cx, cy, x2, y2, color, width = 3.5, p = 1, headSize = 13, dash = []) {
  if (p <= 0.001) return;
  const steps = 40;
  const maxStep = Math.max(1, Math.floor(steps * clamp01(p)));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let px = x1, py = y1, lx = x1, ly = y1;
  for (let i = 0; i <= maxStep; i++) {
    const u = (i / steps);
    const inv = 1 - u;
    const bx = inv * inv * x1 + 2 * inv * u * cx + u * u * x2;
    const by = inv * inv * y1 + 2 * inv * u * cy + u * u * y2;
    if (i === 0) ctx.moveTo(bx, by);
    else ctx.lineTo(bx, by);
    lx = px; ly = py;
    px = bx; py = by;
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const ang = Math.atan2(py - ly, px - lx);
  const hs = headSize * clamp01(p * 2);
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px - hs * Math.cos(ang - 0.45), py - hs * Math.sin(ang - 0.45));
  ctx.lineTo(px - hs * Math.cos(ang + 0.45), py - hs * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCheckIcon(ctx, cx, cy, r, color = C.EMERALD, p = 1) {
  if (p <= 0.001) return;
  const s = easeOutBack(clamp01(p));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, r * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.44, 0.02 * r);
  ctx.lineTo(-r * 0.12, r * 0.36);
  ctx.lineTo(r * 0.48, -r * 0.34);
  ctx.stroke();
  ctx.restore();
}

function drawCrossIcon(ctx, cx, cy, r, color = C.CRIMSON, p = 1) {
  if (p <= 0.001) return;
  const s = easeOutBack(clamp01(p));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, r * 0.22);
  ctx.lineCap = 'round';
  const d = r * 0.38;
  ctx.beginPath();
  ctx.moveTo(-d, -d); ctx.lineTo(d, d);
  ctx.moveTo(d, -d); ctx.lineTo(-d, d);
  ctx.stroke();
  ctx.restore();
}

function drawBoltIcon(ctx, cx, cy, size, color = C.CRIMSON) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size;
  ctx.beginPath();
  ctx.moveTo(s * 0.14, -s * 0.56);
  ctx.lineTo(-s * 0.36, s * 0.06);
  ctx.lineTo(s * 0.02, s * 0.06);
  ctx.lineTo(-s * 0.14, s * 0.56);
  ctx.lineTo(s * 0.38, -s * 0.08);
  ctx.lineTo(0, -s * 0.08);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawLockIcon(ctx, cx, cy, r, color = C.EMERALD) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.2, r * 0.22);
  ctx.beginPath();
  ctx.arc(0, -r * 0.22, r * 0.42, Math.PI, 0);
  ctx.stroke();
  roundRect(ctx, -r * 0.62, -r * 0.2, r * 1.24, r * 0.96, r * 0.22);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, r * 0.22, r * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawWarnIcon(ctx, cx, cy, r, color = C.CRIMSON) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.96, r * 0.76);
  ctx.lineTo(-r * 0.96, r * 0.76);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.4, r * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.34);
  ctx.lineTo(0, r * 0.22);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, r * 0.48, Math.max(2, r * 0.11), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawLensIcon(ctx, cx, cy, r, color = C.COBALT) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, r * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.16, -r * 0.16, r * 0.64, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r * 0.30, r * 0.30);
  ctx.lineTo(r * 0.88, r * 0.88);
  ctx.stroke();
  ctx.restore();
}

function drawText(ctx, text, x, y, opts = {}) {
  const {
    size = 22,
    weight = 600,
    font = F.SANS,
    color = C.INK,
    align = 'left',
    baseline = 'middle',
    maxWidth = null,
  } = opts;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
  ctx.restore();
}

function drawWrappedText(ctx, text, x, y, maxW, lineH, opts = {}) {
  const { size = 20, weight = 500, font = F.SANS, color = C.INK, align = 'left' } = opts;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  const chars = Array.from(text);
  let line = '';
  let cy = y;
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxW && line.length > 0) {
      ctx.fillText(line, x, cy);
      line = ch;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  ctx.restore();
  return cy + lineH;
}

window.V = {
  C, F, TAU,
  clamp01, lerp, easeOutCubic, easeOutBack, easeInOutCubic, rawP, cueP, hash, cueAt,
  roundRect, drawCard, drawSelectionBox, drawHighlightSweep, drawBadge,
  drawArrow, drawCurvedArrow, drawCheckIcon, drawCrossIcon, drawBoltIcon,
  drawLockIcon, drawWarnIcon, drawLensIcon, drawText, drawWrappedText,
};

// =========================================================================
// ACT 1 — SCENE 00: hook_derail [0.60 – 11.04]
// Cues: card(0.6), burst(2.197), run(5.043), leap(7.76), wrong(9.941)
// =========================================================================
window.SCENES.hook_derail = function (ctx, W, H, beat, t, localT, localP) {
  const pCard = cueP(t, cueAt(beat, 'card', 0), 0.6);
  const pBurst = cueP(t, cueAt(beat, 'burst', 1.6), 0.9);
  const pRun = cueP(t, cueAt(beat, 'run', 4.4), 1.4);
  const pLeap = cueP(t, cueAt(beat, 'leap', 7.1), 1.0);
  const pWrong = cueP(t, cueAt(beat, 'wrong', 9.3), 0.6);

  // Subtle crimson vignette aura when burst occurs
  if (pBurst > 0) {
    const grad = ctx.createRadialGradient(W * 0.5, 290, 40, W * 0.5, 290, 680);
    grad.addColorStop(0, `rgba(217, 56, 41, ${0.24 * pBurst})`);
    grad.addColorStop(1, 'rgba(20, 21, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Tangled glowing storm threads exploding outward from center problem card
  const cx = W * 0.5, cy = 275;
  if (pBurst > 0) {
    ctx.save();
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * TAU + hash(i * 3.1) * 0.35;
      const reach = lerp(190, 690, hash(i * 7.3)) * pBurst;
      const sway = Math.sin(t * 2.4 + i * 1.3) * 32 * pBurst;
      const ex = cx + Math.cos(ang) * reach;
      const ey = cy + Math.sin(ang) * reach * 0.42;
      const c1x = cx + Math.cos(ang + 0.55) * reach * 0.45 + sway;
      const c1y = cy + Math.sin(ang - 0.65) * reach * 0.34;
      const c2x = cx + Math.cos(ang - 0.45) * reach * 0.78;
      const c2y = cy + Math.sin(ang + 0.5) * reach * 0.40 - sway;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.strokeStyle = i % 3 === 0 ? `rgba(242,193,78,${0.55 * pBurst})` : `rgba(217,56,41,${0.62 * pBurst})`;
      ctx.lineWidth = 1.8 + hash(i) * 2.2;
      ctx.stroke();
      // Fragment dots on tips
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2, 0, TAU);
      ctx.fillStyle = i % 3 === 0 ? C.GOLD : C.CRIMSON;
      ctx.fill();
    }
    ctx.restore();
  }

  // Center luminous problem card — cracks & fractures on burst
  const cardW = 540, cardH = 210;
  const cardX = cx - cardW / 2, cardY = cy - cardH / 2;
  ctx.save();
  const scale = lerp(0.88, 1, easeOutBack(pCard));
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  drawCard(ctx, cardX, cardY, cardW, cardH, {
    dark: true,
    accent: pBurst > 0.2 ? C.CRIMSON : C.COBALT,
    accentSide: 'top',
    border: pBurst > 0.2 ? 'rgba(217,56,41,0.75)' : 'rgba(124,200,255,0.45)',
    borderWidth: 2,
    alpha: pCard,
  });
  drawBadge(ctx, cardX + 28, cardY + 26, 'COMPLEX PROBLEM', pBurst > 0.3 ? C.CRIMSON : C.COBALT, '#FFFFFF', 14, 12);
  drawText(ctx, '一道多条件复杂逻辑题', cx, cardY + 108, {
    size: 34, weight: 800, font: F.SERIF, color: C.IVORY, align: 'center',
  });
  drawText(ctx, '条件 A · 隐藏边界 B · 多步约束 C → 求最终结论', cx, cardY + 160, {
    size: 18, weight: 500, color: C.LIGHT_MUTED, align: 'center',
  });

  // Fracture crack lines over the card when burst triggers
  if (pBurst > 0.05) {
    ctx.save();
    ctx.strokeStyle = C.CRIMSON;
    ctx.lineWidth = 3;
    ctx.shadowColor = C.CRIMSON;
    ctx.shadowBlur = 12;
    const cracks = [
      [[cx - 20, cardY], [cx + 8, cy - 20], [cx - 35, cy + 30], [cx + 25, cardY + cardH]],
      [[cardX + 120, cardY + cardH], [cx - 50, cy + 12], [cardX + cardW - 60, cardY + 45]],
    ];
    for (const pts of cracks) {
      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        const kx = lerp(cx, px, pBurst);
        const ky = lerp(cy, py, pBurst);
        if (idx === 0) ctx.moveTo(kx, ky);
        else ctx.lineTo(kx, ky);
      });
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Lower 10-step reasoning rail (S1 .. S10)
  const railY = 635;
  const xStart = 120, xEnd = W - 120;
  const stepGap = (xEnd - xStart) / 9;

  // Rail base track
  ctx.save();
  ctx.globalAlpha = clamp01(pCard * 1.2);
  ctx.strokeStyle = 'rgba(244,239,230,0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(xStart, railY);
  ctx.lineTo(xEnd, railY);
  ctx.stroke();

  for (let i = 0; i < 10; i++) {
    const nx = xStart + i * stepGap;
    const isFirst = i === 0;
    const isLast = i === 9;
    const skipped = i > 0 && i < 9 && pLeap > 0.25;
    const r = (isFirst || isLast) ? 24 : 16;

    ctx.beginPath();
    ctx.arc(nx, railY, r, 0, TAU);
    if (isFirst && pWrong > 0.1) ctx.fillStyle = C.CRIMSON;
    else if (isLast && pLeap > 0.75) ctx.fillStyle = C.GOLD;
    else ctx.fillStyle = '#232733';
    ctx.fill();

    ctx.lineWidth = (isFirst || isLast) ? 3 : 2;
    ctx.strokeStyle = isFirst && pWrong > 0.1 ? '#FF7A6B'
      : (isLast && pLeap > 0.75 ? '#FFE08A'
        : (skipped ? 'rgba(244,239,230,0.16)' : 'rgba(244,239,230,0.45)'));
    ctx.stroke();

    drawText(ctx, `S${i + 1}`, nx, railY, {
      size: (isFirst || isLast) ? 17 : 14,
      weight: 700,
      font: F.MONO,
      color: (isLast && pLeap > 0.75) ? C.OBSIDIAN : (skipped ? 'rgba(244,239,230,0.28)' : C.IVORY),
      align: 'center',
    });
  }

  // Unverified dash off Step 1 (cues.run)
  if (pRun > 0 && pLeap < 0.05) {
    const rx = lerp(xStart, xStart + stepGap * 3.2, pRun);
    drawArrow(ctx, xStart + 28, railY, rx, railY, C.GOLD, 5, 1, 14);
    drawText(ctx, '未核对条件直接开跑...', xStart + stepGap * 1.6, railY - 40, {
      size: 19, weight: 700, color: C.GOLD, align: 'center',
    });
  }

  // Giant leaping crimson arc vaulting S2..S9 straight to S10 (cues.leap)
  if (pLeap > 0) {
    drawCurvedArrow(ctx, xStart + 22, railY - 22, W * 0.5, railY - 195, xEnd - 22, railY - 24, C.CRIMSON, 5, pLeap, 16, [12, 8]);
    if (pLeap > 0.45) {
      drawBadge(ctx, W * 0.5 - 150, railY - 142, '跳过中间验证 · 直冲第 10 步', C.CRIMSON, '#FFFFFF', 18, 18);
    }
  }

  // Flashing error callout snapping back onto Step 1 (cues.wrong)
  if (pWrong > 0) {
    const pulse = 1 + 0.14 * Math.sin(t * 10);
    ctx.beginPath();
    ctx.arc(xStart, railY, 34 * pulse, 0, TAU);
    ctx.strokeStyle = `rgba(217,56,41,${0.85 * pWrong})`;
    ctx.lineWidth = 4;
    ctx.stroke();
    drawCrossIcon(ctx, xStart, railY, 24, C.CRIMSON, pWrong);
    drawCard(ctx, xStart - 30, railY + 42, 430, 74, {
      dark: true, accent: C.CRIMSON, border: C.CRIMSON, alpha: pWrong,
    });
    drawWarnIcon(ctx, xStart + 8, railY + 79, 17, C.CRIMSON);
    drawText(ctx, '根源错误：第 1 步条件就没看清！', xStart + 38, railY + 79, {
      size: 21, weight: 700, color: '#FF9A90',
    });
  }
  ctx.restore();
};

// =========================================================================
// ACT 1 — SCENE 01: hook_promise [11.49 – 19.40]
// Cues: name(12.717), tame(14.286), gate1(16.417), gate2(17.488), gate3(18.445)
// =========================================================================
window.SCENES.hook_promise = function (ctx, W, H, beat, t, localT, localP, dark) {
  const pName = cueP(t, cueAt(beat, 'name', 1.2), 0.65);
  const pTame = cueP(t, cueAt(beat, 'tame', 2.8), 1.15);
  const pG1 = cueP(t, cueAt(beat, 'gate1', 4.9), 0.55);
  const pG2 = cueP(t, cueAt(beat, 'gate2', 6.0), 0.55);
  const pG3 = cueP(t, cueAt(beat, 'gate3', 6.95), 0.55);

  const sweepX = lerp(-60, W + 60, pTame);

  // Left (untamed) chaotic storm collapsing as drafting sweep moves across
  if (pTame < 0.99) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.max(0, sweepX), 0, W, H);
    ctx.clip();
    const cx = W * 0.5, cy = 330;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + t * 0.45;
      const r1 = 160 + hash(i) * 280;
      const r2 = 280 + hash(i + 40) * 340;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 35);
      ctx.quadraticCurveTo(
        cx + Math.cos(a + 0.8) * r1, cy + Math.sin(a - 0.5) * r1 * 0.55,
        cx + Math.cos(a + 1.5) * r2, cy + Math.sin(a + 0.9) * r2 * 0.42
      );
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(217,56,41,0.52)' : 'rgba(242,193,78,0.42)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hero title banner: "雷霆大思考" -> lifts cleanly to top header strip when tamed
  const heroY = lerp(330, 118, pTame);
  const heroScale = lerp(1, 0.58, pTame);
  ctx.save();
  ctx.translate(W * 0.5, heroY);
  ctx.scale(heroScale, heroScale);
  drawBoltIcon(ctx, -310, 0, 56, C.CRIMSON);
  drawBoltIcon(ctx, 310, 0, 56, C.GOLD);
  const titleColor = dark > 0.5 ? C.IVORY : C.INK;
  drawText(ctx, '雷 霆 大 思 考', 0, -4, {
    size: 86, weight: 900, font: F.SERIF, color: titleColor, align: 'center',
  });
  if (pTame < 0.7) {
    drawText(ctx, 'UNCONTROLLED OVERTHINKING · 失控的脑内风暴', 0, 68, {
      size: 24, weight: 600, font: F.MONO, color: C.GOLD, align: 'center',
    });
  } else {
    drawHighlightSweep(ctx, -290, -14, 580, 26, clamp01((pTame - 0.5) * 2), 'rgba(217,56,41,0.22)');
    drawText(ctx, '驯服失控推理，只需要建立三道工程闸门', 0, 74, {
      size: 32, weight: 700, color: C.MUTED, align: 'center',
    });
  }
  ctx.restore();

  // Drafting sweep vertical bar
  if (pTame > 0.02 && pTame < 0.98) {
    ctx.save();
    ctx.strokeStyle = C.COBALT;
    ctx.lineWidth = 5;
    ctx.shadowColor = C.COBALT;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(sweepX, 24);
    ctx.lineTo(sweepX, H - 24);
    ctx.stroke();
    ctx.restore();
  }

  // Three Vox-style Editorial Gate Cards snapping in cleanly
  const gates = [
    { p: pG1, num: '01', title: '看清已知', sub: '先扫问题目标 · 建立三栏账本', tag: 'READ & LOCK', color: C.COBALT, tint: C.COBALT_TINT, icon: 'lens' },
    { p: pG2, num: '02', title: '步步落地', sub: 'Agent 里程碑 · 熔断雷霆大思考', tag: 'ATOMIC STEPS', color: C.EMERALD, tint: C.EMERALD_TINT, icon: 'lock' },
    { p: pG3, num: '03', title: '当场抓错', sub: '量纲 · 极值 · 反例 · 独立回代', tag: 'IN-FLIGHT PROBE', color: C.CRIMSON, tint: C.CRIMSON_TINT, icon: 'warn' },
  ];

  const cardW = 516, cardH = 440, gap = 46;
  const startX = (W - (cardW * 3 + gap * 2)) / 2;
  const baseY = 268;

  gates.forEach((g, idx) => {
    if (g.p <= 0.001) return;
    const x = startX + idx * (cardW + gap);
    const y = baseY + (1 - g.p) * 55;
    drawCard(ctx, x, y, cardW, cardH, {
      dark: false, r: 18, accent: g.color, accentSide: 'top', accentSize: 10, alpha: g.p,
    });
    // Giant editorial watermark number
    drawText(ctx, g.num, x + 36, y + 76, {
      size: 62, weight: 900, font: F.MONO, color: g.color,
    });
    // Vector icon badge on top right
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + cardW - 60, y + 74, 34, 0, TAU);
    ctx.fillStyle = g.tint;
    ctx.fill();
    if (g.icon === 'lens') drawLensIcon(ctx, x + cardW - 60, y + 74, 19, g.color);
    else if (g.icon === 'lock') drawLockIcon(ctx, x + cardW - 60, y + 74, 18, g.color);
    else drawWarnIcon(ctx, x + cardW - 60, y + 74, 18, g.color);
    ctx.restore();

    drawText(ctx, g.title, x + 36, y + 184, {
      size: 46, weight: 800, font: F.SERIF, color: C.INK,
    });
    drawHighlightSweep(ctx, x + 36, y + 216, 210, 12, g.p, g.tint);
    drawWrappedText(ctx, g.sub, x + 36, y + 252, cardW - 72, 38, {
      size: 24, weight: 600, color: C.MUTED,
    });
    drawBadge(ctx, x + 36, y + cardH - 72, g.tag, g.tint, g.color, 16, 16);

    if (idx < 2 && gates[idx + 1].p > 0.1) {
      drawArrow(ctx, x + cardW + 8, baseY + cardH / 2, x + cardW + gap - 8, baseY + cardH / 2, C.INK, 4, gates[idx + 1].p, 13);
    }
  });
};
})();
