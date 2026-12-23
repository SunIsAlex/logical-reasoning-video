(() => {
'use strict';
const V = window.V;
const { C, F, TAU, clamp01, lerp, easeOutCubic, easeOutBack, cueP, hash, cueAt } = V;

// =========================================================================
// ACT 3 — SCENE 07: thunder_think [87.61 – 100.70] (dark obsidian)
// Cues: task(89.12), branch(90.249), power(92.711), count(94.943), overflow(97.774), zero(99.739)
// =========================================================================
window.SCENES.thunder_think = function (ctx, W, H, beat, t) {
  const pTask = cueP(t, cueAt(beat, 'task', 1.5), 0.55);
  const pBranch = cueP(t, cueAt(beat, 'branch', 2.6), 1.4);
  const pPower = cueP(t, cueAt(beat, 'power', 5.1), 1.0);
  const pCount = cueP(t, cueAt(beat, 'count', 7.3), 1.5);
  const pOver = cueP(t, cueAt(beat, 'overflow', 10.1), 0.7);
  const pZero = cueP(t, cueAt(beat, 'zero', 12.1), 0.55);

  // Left + Center: Exponential 3^n Branching Tree
  const treeX = 48, treeY = 46, treeW = 1120, treeH = 714;
  V.drawCard(ctx, treeX, treeY, treeW, treeH, { dark: true, accent: C.CRIMSON, accentSide: 'top' });
  V.drawBadge(ctx, treeX + 28, treeY + 28, 'PREMATURE BRANCH EXPLOSION · 雷霆大思考', C.CRIMSON, '#FFFFFF', 15, 14);

  const rootX = treeX + treeW * 0.5, rootY = treeY + 116;
  const levels = [
    { count: 1, y: rootY, r: 18, p: pTask },
    { count: 3, y: rootY + 112, r: 13, p: clamp01(pBranch * 2.2) },
    { count: 9, y: rootY + 228, r: 8.5, p: clamp01((pBranch - 0.35) * 2.2) },
    { count: 27, y: rootY + 344, r: 5.5, p: pPower },
    { count: 81, y: rootY + 462, r: 3.2, p: clamp01(pCount * 1.4) },
  ];

  const getPos = (lvlIdx, nodeIdx) => {
    const cnt = levels[lvlIdx].count;
    const span = lvlIdx === 0 ? 0 : (treeW - 120);
    const x = cnt === 1 ? rootX : (treeX + 60 + (nodeIdx + 0.5) * (span / cnt));
    return [x, levels[lvlIdx].y];
  };

  // Draw edges level by level
  for (let l = 1; l < levels.length; l++) {
    const lp = levels[l].p;
    if (lp <= 0.01) continue;
    const cnt = levels[l].count;
    ctx.save();
    ctx.strokeStyle = l >= 3 ? `rgba(217,56,41,${0.55 * lp})` : `rgba(242,193,78,${0.65 * lp})`;
    ctx.lineWidth = l >= 4 ? 1.0 : (l === 3 ? 1.5 : 2.5);
    for (let i = 0; i < cnt; i++) {
      const parentIdx = Math.floor(i / 3);
      const [px, py] = getPos(l - 1, parentIdx);
      const [cx, cy] = getPos(l, i);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lerp(px, cx, lp), lerp(py, cy, lp));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw nodes
  for (let l = 0; l < levels.length; l++) {
    const lv = levels[l];
    if (lv.p <= 0.01) continue;
    for (let i = 0; i < lv.count; i++) {
      const [nx, ny] = getPos(l, i);
      ctx.beginPath();
      ctx.arc(nx, ny, lv.r * lv.p, 0, TAU);
      ctx.fillStyle = l === 0 ? C.COBALT : (l >= 3 ? C.CRIMSON : C.GOLD);
      ctx.fill();
    }
  }
  V.drawText(ctx, '起点', rootX, rootY, { size: 13, weight: 800, color: '#FFFFFF', align: 'center' });

  // Live exponential formula & branch counter bar at bottom of tree card
  const expVal = Math.round(Math.pow(3, lerp(1, 8, pCount)));
  const nStep = Math.max(1, Math.min(8, Math.round(lerp(1, 8, pCount))));
  V.drawCard(ctx, treeX + 34, treeY + treeH - 108, treeW - 68, 82, {
    dark: true, fill: '#12151C', border: pCount > 0.4 ? C.CRIMSON : C.BORDER_DARK, shadow: false,
  });
  V.drawText(ctx, `每步 3 种可能  →  第 ${nStep} 步分支数 = 3^${nStep}`, treeX + 64, treeY + treeH - 67, {
    size: 24, weight: 700, font: F.MONO, color: C.IVORY,
  });
  V.drawText(ctx, `${expVal.toLocaleString()} 条`, treeX + treeW - 64, treeY + treeH - 67, {
    size: 40, weight: 900, font: F.MONO, color: pCount > 0.5 ? C.CRIMSON : C.GOLD, align: 'right',
  });

  // Right: Working Memory RAM Gauge + Output=0 Card
  const rx = 1210, rw = 518;
  // Gauge card
  V.drawCard(ctx, rx, 46, rw, 444, {
    dark: true, accent: pOver > 0.2 ? C.CRIMSON : C.GOLD, accentSide: 'top',
    border: pOver > 0.2 ? C.CRIMSON : C.BORDER_DARK, borderWidth: pOver > 0.2 ? 2.5 : 1.6,
  });
  V.drawText(ctx, '大脑工作记忆负荷', rx + 32, 96, { size: 26, weight: 800, font: F.SERIF, color: C.IVORY });
  V.drawText(ctx, 'HUMAN WORKING MEMORY (~4 CHUNKS)', rx + 32, 130, { size: 14, weight: 600, font: F.MONO, color: C.LIGHT_MUTED });

  const fillPct = clamp01(0.18 + pBranch * 0.25 + pPower * 0.28 + pCount * 0.35 + pOver * 0.25);
  const barX = rx + 42, barY = 176, barW = rw - 84, barH = 186;
  V.roundRect(ctx, barX, barY, barW, barH, 12);
  ctx.fillStyle = '#11131A';
  ctx.fill();
  ctx.strokeStyle = C.BORDER_DARK;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal segmented load fill
  const segs = 16;
  const activeSegs = Math.round(fillPct * segs);
  const segW = (barW - 24 - (segs - 1) * 6) / segs;
  for (let s = 0; s < segs; s++) {
    const sx = barX + 12 + s * (segW + 6);
    const active = s < activeSegs;
    let col = '#252A36';
    if (active) col = s < 6 ? C.EMERALD : (s < 11 ? C.GOLD : C.CRIMSON);
    V.roundRect(ctx, sx, barY + 18, segW, barH - 36, 4);
    ctx.fillStyle = col;
    ctx.fill();
  }

  if (pOver > 0.05) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 12);
    ctx.save();
    ctx.globalAlpha = pOver * pulse;
    V.drawWarnIcon(ctx, rx + 58, 418, 22, C.CRIMSON);
    V.drawText(ctx, 'MEMORY OVERFLOW · 认知溢出！', rx + 94, 418, {
      size: 24, weight: 900, font: F.MONO, color: '#FF7D70',
    });
    ctx.restore();
  } else {
    V.drawText(ctx, `负荷：${Math.round(fillPct * 100)}%`, rx + 42, 418, {
      size: 24, weight: 800, font: F.MONO, color: C.GOLD,
    });
  }

  // Output = 0 Card
  V.drawCard(ctx, rx, 522, rw, 238, {
    dark: true, accent: C.CRIMSON, accentSide: 'left', alpha: Math.max(0.35, pZero),
  });
  V.drawText(ctx, '实际落地有效产出', rx + 34, 568, { size: 22, weight: 700, color: C.LIGHT_MUTED });
  V.drawText(ctx, '0', rx + 36, 658, { size: 96, weight: 900, font: F.MONO, color: C.CRIMSON });
  V.drawText(ctx, '想得飞快', rx + 148, 636, { size: 30, weight: 800, color: C.IVORY });
  V.drawText(ctx, '原地空转 · 产出为零', rx + 148, 682, { size: 22, weight: 600, color: '#FF8A7E' });
};

// =========================================================================
// ACT 3 — SCENE 08: agent_protocol [101.15 – 120.09] (paper)
// Cues: enter(101.15), dag(104.853), artifact(105.555), state(108.246), loop(112.072), breaker(115.95), verify(117.748)
// =========================================================================
window.SCENES.agent_protocol = function (ctx, W, H, beat, t) {
  const pEnter = cueP(t, cueAt(beat, 'enter', 0), 0.55);
  const pDag = cueP(t, cueAt(beat, 'dag', 3.7), 0.85);
  const pArt = cueP(t, cueAt(beat, 'artifact', 4.4), 0.75);
  const pState = cueP(t, cueAt(beat, 'state', 7.1), 0.65);
  const pLoop = cueP(t, cueAt(beat, 'loop', 10.9), 0.7);
  const pBreak = cueP(t, cueAt(beat, 'breaker', 14.8), 0.75);
  const pVer = cueP(t, cueAt(beat, 'verify', 16.6), 0.55);

  // Upper Band: 4-Node Agent Milestone DAG + Locked Artifact Cards
  const topY = 40;
  V.drawCard(ctx, 48, topY, W - 96, 368, { accent: C.COBALT, accentSide: 'top', alpha: pEnter });
  V.drawBadge(ctx, 80, topY + 24, 'STEP 01 & 02 · 里程碑拆解 + 外置状态卡', C.COBALT_TINT, C.COBALT, 16, 14);

  const nodes = [
    { id: 'M1', name: '锁定范围', art: '证据清单卡', col: C.COBALT },
    { id: 'M2', name: '隔离变量', art: '定位快照卡', col: C.COBALT },
    { id: 'M3', name: '最小验证', art: '复现结果卡', col: C.EMERALD },
    { id: 'M4', name: '闭环确认', art: '验收指标卡', col: C.EMERALD },
  ];
  const nw = 330, ngap = 86, nStart = 96;
  nodes.forEach((n, idx) => {
    const np = clamp01(pDag * 1.45 - idx * 0.14);
    const nx = nStart + idx * (nw + ngap);
    const ny = topY + 86;
    if (np <= 0.01) return;

    // Milestone Node Box
    V.drawCard(ctx, nx, ny, nw, 84, {
      fill: idx < 2 ? C.COBALT_TINT : C.EMERALD_TINT,
      border: n.col, borderWidth: 2.2, shadow: false, alpha: np,
    });
    V.drawBadge(ctx, nx + 16, ny + 22, n.id, n.col, '#FFFFFF', 17, 14);
    V.drawText(ctx, n.name, nx + 98, ny + 42, { size: 26, weight: 800, color: C.INK });
    V.drawCheckIcon(ctx, nx + nw - 34, ny + 42, 16, C.EMERALD, pArt);

    // Arrow to next node
    if (idx < 3) {
      V.drawArrow(ctx, nx + nw + 10, ny + 42, nx + nw + ngap - 10, ny + 42, C.INK, 3.5, np, 12);
    }

    // Hanging Externalized State Card (Artifact)
    if (pArt > 0.01) {
      const ap = clamp01(pArt * 1.4 - idx * 0.12);
      V.drawArrow(ctx, nx + nw / 2, ny + 86, nx + nw / 2, ny + 128, C.EMERALD, 2.5, ap, 9);
      V.drawCard(ctx, nx + 18, ny + 132, nw - 36, 98, {
        fill: '#FFFFFF', border: C.EMERALD, borderWidth: 2, shadow: false, alpha: ap,
      });
      V.drawLockIcon(ctx, nx + 54, ny + 181, 16, C.EMERALD);
      V.drawText(ctx, n.art, nx + 84, ny + 166, { size: 22, weight: 800, color: C.INK });
      V.drawText(ctx, '落盘锁定 · 无需脑记', nx + 84, ny + 200, { size: 16, weight: 600, color: C.EMERALD });
    }
  });

  // Lower-Left: O(1) Working Memory + Atomic Single-Hypothesis Loop
  const ly = 442, lh = 324;
  V.drawCard(ctx, 48, ly, 816, lh, { accent: C.EMERALD, accentSide: 'left', alpha: Math.max(0.2, pState) });
  V.drawBadge(ctx, 82, ly + 24, 'STEP 03 · 外置状态 O(1) + 单步闭环', C.EMERALD_TINT, C.EMERALD, 16, 14);

  // Mini O(1) vs O(3^n) comparison sparkline
  const cx = 82, cy = ly + 86, cw = 330, ch = 196;
  V.drawCard(ctx, cx, cy, cw, ch, { fill: '#FAF8F4', border: C.BORDER_LIGHT, shadow: false });
  // Axes
  ctx.strokeStyle = C.MUTED; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx + 28, cy + 24); ctx.lineTo(cx + 28, cy + ch - 30); ctx.lineTo(cx + cw - 20, cy + ch - 30); ctx.stroke();
  // Ghost crimson 3^n curve
  ctx.save();
  ctx.strokeStyle = 'rgba(217,56,41,0.45)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(cx + 30, cy + ch - 38);
  ctx.quadraticCurveTo(cx + 190, cy + ch - 42, cx + cw - 36, cy + 32);
  ctx.stroke();
  ctx.restore();
  V.drawText(ctx, '3^n 溢出', cx + cw - 102, cy + 44, { size: 15, weight: 700, color: C.CRIMSON });
  // Flat emerald O(1) line
  ctx.strokeStyle = C.EMERALD; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + 30, cy + ch - 68);
  ctx.lineTo(cx + 30 + (cw - 64) * pState, cy + ch - 68);
  ctx.stroke();
  V.drawText(ctx, '脑内负荷恒定 O(1)', cx + 185, cy + ch - 94, { size: 19, weight: 800, color: C.EMERALD, align: 'center' });

  // Atomic 3-step loop on right half of lower-left card
  if (pLoop > 0.01) {
    const steps = ['1. 单一可证伪假设', '2. 执行最小验证', '3. 落盘写进状态卡'];
    steps.forEach((st, i) => {
      const sy = ly + 88 + i * 68;
      const sp = clamp01(pLoop * 1.4 - i * 0.16);
      V.drawCard(ctx, 444, sy, 386, 54, {
        fill: i === 2 ? C.EMERALD_TINT : '#FFFFFF',
        border: i === 2 ? C.EMERALD : C.COBALT, borderWidth: 1.8, shadow: false, alpha: sp,
      });
      V.drawText(ctx, st, 468, sy + 27, { size: 20, weight: 700, color: C.INK });
    });
  }

  // Lower-Right: Anti-Overthinking Circuit Breaker
  const rx = 900, rw = 828;
  V.drawCard(ctx, rx, ly, rw, lh, {
    accent: C.CRIMSON, accentSide: 'left', alpha: Math.max(0.2, pBreak),
  });
  V.drawBadge(ctx, rx + 34, ly + 24, 'STEP 04 · 防“雷霆大思考”熔断器', C.CRIMSON_TINT, C.CRIMSON, 16, 14);

  // Circuit schematic
  const wireY = ly + 152;
  // Input wire
  ctx.strokeStyle = C.INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(rx + 48, wireY); ctx.lineTo(rx + 250, wireY); ctx.stroke();
  V.drawText(ctx, '当前 Step k', rx + 145, wireY - 26, { size: 20, weight: 800, color: C.INK, align: 'center' });

  // Upper broken wire ("跨步空想 Step k+3")
  ctx.save();
  ctx.strokeStyle = C.CRIMSON; ctx.lineWidth = 4; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(rx + 365, wireY - 46); ctx.lineTo(rx + 560, wireY - 46); ctx.stroke();
  ctx.restore();
  V.drawCard(ctx, rx + 564, wireY - 76, 224, 60, {
    fill: C.CRIMSON_TINT, border: C.CRIMSON, shadow: false, alpha: lerp(1, 0.4, pBreak),
  });
  V.drawText(ctx, '跨步空想 k+3', rx + 676, wireY - 46, { size: 20, weight: 700, color: C.CRIMSON, align: 'center' });
  if (pBreak > 0.3) V.drawCrossIcon(ctx, rx + 465, wireY - 46, 17, C.CRIMSON, pBreak);

  // Breaker pivot arm swinging DOWN to connect emerald verify rail
  const pivotX = rx + 250, pivotY = wireY;
  const armAng = lerp(-0.42, 0.42, pBreak);
  ctx.save();
  ctx.strokeStyle = C.COBALT; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(pivotX + Math.cos(armAng) * 120, pivotY + Math.sin(armAng) * 120);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(pivotX, pivotY, 11, 0, TAU); ctx.fillStyle = C.INK; ctx.fill();
  ctx.restore();

  // Lower verified emerald rail ("立刻执行当前验证")
  V.drawArrow(ctx, rx + 365, wireY + 50, rx + 558, wireY + 50, C.EMERALD, 5, pVer, 14);
  V.drawCard(ctx, rx + 564, wireY + 18, 224, 66, {
    fill: C.EMERALD_TINT, border: C.EMERALD, borderWidth: 2.5, shadow: false, alpha: Math.max(0.3, pVer),
  });
  V.drawCheckIcon(ctx, rx + 596, wireY + 51, 16, C.EMERALD, pVer);
  V.drawText(ctx, '立刻验证当下', rx + 622, wireY + 51, { size: 21, weight: 800, color: C.EMERALD });

  // Bottom rule quote
  V.drawHighlightSweep(ctx, rx + 38, ly + 256, rw - 76, 42, pVer, 'rgba(242,193,78,0.45)');
  V.drawText(ctx, '熔断铁律：只要能验证当前步，立刻动手，禁止继续脑补！', rx + rw / 2, ly + 277, {
    size: 22, weight: 800, color: C.INK, align: 'center',
  });
};

// =========================================================================
// ACT 3 — SCENE 09: outage_thunder [120.54 – 133.26] (dark obsidian)
// Cues: release(121.461), spike(124.28), gc(127.853), dns(128.797), lock(129.843), blind(130.914), mess(132.343)
// =========================================================================
window.SCENES.outage_thunder = function (ctx, W, H, beat, t) {
  const pRel = cueP(t, cueAt(beat, 'release', 0.9), 0.55);
  const pSpike = cueP(t, cueAt(beat, 'spike', 3.7), 0.9);
  const pGC = cueP(t, cueAt(beat, 'gc', 7.3), 0.45);
  const pDNS = cueP(t, cueAt(beat, 'dns', 8.2), 0.45);
  const pLock = cueP(t, cueAt(beat, 'lock', 9.3), 0.45);
  const pBlind = cueP(t, cueAt(beat, 'blind', 10.4), 0.6);
  const pMess = cueP(t, cueAt(beat, 'mess', 11.8), 0.6);

  // Top-Left: Live API Latency Chart spiking 10x
  const gx = 48, gy = 44, gw = 1000, gh = 420;
  V.drawCard(ctx, gx, gy, gw, gh, { dark: true, accent: C.CRIMSON, accentSide: 'top' });
  V.drawBadge(ctx, gx + 28, gy + 24, 'P0 INCIDENT · 电商大促结账接口 P99 延迟', C.CRIMSON, '#FFFFFF', 15, 14);

  const px = gx + 76, py = gy + 84, pw = gw - 116, ph = gh - 134;
  // Grid lines
  ctx.strokeStyle = 'rgba(244,239,230,0.10)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const yy = py + (ph / 4) * i;
    ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); ctx.stroke();
  }
  V.drawText(ctx, '2,000ms', px - 12, py + 4, { size: 14, font: F.MONO, color: C.LIGHT_MUTED, align: 'right' });
  V.drawText(ctx, '1,000ms', px - 12, py + ph * 0.5, { size: 14, font: F.MONO, color: C.LIGHT_MUTED, align: 'right' });
  V.drawText(ctx, '120ms', px - 12, py + ph - 12, { size: 14, font: F.MONO, color: C.EMERALD, align: 'right' });

  // Vertical release marker
  const relX = px + pw * 0.32;
  if (pRel > 0.01) {
    ctx.save();
    ctx.strokeStyle = C.GOLD; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(relX, py); ctx.lineTo(relX, py + ph); ctx.stroke();
    ctx.restore();
    V.drawBadge(ctx, relX - 66, py - 8, 'v2.8 发布', C.GOLD, C.OBSIDIAN, 14, 12);
  }

  // Latency curve
  ctx.save();
  ctx.beginPath();
  const samples = 60;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = px + u * pw;
    let ms = 120 + Math.sin(i * 1.4) * 14;
    if (u > 0.32) {
      const k = clamp01((u - 0.32) / 0.14) * pSpike;
      ms = lerp(120, 1240 + Math.sin(i * 2.7) * 90, k);
    }
    if (u > 0.72 && pMess > 0.05) {
      const m = clamp01((u - 0.72) / 0.16) * pMess;
      ms = lerp(ms, 1890 + Math.sin(i * 3.8) * 110, m);
    }
    const y = py + ph - (ms / 2000) * ph;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = pSpike > 0.2 ? C.CRIMSON : C.EMERALD;
  ctx.lineWidth = 4;
  ctx.shadowColor = C.CRIMSON;
  ctx.shadowBlur = pSpike * 14;
  ctx.stroke();
  ctx.restore();

  if (pSpike > 0.3) {
    V.drawText(ctx, pMess > 0.4 ? '1,890 ms (雪崩加剧!)' : '1,240 ms (10× 暴涨!)', px + pw - 16, py + 32, {
      size: 28, weight: 900, font: F.MONO, color: '#FF7D70', align: 'right',
    });
  }

  // Top-Right: Swirling chaotic competing hypothesis bubbles
  const bx = 1090, bw = 638;
  V.drawCard(ctx, bx, gy, bw, gh, { dark: true, accent: C.GOLD, accentSide: 'top' });
  V.drawText(ctx, '雷霆大思考：同时乱猜 5 个方向', bx + 30, gy + 44, {
    size: 25, weight: 800, font: F.SERIF, color: C.IVORY,
  });

  const bubbles = [
    { label: 'GC 停顿?', x: bx + 165, y: gy + 168, p: pGC, col: C.CRIMSON },
    { label: 'DNS 解析?', x: bx + 440, y: gy + 150, p: pDNS, col: C.GOLD },
    { label: '数据库锁?', x: bx + 295, y: gy + 266, p: pLock, col: C.CRIMSON },
    { label: 'CDN 抖动?', x: bx + 145, y: gy + 340, p: pLock, col: '#A882FF' },
    { label: '内核参数?', x: bx + 475, y: gy + 332, p: pBlind, col: C.GOLD },
  ];
  // Crossed tangled dashed lines between bubbles
  ctx.save();
  ctx.strokeStyle = 'rgba(217,56,41,0.42)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
  for (let i = 0; i < bubbles.length; i++) {
    for (let j = i + 1; j < bubbles.length; j++) {
      if (bubbles[i].p > 0.2 && bubbles[j].p > 0.2) {
        ctx.beginPath();
        ctx.moveTo(bubbles[i].x, bubbles[i].y);
        ctx.lineTo(bubbles[j].x, bubbles[j].y);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  bubbles.forEach((b, i) => {
    if (b.p <= 0.01) return;
    const dx = Math.sin(t * 3.2 + i * 1.9) * 8;
    const dy = Math.cos(t * 2.6 + i * 2.3) * 6;
    const x = b.x + dx, y = b.y + dy;
    ctx.save();
    ctx.globalAlpha = b.p;
    V.roundRect(ctx, x - 92, y - 32, 184, 64, 32);
    ctx.fillStyle = '#252936';
    ctx.fill();
    ctx.strokeStyle = b.col;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    V.drawText(ctx, b.label, x, y, { size: 22, weight: 800, color: C.IVORY, align: 'center' });
    ctx.restore();
  });

  // Bottom Strip: 3 Blind Config Toggles making everything worse
  const sy = 500, sh = 262;
  V.drawCard(ctx, 48, sy, W - 96, sh, {
    dark: true, accent: C.CRIMSON, accentSide: 'left',
    border: pMess > 0.2 ? C.CRIMSON : C.BORDER_DARK, alpha: Math.max(0.25, pBlind),
  });
  V.drawText(ctx, '同时盲改三处生产配置（变量彻底污染！）', 84, sy + 44, {
    size: 26, weight: 800, color: '#FF8578',
  });
  const switches = ['盲改 JVM GC 参数', '强切 DNS 路由权重', '调大数据库连接池'];
  switches.forEach((sw, idx) => {
    const sx = 84 + idx * 546;
    V.drawCard(ctx, sx, sy + 88, 504, 134, { dark: true, fill: '#141720', border: C.CRIMSON, shadow: false });
    // Red toggle switch flipped ON
    V.roundRect(ctx, sx + 26, sy + 132, 74, 40, 20);
    ctx.fillStyle = pBlind > 0.3 ? C.CRIMSON : '#3A4052';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 46 + 34 * pBlind, sy + 152, 15, 0, TAU);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    V.drawText(ctx, sw, sx + 122, sy + 140, { size: 24, weight: 800, color: C.IVORY });
    V.drawText(ctx, pMess > 0.2 ? '无证据 · 越改越乱！' : '同时修改中...', sx + 122, sy + 178, {
      size: 18, weight: 600, color: '#FF8A7E',
    });
    if (pMess > 0.2) V.drawCrossIcon(ctx, sx + 464, sy + 152, 19, C.CRIMSON, pMess);
  });
};

// =========================================================================
// ACT 3 — SCENE 10: outage_agent [133.71 – 148.67] (paper)
// Cues: step1(135.111), lock1(136.093), step2(138.032), lock2(139.116), step3(140.838), lock3(143.478), step4(144.473), recover(145.595), proof(147.879)
// =========================================================================
window.SCENES.outage_agent = function (ctx, W, H, beat, t) {
  const pS1 = cueP(t, cueAt(beat, 'step1', 1.4), 0.5);
  const pL1 = cueP(t, cueAt(beat, 'lock1', 2.4), 0.45);
  const pS2 = cueP(t, cueAt(beat, 'step2', 4.3), 0.5);
  const pL2 = cueP(t, cueAt(beat, 'lock2', 5.4), 0.45);
  const pS3 = cueP(t, cueAt(beat, 'step3', 7.1), 0.55);
  const pL3 = cueP(t, cueAt(beat, 'lock3', 9.7), 0.45);
  const pS4 = cueP(t, cueAt(beat, 'step4', 10.7), 0.5);
  const pRec = cueP(t, cueAt(beat, 'recover', 11.9), 0.9);
  const pProof = cueP(t, cueAt(beat, 'proof', 14.1), 0.55);

  // Left: 4 Stacked Verified Checkpoint Cards
  const lx = 48, lw = 1018, ch = 158, cgap = 24;

  // Step 1
  if (pS1 > 0.01) {
    const y = 44;
    V.drawCard(ctx, lx, y, lw, ch, { accent: C.COBALT, alpha: pS1 });
    V.drawBadge(ctx, lx + 28, y + 22, 'STEP 01', C.COBALT, '#FFFFFF', 16, 14);
    V.drawText(ctx, '日志 Diff 锁定时间窗与影响面', lx + 148, y + 38, { size: 27, weight: 800, color: C.INK });
    V.drawCard(ctx, lx + 28, y + 78, lw - 120, 56, { fill: C.COBALT_TINT, border: C.COBALT, shadow: false, r: 10 });
    V.drawText(ctx, '外置证据：21:04 v2.8 发布后，仅 /checkout 接口延迟飙升，其余接口正常', lx + 48, y + 106, {
      size: 20, weight: 700, color: C.COBALT,
    });
    if (pL1 > 0.05) V.drawCheckIcon(ctx, lx + lw - 46, y + ch / 2, 22, C.EMERALD, pL1);
  }

  // Step 2: Binary Search Layer Isolation
  if (pS2 > 0.01) {
    const y = 44 + (ch + cgap);
    V.drawCard(ctx, lx, y, lw, ch, { accent: C.COBALT, alpha: pS2 });
    V.drawBadge(ctx, lx + 28, y + 22, 'STEP 02', C.COBALT, '#FFFFFF', 16, 14);
    V.drawText(ctx, '二分隔离瓶颈层（全链路耗时拆解）', lx + 148, y + 38, { size: 27, weight: 800, color: C.INK });

    const layers = [
      { name: '网关 LB', ms: '8 ms', ok: true, x: lx + 28, w: 238 },
      { name: '应用 App', ms: '14 ms', ok: true, x: lx + 306, w: 248 },
      { name: '数据库 DB', ms: '1,218 ms', ok: false, x: lx + 594, w: 304 },
    ];
    layers.forEach((ly, i) => {
      V.drawCard(ctx, ly.x, y + 76, ly.w, 60, {
        fill: ly.ok ? C.EMERALD_TINT : C.CRIMSON_TINT,
        border: ly.ok ? C.EMERALD : C.CRIMSON, borderWidth: 2, shadow: false, r: 10,
      });
      V.drawText(ctx, `${ly.name}  ${ly.ms}`, ly.x + ly.w / 2, y + 106, {
        size: 18, weight: 800, font: F.MONO, color: ly.ok ? C.EMERALD : C.CRIMSON, align: 'center',
      });
      if (i < 2) V.drawArrow(ctx, ly.x + ly.w + 6, y + 106, ly.x + ly.w + 34, y + 106, C.MUTED, 3, pS2, 9);
    });
    if (pL2 > 0.05) {
      V.drawSelectionBox(ctx, lx + 590, y + 72, 312, 68, pL2, C.CRIMSON);
      V.drawCheckIcon(ctx, lx + lw - 46, y + ch / 2, 22, C.EMERALD, pL2);
    }
  }

  // Step 3: Minimal Reproduction + EXPLAIN
  if (pS3 > 0.01) {
    const y = 44 + (ch + cgap) * 2;
    V.drawCard(ctx, lx, y, lw, ch, { accent: C.AMBER, alpha: pS3 });
    V.drawBadge(ctx, lx + 28, y + 22, 'STEP 03', C.AMBER, '#FFFFFF', 16, 14);
    V.drawText(ctx, '最小复现 + EXPLAIN 执行计划', lx + 148, y + 38, { size: 27, weight: 800, color: C.INK });
    V.drawCard(ctx, lx + 28, y + 76, lw - 120, 60, { fill: '#1C2029', border: '#313746', shadow: false, r: 10 });
    V.drawText(ctx, 'EXPLAIN orders  ->  type: ALL (全表扫描) | 命中：订单索引失效', lx + 48, y + 106, {
      size: 19, weight: 700, font: F.MONO, color: C.GOLD,
    });
    if (pL3 > 0.05) V.drawCheckIcon(ctx, lx + lw - 46, y + ch / 2, 22, C.EMERALD, pL3);
  }

  // Step 4: Canary Fix & Verification
  if (pS4 > 0.01) {
    const y = 44 + (ch + cgap) * 3;
    V.drawCard(ctx, lx, y, lw, ch, { accent: C.EMERALD, alpha: pS4 });
    V.drawBadge(ctx, lx + 28, y + 22, 'STEP 04', C.EMERALD, '#FFFFFF', 16, 14);
    V.drawText(ctx, '灰度补建索引 & 实时监控回落', lx + 148, y + 38, { size: 27, weight: 800, color: C.INK });
    V.drawCard(ctx, lx + 28, y + 76, lw - 120, 60, { fill: C.EMERALD_TINT, border: C.EMERALD, shadow: false, r: 10 });
    V.drawText(ctx, '5% 灰度验证延迟降至 118 ms → 全量放行，0 误改、0 副作用', lx + 48, y + 106, {
      size: 21, weight: 800, color: C.EMERALD,
    });
    if (pRec > 0.2) V.drawCheckIcon(ctx, lx + lw - 46, y + ch / 2, 22, C.EMERALD, pRec);
  }

  // Right: Recovery Chart + Evidence Ledger
  const rx = 1106, rw = 622;
  // Latency recovery graph
  V.drawCard(ctx, rx, 44, rw, 356, { accent: C.EMERALD, accentSide: 'top' });
  V.drawText(ctx, 'P99 延迟回落曲线', rx + 30, 86, { size: 25, weight: 800, font: F.SERIF, color: C.INK });
  const gx = rx + 62, gy = 128, gw = rw - 96, gh = 224;
  ctx.strokeStyle = C.BORDER_LIGHT; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

  ctx.save();
  ctx.beginPath();
  const nPts = 50;
  for (let i = 0; i <= nPts; i++) {
    const u = i / nPts;
    const x = gx + u * gw;
    let ms = 1240 + Math.sin(i * 1.9) * 35;
    if (u > 0.45 && pRec > 0.01) {
      const k = easeOutCubic(clamp01((u - 0.45) / 0.25)) * pRec;
      ms = lerp(1240, 118 + Math.sin(i * 1.3) * 8, k);
    }
    const y = gy + gh - (ms / 1500) * gh;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = pRec > 0.35 ? C.EMERALD : C.CRIMSON;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
  V.drawText(ctx, pRec > 0.5 ? '118 ms ✓ 恢复正常' : '1,240 ms', rx + rw - 34, 86, {
    size: 24, weight: 900, font: F.MONO, color: pRec > 0.5 ? C.EMERALD : C.CRIMSON, align: 'right',
  });

  // Evidence Chain Summary Card
  V.drawCard(ctx, rx, 430, rw, 326, { accent: C.COBALT, accentSide: 'top' });
  V.drawText(ctx, '外置证据链状态卡', rx + 30, 474, { size: 25, weight: 800, font: F.SERIF, color: C.INK });
  const proofs = [
    { label: '01 时间窗 & 接口 Diff', p: pL1 },
    { label: '02 链路二分锁定 DB 层', p: pL2 },
    { label: '03 EXPLAIN 命中索引失效', p: pL3 },
    { label: '04 灰度回落至 118 ms', p: pRec },
  ];
  proofs.forEach((pf, idx) => {
    const py = 516 + idx * 46;
    V.drawCheckIcon(ctx, rx + 50, py, 13, pf.p > 0.1 ? C.EMERALD : '#D0C8BC', Math.max(0.4, pf.p));
    V.drawText(ctx, pf.label, rx + 78, py, {
      size: 20, weight: 700, color: pf.p > 0.1 ? C.INK : '#B0A89C',
    });
  });
  if (pProof > 0.05) {
    V.drawHighlightSweep(ctx, rx + 30, 694, rw - 60, 40, pProof, 'rgba(22,138,91,0.22)');
    V.drawText(ctx, '每一步，都有确凿证据托底', rx + rw / 2, 714, {
      size: 22, weight: 800, color: C.EMERALD, align: 'center',
    });
  }
};
})();
