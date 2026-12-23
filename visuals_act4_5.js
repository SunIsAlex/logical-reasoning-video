(() => {
'use strict';
const V = window.V;
const { C, F, TAU, clamp01, lerp, easeOutCubic, easeOutBack, cueP, hash, cueAt } = V;

// =========================================================================
// ACT 4 — SCENE 11: four_probes [149.12 – 161.73] (paper)
// Cues: midflight(149.12), unit(153.157), extreme(154.14), counter(155.249), backsub(156.282), obviously(158.808), probably(159.471), alarm(160.058)
// =========================================================================
window.SCENES.four_probes = function (ctx, W, H, beat, t) {
  const pUnit = cueP(t, cueAt(beat, 'unit', 4.0), 0.5);
  const pExt = cueP(t, cueAt(beat, 'extreme', 5.0), 0.5);
  const pCnt = cueP(t, cueAt(beat, 'counter', 6.1), 0.5);
  const pBack = cueP(t, cueAt(beat, 'backsub', 7.1), 0.5);
  const pObv = cueP(t, cueAt(beat, 'obviously', 9.7), 0.45);
  const pProb = cueP(t, cueAt(beat, 'probably', 10.3), 0.45);
  const pAlarm = cueP(t, cueAt(beat, 'alarm', 10.9), 0.55);

  const probes = [
    {
      p: Math.max(0.22, pUnit), num: 'PROBE 01', title: '一查 · 量纲与单位',
      desc: '核对左右两侧物理单位、货币口径与时间粒度是否一致',
      eg: 'm/s ≠ m/s²   |   lbf·s ≠ N·s   |   元/天 ≠ 元/月',
      color: C.COBALT, tint: C.COBALT_TINT,
    },
    {
      p: Math.max(0.22, pExt), num: 'PROBE 02', title: '二推 · 极端边界极值',
      desc: '把参数推向极限，看公式或逻辑是否瞬间崩塌违背常识',
      eg: '代入 x = 0  /  x = 1  /  n → ∞  检验单调性与边界',
      color: C.EMERALD, tint: C.EMERALD_TINT,
    },
    {
      p: Math.max(0.22, pCnt), num: 'PROBE 03', title: '三找 · 反例主动攻击',
      desc: '扮演挑刺的对手，专门构造让当前结论失效的边界输入',
      eg: '问自己：“什么样本或前提，能让这一步立刻不成立？”',
      color: C.AMBER, tint: C.GOLD_TINT,
    },
    {
      p: Math.max(0.22, pBack), num: 'PROBE 04', title: '四验 · 独立路径回代',
      desc: '把结果代回原题约束，或换一条完全独立的路径做数量级估算',
      eg: '代入具体数 (如 ¥100)  |  费米量级交叉核对',
      color: C.COBALT, tint: C.COBALT_TINT,
    },
  ];

  const cw = 824, ch = 244, gapX = 32, gapY = 28, startX = 48, startY = 44;
  probes.forEach((pr, idx) => {
    const col = idx % 2, row = Math.floor(idx / 2);
    const x = startX + col * (cw + gapX);
    const y = startY + row * (ch + gapY) + (1 - pr.p) * 20;
    const active = pr.p > 0.5;
    V.drawCard(ctx, x, y, cw, ch, {
      accent: pr.color, accentSide: 'left', accentSize: 10,
      border: active ? pr.color : C.BORDER_LIGHT, borderWidth: active ? 2.4 : 1.5, alpha: pr.p,
    });
    V.drawBadge(ctx, x + 32, y + 24, pr.num, pr.tint, pr.color, 15, 14);
    V.drawText(ctx, pr.title, x + 178, y + 40, { size: 30, weight: 800, font: F.SERIF, color: C.INK });
    V.drawText(ctx, pr.desc, x + 32, y + 106, { size: 21, weight: 600, color: C.MUTED });
    V.drawCard(ctx, x + 32, y + 148, cw - 64, 66, {
      fill: '#FAF8F4', border: C.BORDER_LIGHT, shadow: false, r: 10,
    });
    V.drawText(ctx, pr.eg, x + 52, y + 181, { size: 20, weight: 700, font: F.MONO, color: pr.color });
  });

  // Bottom Metacognitive Red-Flag Alarm Strip
  const by = 592, bh = 166;
  const pulse = pAlarm > 0.1 ? (0.7 + 0.3 * Math.sin(t * 10)) : 1;
  V.drawCard(ctx, 48, by, W - 96, bh, {
    fill: pAlarm > 0.1 ? C.CRIMSON_TINT : '#FFFFFF',
    border: pObv > 0.1 ? C.CRIMSON : C.BORDER_LIGHT, borderWidth: pAlarm > 0.1 ? 3.5 : 2,
    accent: C.CRIMSON, accentSide: 'left', accentSize: 10, alpha: Math.max(0.25, pObv),
  });
  ctx.save();
  ctx.globalAlpha = pulse;
  V.drawWarnIcon(ctx, 108, by + bh / 2, 28, C.CRIMSON);
  ctx.restore();
  V.drawText(ctx, '元认知警报词：心里冒出这几个词，往往藏着未验证的逻辑跳步！', 156, by + 44, {
    size: 24, weight: 800, color: C.CRIMSON,
  });

  const flags = [
    { text: '“显然...”', p: pObv },
    { text: '“大概...”', p: pProb },
    { text: '“应该没问题”', p: pAlarm },
  ];
  flags.forEach((fl, i) => {
    if (fl.p <= 0.01) return;
    const fx = 156 + i * 310;
    V.drawCard(ctx, fx, by + 82, 266, 60, {
      fill: '#FFFFFF', border: C.CRIMSON, borderWidth: 2.2, shadow: false, r: 30, alpha: fl.p,
    });
    V.drawText(ctx, fl.text, fx + 133, by + 112, { size: 25, weight: 800, color: C.CRIMSON, align: 'center' });
  });

  if (pAlarm > 0.1) {
    V.drawBadge(ctx, 1140, by + 84, '立刻停下来，挂探针验证！', C.CRIMSON, '#FFFFFF', 24, 28);
  }
};

// =========================================================================
// ACT 4 — SCENE 12: nasa_mco [162.18 – 177.98] (dark obsidian space)
// Cues: orbit(163.705), lost(165.861), lbfs(168.018), ns(169.714), factor(171.347), drift(172.928), probe(174.433), cost(176.666)
// =========================================================================
window.SCENES.nasa_mco = function (ctx, W, H, beat, t) {
  const pOrb = cueP(t, cueAt(beat, 'orbit', 1.5), 0.9);
  const pLost = cueP(t, cueAt(beat, 'lost', 3.7), 0.9);
  const pLbf = cueP(t, cueAt(beat, 'lbfs', 5.8), 0.55);
  const pNs = cueP(t, cueAt(beat, 'ns', 7.5), 0.55);
  const pFac = cueP(t, cueAt(beat, 'factor', 9.1), 0.6);
  const pDrift = cueP(t, cueAt(beat, 'drift', 10.7), 1.2);
  const pProbe = cueP(t, cueAt(beat, 'probe', 12.2), 0.55);
  const pCost = cueP(t, cueAt(beat, 'cost', 14.5), 0.6);

  // Left: Deep Space Mars Orbital Insertion Schematic
  const sx = 44, sy = 44, sw = 1030, sh = 716;
  V.drawCard(ctx, sx, sy, sw, sh, { dark: true, fill: '#0E1118', border: '#2A3040' });

  // Deterministic subtle starfield
  for (let i = 0; i < 65; i++) {
    const x = sx + 20 + hash(i * 13.7) * (sw - 40);
    const y = sy + 20 + hash(i * 29.3) * (sh - 40);
    const r = 0.8 + hash(i * 5.1) * 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = `rgba(244,239,230,${0.22 + hash(i) * 0.45})`;
    ctx.fill();
  }

  V.drawBadge(ctx, sx + 28, sy + 24, '1999 · NASA MARS CLIMATE ORBITER', '#283246', '#7CC8FF', 15, 14);

  // Mars planet (vector layered gradient + thin atmosphere halo)
  const mx = sx + 360, my = sy + 495, mr = 178;
  // Atmosphere glow
  const atmo = ctx.createRadialGradient(mx, my, mr * 0.92, mx, my, mr * 1.28);
  atmo.addColorStop(0, 'rgba(235, 128, 72, 0.34)');
  atmo.addColorStop(1, 'rgba(235, 128, 72, 0)');
  ctx.fillStyle = atmo;
  ctx.beginPath(); ctx.arc(mx, my, mr * 1.28, 0, TAU); ctx.fill();

  // Mars sphere
  const mGrad = ctx.createRadialGradient(mx - 55, my - 60, 20, mx, my, mr);
  mGrad.addColorStop(0, '#E38754');
  mGrad.addColorStop(0.58, '#B8512A');
  mGrad.addColorStop(1, '#5E2012');
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fillStyle = mGrad; ctx.fill();

  // Subtle surface bands clipped to Mars
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(70,22,12,0.28)';
  ctx.beginPath(); ctx.ellipse(mx + 25, my - 30, 130, 32, -0.25, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(mx - 40, my + 58, 110, 26, -0.18, 0, TAU); ctx.fill();
  ctx.restore();
  V.drawText(ctx, 'MARS', mx, my + 8, { size: 28, weight: 800, font: F.MONO, color: 'rgba(255,235,220,0.85)', align: 'center' });

  // Target safe orbit ring (140 km)
  ctx.save();
  ctx.strokeStyle = 'rgba(124,200,255,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.arc(mx, my, mr + 92, 0, TAU); ctx.stroke();
  ctx.restore();

  // Planned cobalt insertion trajectory
  V.drawCurvedArrow(ctx, sx + 930, sy + 140, sx + 560, sy + 145, mx + 24, my - mr - 92, '#7CC8FF', 4, pOrb, 14, [10, 8]);
  if (pOrb > 0.4) {
    V.drawText(ctx, '预定安全高度：140 km', sx + 640, sy + 118, { size: 20, weight: 700, color: '#7CC8FF' });
  }

  // Actual crimson crash trajectory diving into Mars atmosphere
  const crashP = Math.max(pLost * 0.72, pDrift);
  if (crashP > 0.01) {
    const startX = sx + 930, startY = sy + 140;
    const ctrlX = sx + 610, ctrlY = sy + 275;
    const endX = mx + 122, endY = my - mr + 38;
    V.drawCurvedArrow(ctx, startX, startY, ctrlX, ctrlY, endX, endY, C.CRIMSON, 4.5, crashP, 15);

    // Animated vector spacecraft along crash trajectory
    const u = clamp01(crashP);
    const inv = 1 - u;
    const px = inv * inv * startX + 2 * inv * u * ctrlX + u * u * endX;
    const py = inv * inv * startY + 2 * inv * u * ctrlY + u * u * endY;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.4);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(-10, -7, 20, 14);
    ctx.fillStyle = '#7CC8FF';
    ctx.fillRect(-30, -4, 18, 8);
    ctx.fillRect(12, -4, 18, 8);
    ctx.restore();

    if (pLost > 0.45) {
      const pulse = 1 + 0.2 * Math.sin(t * 9);
      ctx.beginPath();
      ctx.arc(endX, endY, 24 * pulse, 0, TAU);
      ctx.strokeStyle = C.CRIMSON;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      V.drawBadge(ctx, endX + 26, endY - 18, '57 km · 坠入大气层失联', C.CRIMSON, '#FFFFFF', 17, 14);
    }
  }

  // Right: Unit-Clash Telemetry Inspector
  const rx = 1110, rw = 622;
  V.drawCard(ctx, rx, 44, rw, 716, { dark: true, accent: C.CRIMSON, accentSide: 'top' });
  V.drawText(ctx, '致命漏洞：单位制冲突', rx + 32, 92, { size: 32, weight: 800, font: F.SERIF, color: C.IVORY });

  // Card A: Contractor lbf·s
  if (pLbf > 0.01) {
    V.drawCard(ctx, rx + 32, 136, rw - 64, 134, {
      dark: true, fill: '#252118', border: C.GOLD, borderWidth: 2.2, shadow: false, alpha: pLbf,
    });
    V.drawText(ctx, '地面承包商软件输出（英制）', rx + 56, 170, { size: 19, weight: 700, color: C.GOLD });
    V.drawText(ctx, 'lbf·s  (磅力·秒)', rx + 56, 224, { size: 40, weight: 900, font: F.MONO, color: C.IVORY });
  }

  // Card B: NASA N·s
  if (pNs > 0.01) {
    V.drawCard(ctx, rx + 32, 294, rw - 64, 134, {
      dark: true, fill: '#172334', border: '#7CC8FF', borderWidth: 2.2, shadow: false, alpha: pNs,
    });
    V.drawText(ctx, 'NASA 导航系统按此读取（公制）', rx + 56, 328, { size: 19, weight: 700, color: '#7CC8FF' });
    V.drawText(ctx, 'N·s   (牛顿·秒)', rx + 56, 382, { size: 40, weight: 900, font: F.MONO, color: C.IVORY });
  }

  // Clash 4.45x banner
  if (pFac > 0.01) {
    V.drawCard(ctx, rx + 32, 452, rw - 64, 96, {
      dark: true, fill: '#35171A', border: C.CRIMSON, borderWidth: 2.5, shadow: false, alpha: pFac,
    });
    V.drawWarnIcon(ctx, rx + 70, 500, 19, C.CRIMSON);
    V.drawText(ctx, '1 lbf·s = 4.448 N·s → 4.45× 偏差', rx + 102, 500, {
      size: 20, weight: 800, font: F.MONO, color: '#FF9489', maxWidth: rw - 150,
    });
  }

  // Bottom Probe & $125M Cost Card
  if (pProbe > 0.01) {
    V.drawCard(ctx, rx + 32, 574, rw - 64, 152, {
      dark: true, fill: '#141923', border: pCost > 0.2 ? C.CRIMSON : C.EMERALD, borderWidth: 2, shadow: false, alpha: pProbe,
    });
    V.drawCheckIcon(ctx, rx + 64, 614, 14, C.EMERALD, pProbe);
    V.drawText(ctx, '一步基础量纲探针，本可当场拦截', rx + 92, 614, { size: 21, weight: 700, color: '#69E0AC' });
    if (pCost > 0.05) {
      V.drawText(ctx, '最终代价：$1.25 亿美元 瞬间蒸发', rx + 52, 678, {
        size: 32, weight: 900, font: F.MONO, color: '#FF786B',
      });
    }
  }
};

// =========================================================================
// ACT 4 — SCENE 13: price_backsub [178.43 – 190.34] (paper)
// Cues: up(178.43), down(179.805), v100(182.995), v120(184.092), v96(185.941), loss(188.582)
// =========================================================================
window.SCENES.price_backsub = function (ctx, W, H, beat, t) {
  const pUp = cueP(t, cueAt(beat, 'up', 0), 0.55);
  const pDown = cueP(t, cueAt(beat, 'down', 1.4), 0.55);
  const p100 = cueP(t, cueAt(beat, 'v100', 4.5), 0.55);
  const p120 = cueP(t, cueAt(beat, 'v120', 5.6), 0.6);
  const p96 = cueP(t, cueAt(beat, 'v96', 7.5), 0.65);
  const pLoss = cueP(t, cueAt(beat, 'loss', 10.1), 0.6);

  // Top formula header strip
  V.drawCard(ctx, 48, 44, W - 96, 112, { accent: C.COBALT, accentSide: 'left' });
  V.drawBadge(ctx, 88, 76, '先涨 +20%', C.GOLD_TINT, C.AMBER, 24, 22);
  V.drawArrow(ctx, 276, 100, 344, 100, C.INK, 4, pUp, 12);
  if (pDown > 0.01) {
    V.drawBadge(ctx, 360, 76, '再降 -20%', C.CRIMSON_TINT, C.CRIMSON, 24, 22);
    V.drawArrow(ctx, 548, 100, 616, 100, C.INK, 4, pDown, 12);
    V.drawText(ctx, '直觉：回到原价，不赚不亏？', 638, 100, { size: 30, weight: 800, font: F.SERIF, color: C.INK });
  }
  if (p96 > 0.4) {
    V.drawCrossIcon(ctx, 1100, 100, 22, C.CRIMSON, p96);
    V.drawText(ctx, '错！基数已经变了', 1138, 100, { size: 28, weight: 800, color: C.CRIMSON });
  }

  // Left: Animated 3-Bar Comparison Chart with ¥100 Baseline
  const cx = 48, cy = 192, cw = 1040, ch = 568;
  V.drawCard(ctx, cx, cy, cw, ch, { accent: C.EMERALD, accentSide: 'top' });
  V.drawText(ctx, '极简具体值回代演示（代入 ¥100）', cx + 34, cy + 44, {
    size: 26, weight: 800, font: F.SERIF, color: C.INK,
  });

  const baseBottom = cy + ch - 84;
  const maxVal = 135;
  const scaleH = (val) => (val / maxVal) * 370;
  const y100 = baseBottom - scaleH(100);

  // Dashed ¥100 baseline across chart
  ctx.save();
  ctx.strokeStyle = C.COBALT; ctx.lineWidth = 2.5; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(cx + 50, y100); ctx.lineTo(cx + cw - 50, y100); ctx.stroke();
  ctx.restore();
  V.drawText(ctx, '原价基线 ¥100', cx + cw - 56, y100 - 18, { size: 17, weight: 700, font: F.MONO, color: C.COBALT, align: 'right' });

  const bars = [
    { val: 100, label: '基准原价', tag: '¥100', p: p100, col: C.COBALT, x: cx + 130 },
    { val: 120, label: '涨价 +20%', tag: '¥120', p: p120, col: C.AMBER, x: cx + 430 },
    { val: 96, label: '再降 -20%', tag: '¥96', p: p96, col: C.CRIMSON, x: cx + 730 },
  ];
  const bw = 180;
  bars.forEach((b, idx) => {
    if (b.p <= 0.01) return;
    const h = scaleH(b.val) * b.p;
    const by = baseBottom - h;
    V.roundRect(ctx, b.x, by, bw, h, 12);
    ctx.fillStyle = b.col;
    ctx.fill();
    V.drawText(ctx, b.tag, b.x + bw / 2, idx === 2 ? (y100 - 26) : (by - 26), { size: 36, weight: 900, font: F.MONO, color: b.col, align: 'center' });
    V.drawText(ctx, b.label, b.x + bw / 2, baseBottom + 34, { size: 22, weight: 700, color: C.INK, align: 'center' });
    if (idx === 1 && p120 > 0.3) {
      V.drawCurvedArrow(ctx, cx + 275, y100 - 52, cx + 365, y100 - 135, cx + 445, baseBottom - scaleH(120) - 56, C.AMBER, 3.5, p120, 12);
      V.drawText(ctx, '× 1.2', cx + 365, y100 - 114, { size: 22, weight: 800, font: F.MONO, color: C.AMBER, align: 'center' });
    }
    if (idx === 2 && p96 > 0.3) {
      V.drawCurvedArrow(ctx, cx + 595, baseBottom - scaleH(120) - 56, cx + 685, baseBottom - scaleH(120) - 108, cx + 765, y100 - 56, C.CRIMSON, 3.5, p96, 12);
      V.drawText(ctx, '× 0.8', cx + 685, baseBottom - scaleH(120) - 86, { size: 22, weight: 800, font: F.MONO, color: C.CRIMSON, align: 'center' });
      // Crimson -¥4 gap highlight right between y100 and ¥96 top!
      const y96 = baseBottom - scaleH(96);
      ctx.fillStyle = 'rgba(217,56,41,0.22)';
      ctx.fillRect(b.x, y100, bw, y96 - y100);
      ctx.strokeStyle = C.CRIMSON; ctx.lineWidth = 2.5;
      ctx.strokeRect(b.x, y100, bw, y96 - y100);
      V.drawBadge(ctx, b.x + bw + 12, (y100 + y96) / 2 - 16, '−¥4', C.CRIMSON, '#FFFFFF', 17, 10);
    }
  });

  // Right: 3-Second Back-Substitution Proof Card
  const rx = 1126, rw = 602;
  V.drawCard(ctx, rx, cy, rw, ch, { accent: C.CRIMSON, accentSide: 'top', alpha: Math.max(0.25, p100) });
  V.drawBadge(ctx, rx + 32, cy + 32, '3 秒具体值回代验算', C.EMERALD_TINT, C.EMERALD, 16, 14);

  const steps = [
    { eq: '100 × 1.20 = 120 元', note: '涨价基数是 100', p: p120, col: C.AMBER },
    { eq: '120 × 0.80 = 96 元', note: '降价基数变成了 120！', p: p96, col: C.CRIMSON },
    { eq: '96 − 100 = −4 元 (−4%)', note: '净亏 4%，并非打平', p: pLoss, col: C.CRIMSON },
  ];
  steps.forEach((st, i) => {
    if (st.p <= 0.01) return;
    const sy = cy + 104 + i * 116;
    V.drawCard(ctx, rx + 32, sy, rw - 64, 96, {
      fill: i === 2 ? C.CRIMSON_TINT : '#FAF8F4',
      border: i === 2 ? C.CRIMSON : C.BORDER_LIGHT, borderWidth: i === 2 ? 2.5 : 1.5, shadow: false, alpha: st.p,
    });
    V.drawText(ctx, st.eq, rx + 56, sy + 36, { size: 28, weight: 900, font: F.MONO, color: st.col });
    V.drawText(ctx, st.note, rx + 56, sy + 72, { size: 19, weight: 600, color: C.MUTED });
  });

  if (pLoss > 0.1) {
    V.drawHighlightSweep(ctx, rx + 32, cy + 472, rw - 64, 56, pLoss, 'rgba(242,193,78,0.48)');
    V.drawText(ctx, '抽象直觉爱撒谎 · 代入具体数立刻现形', rx + rw / 2, cy + 500, {
      size: 22, weight: 800, color: C.INK, align: 'center',
    });
  }
};

// =========================================================================
// ACT 4 — SCENE 14: simpson [190.79 – 203.81] (paper)
// Cues: overall(191.925), split(194.86), returning(195.523), newbie(196.518), mix(198.853), name(200.345), report(201.85)
// =========================================================================
window.SCENES.simpson = function (ctx, W, H, beat, t) {
  const pOv = cueP(t, cueAt(beat, 'overall', 1.1), 0.6);
  const pSplit = cueP(t, cueAt(beat, 'split', 4.0), 0.55);
  const pRet = cueP(t, cueAt(beat, 'returning', 4.7), 0.6);
  const pNew = cueP(t, cueAt(beat, 'newbie', 5.7), 0.6);
  const pMix = cueP(t, cueAt(beat, 'mix', 8.0), 0.65);
  const pName = cueP(t, cueAt(beat, 'name', 9.5), 0.55);
  const pRep = cueP(t, cueAt(beat, 'report', 11.0), 0.55);

  const drawBarPair = (x, y, w, h, valA, valB, p, colA, colB, footerText, footerCol) => {
    const baseY = y + h - 86;
    const maxH = h - 170;
    const bw = Math.min(110, (w - 110) / 2);
    const xA = x + w * 0.28 - bw / 2;
    const xB = x + w * 0.72 - bw / 2;
    const hA = (valA / 100) * maxH * p;
    const hB = (valB / 100) * maxH * p;

    ctx.strokeStyle = C.BORDER_LIGHT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 28, baseY); ctx.lineTo(x + w - 28, baseY); ctx.stroke();

    V.roundRect(ctx, xA, baseY - hA, bw, hA, 10); ctx.fillStyle = colA; ctx.fill();
    V.roundRect(ctx, xB, baseY - hB, bw, hB, 10); ctx.fillStyle = colB; ctx.fill();

    V.drawText(ctx, `${valA}%`, xA + bw / 2, baseY - hA - 22, { size: 28, weight: 900, font: F.MONO, color: colA, align: 'center' });
    V.drawText(ctx, `${valB}%`, xB + bw / 2, baseY - hB - 22, { size: 28, weight: 900, font: F.MONO, color: colB, align: 'center' });
    V.drawText(ctx, '旧版 A', xA + bw / 2, baseY + 26, { size: 20, weight: 700, color: C.INK, align: 'center' });
    V.drawText(ctx, '新版 B', xB + bw / 2, baseY + 26, { size: 20, weight: 700, color: C.INK, align: 'center' });
    V.drawText(ctx, footerText, x + w / 2, y + h - 22, { size: 20, weight: 800, color: footerCol, align: 'center' });
  };

  // Left: Misleading Pooled Overall Conversion Card
  const lx = 48, ly = 48, lw = 510, lh = 710;
  V.drawCard(ctx, lx, ly, lw, lh, { accent: C.CRIMSON, accentSide: 'top', alpha: pOv });
  V.drawBadge(ctx, lx + 28, ly + 28, '汇总总表（表面现象）', C.CRIMSON_TINT, C.CRIMSON, 16, 14);
  V.drawText(ctx, '总体转化率下降？', lx + 28, ly + 96, { size: 32, weight: 800, font: F.SERIF, color: C.INK });
  drawBarPair(lx, ly + 116, lw, 560, 52, 48, pOv, C.COBALT, C.CRIMSON, '总转化 −4% · 方案该砍？', C.CRIMSON);

  // Split arrow
  V.drawArrow(ctx, lx + lw + 12, 290, 628, 290, C.EMERALD, 5, pSplit, 14);

  // Top-Right: Two Subgroup Panels (BOTH show B winning +5%!)
  const rx = 640, pw = 528, ph = 460, pgap = 32;
  if (pRet > 0.01) {
    V.drawCard(ctx, rx, 48, pw, ph, { accent: C.EMERALD, accentSide: 'top', alpha: pRet });
    V.drawBadge(ctx, rx + 26, 74, '分层 1 · 老用户', C.EMERALD_TINT, C.EMERALD, 16, 14);
    V.drawCheckIcon(ctx, rx + pw - 42, 92, 18, C.EMERALD, pRet);
    drawBarPair(rx, 108, pw, ph - 110, 80, 85, pRet, C.COBALT, C.EMERALD, '新版 B 胜出 (+5%)', C.EMERALD);
  }
  if (pNew > 0.01) {
    const nx = rx + pw + pgap;
    V.drawCard(ctx, nx, 48, pw, ph, { accent: C.EMERALD, accentSide: 'top', alpha: pNew });
    V.drawBadge(ctx, nx + 26, 74, '分层 2 · 新用户', C.EMERALD_TINT, C.EMERALD, 16, 14);
    V.drawCheckIcon(ctx, nx + pw - 42, 92, 18, C.EMERALD, pNew);
    drawBarPair(nx, 108, pw, ph - 110, 30, 35, pNew, C.COBALT, C.EMERALD, '新版 B 同样胜出 (+5%)', C.EMERALD);
  }

  // Bottom-Right: Confounding Traffic Mix + Simpson's Paradox Callout
  const my = 536, mw = pw * 2 + pgap, mh = 222;
  V.drawCard(ctx, rx, my, mw, mh, {
    fill: pName > 0.1 ? C.GOLD_TINT : '#FFFFFF',
    border: pName > 0.1 ? C.AMBER : C.BORDER_LIGHT, borderWidth: 2.2,
    accent: C.AMBER, accentSide: 'left', accentSize: 10, alpha: Math.max(0.2, pMix),
  });
  V.drawText(ctx, '隐藏变量：A / B 流量配比不均（B 组分到了更多低转化新用户）', rx + 34, my + 42, {
    size: 22, weight: 800, color: C.INK,
  });

  // Mini stacked traffic ratio bars
  const barW = 420;
  // A traffic: 44% returning, 56% new
  V.drawText(ctx, 'A 流量', rx + 34, my + 92, { size: 18, weight: 700, font: F.MONO, color: C.MUTED });
  V.roundRect(ctx, rx + 114, my + 78, barW * 0.44 * pMix, 26, 5); ctx.fillStyle = C.COBALT; ctx.fill();
  V.roundRect(ctx, rx + 114 + barW * 0.44 * pMix + 4, my + 78, barW * 0.56 * pMix, 26, 5); ctx.fillStyle = '#9BBCE3'; ctx.fill();
  // B traffic: 26% returning, 74% new
  V.drawText(ctx, 'B 流量', rx + 34, my + 132, { size: 18, weight: 700, font: F.MONO, color: C.MUTED });
  V.roundRect(ctx, rx + 114, my + 118, barW * 0.26 * pMix, 26, 5); ctx.fillStyle = C.EMERALD; ctx.fill();
  V.roundRect(ctx, rx + 114 + barW * 0.26 * pMix + 4, my + 118, barW * 0.74 * pMix, 26, 5); ctx.fillStyle = '#96D8BC'; ctx.fill();

  if (pName > 0.05) {
    V.drawBadge(ctx, rx + 580, my + 78, "辛普森悖论 · Simpson's Paradox", C.AMBER, '#FFFFFF', 20, 18);
  }
  if (pRep > 0.05) {
    V.drawText(ctx, '汇报之前，务必按关键维度拆开验！', rx + 580, my + 144, {
      size: 24, weight: 800, color: C.COBALT,
    });
  }
};

// =========================================================================
// ACT 5 — SCENE 15: three_gates [204.26 – 218.63] (paper)
// Cues: connect(204.26), gate1(207.979), gate2(211.996), gate3(215.938), stop(217.698)
// =========================================================================
window.SCENES.three_gates = function (ctx, W, H, beat, t) {
  const pConn = cueP(t, cueAt(beat, 'connect', 0), 0.6);
  const pG1 = cueP(t, cueAt(beat, 'gate1', 3.7), 0.65);
  const pG2 = cueP(t, cueAt(beat, 'gate2', 7.7), 0.65);
  const pG3 = cueP(t, cueAt(beat, 'gate3', 11.7), 0.65);
  const pStop = cueP(t, cueAt(beat, 'stop', 13.4), 0.65);

  // Input chip on far left
  V.drawCard(ctx, 44, 240, 152, 180, { fill: '#1C2029', border: '#313746', alpha: pConn });
  V.drawText(ctx, '输入', 120, 296, { size: 18, weight: 700, color: C.LIGHT_MUTED, align: 'center' });
  V.drawText(ctx, '复杂问题', 120, 344, { size: 28, weight: 800, font: F.SERIF, color: C.IVORY, align: 'center' });
  V.drawArrow(ctx, 200, 330, 248, 330, C.INK, 4, pConn, 13);

  const gates = [
    {
      p: Math.max(0.18, pG1), num: 'GATE 01', title: '锚定已知', color: C.COBALT, tint: C.COBALT_TINT,
      bullets: ['先扫问题，确立聚光灯', '建立三栏账本（已知/未知/边界）', '圈出否定词与隐含前提'],
    },
    {
      p: Math.max(0.18, pG2), num: 'GATE 02', title: '原子推进', color: C.EMERALD, tint: C.EMERALD_TINT,
      bullets: ['拆成 3–5 个里程碑 DAG', '外置状态卡，工作记忆 O(1)', '熔断器：能验就验，禁空想'],
    },
    {
      p: Math.max(0.18, pG3), num: 'GATE 03', title: '实时探针', color: C.CRIMSON, tint: C.CRIMSON_TINT,
      bullets: ['量纲单位 & 极端边界', '反例主动攻击当前假设', '具体数回代 & 警惕“显然”'],
    },
  ];

  const gw = 396, gh = 492, ggap = 56, startX = 258, gy = 74;
  gates.forEach((g, idx) => {
    const x = startX + idx * (gw + ggap);
    const active = g.p > 0.5;
    V.drawCard(ctx, x, gy, gw, gh, {
      accent: g.color, accentSide: 'top', accentSize: 10,
      border: active ? g.color : C.BORDER_LIGHT, borderWidth: active ? 2.6 : 1.5, alpha: g.p,
    });
    V.drawBadge(ctx, x + 28, gy + 32, g.num, g.tint, g.color, 16, 14);
    V.drawText(ctx, g.title, x + 28, gy + 106, { size: 38, weight: 800, font: F.SERIF, color: C.INK });
    g.bullets.forEach((b, bi) => {
      const by = gy + 184 + bi * 92;
      V.drawCard(ctx, x + 24, by, gw - 48, 72, { fill: '#FAF8F4', border: C.BORDER_LIGHT, shadow: false, r: 10 });
      V.drawCheckIcon(ctx, x + 52, by + 36, 13, g.color, g.p);
      V.drawText(ctx, b, x + 78, by + 36, { size: 19, weight: 700, color: C.INK });
    });

    if (idx < 2) {
      V.drawArrow(ctx, x + gw + 8, 330, x + gw + ggap - 8, 330, C.INK, 4, gates[idx + 1].p, 13);
    }
  });

  // Output Verified Conclusion Chip on far right
  const outX = startX + 3 * gw + 2 * ggap + 42;
  V.drawArrow(ctx, outX - 38, 330, outX - 4, 330, C.EMERALD, 4, pStop, 13);
  V.drawCard(ctx, outX, 240, 142, 180, {
    fill: C.EMERALD_TINT, border: C.EMERALD, borderWidth: 2.5, alpha: Math.max(0.2, pStop),
  });
  V.drawCheckIcon(ctx, outX + 71, 298, 22, C.EMERALD, pStop);
  V.drawText(ctx, '可靠结论', outX + 71, 358, { size: 26, weight: 800, font: F.SERIF, color: C.EMERALD, align: 'center' });

  // Bottom Continuous Feedback Verification Loop Arrow (Gate 3 -> Gate 1/2)
  if (pG3 > 0.1) {
    const pLoopDraw = Math.max(pG3, pStop);
    const fy = 668;
    const g3x = startX + 2 * (gw + ggap) + gw / 2;
    const g1x = startX + gw / 2;
    ctx.save();
    ctx.strokeStyle = C.CRIMSON; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(g3x, gy + gh + 10);
    ctx.lineTo(g3x, fy);
    ctx.lineTo(lerp(g3x, g1x, pLoopDraw), fy);
    ctx.stroke();
    ctx.restore();
    if (pLoopDraw > 0.6) {
      V.drawArrow(ctx, g1x, fy, g1x, gy + gh + 12, C.CRIMSON, 4, clamp01((pLoopDraw - 0.6) * 2.5), 13);
    }
    V.drawCard(ctx, W * 0.5 - 320, fy - 28, 640, 56, {
      fill: C.CRIMSON_TINT, border: C.CRIMSON, borderWidth: 2, shadow: false, r: 28, alpha: pLoopDraw,
    });
    V.drawText(ctx, '探针发现异常 → 当场拦截修正（绝不带病进入下一步）', W * 0.5, fy, {
      size: 21, weight: 800, color: C.CRIMSON, align: 'center',
    });
  }
};

// =========================================================================
// ACT 5 — SCENE 16: full_circle [219.08 – 228.63] (paper)
// Cues: tangle(219.08), rails(220.754), see(222.005), land(223.65), quote(225.589), final(226.992)
// =========================================================================
window.SCENES.full_circle = function (ctx, W, H, beat, t) {
  const pTan = cueP(t, cueAt(beat, 'tangle', 0), 0.7);
  const pRail = cueP(t, cueAt(beat, 'rails', 1.7), 1.1);
  const pSee = cueP(t, cueAt(beat, 'see', 2.9), 0.55);
  const pLand = cueP(t, cueAt(beat, 'land', 4.6), 0.55);
  const pQuote = cueP(t, cueAt(beat, 'quote', 6.5), 0.7);
  const pFinal = cueP(t, cueAt(beat, 'final', 7.9), 0.6);

  // Upper Morph Canvas: Act I Tangled Crimson Storm -> 3 Precision Parallel Rails
  const railYs = [132, 224, 316];
  const railCols = [C.COBALT, C.EMERALD, C.AMBER];
  const xL = 70, xMid = 590, xR = W - 70;

  for (let i = 0; i < 12; i++) {
    const targetTrack = i % 3;
    const ty = railYs[targetTrack];
    const col = railCols[targetTrack];
    ctx.save();
    ctx.beginPath();
    const steps = 64;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const x = lerp(xL, xR, u);
      // Chaos amplitude fades smoothly from left to right AND weakens as pRail rises
      const leftChaos = Math.max(0, 1 - (x - xL) / (xMid - xL));
      const amp = 115 * leftChaos * leftChaos * lerp(1, 0.72, pRail);
      const yChaos = 224 + Math.sin(u * 14 + i * 1.7 + t * 1.1) * amp + Math.cos(u * 9 - i * 2.1) * amp * 0.45;
      const yClean = ty + (i - 5.5) * 0.6;
      const y = lerp(yChaos, yClean, easeOutCubic(clamp01((u - 0.12) / 0.36)) * pRail);
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    const grad = ctx.createLinearGradient(xL, 0, xR, 0);
    grad.addColorStop(0, C.CRIMSON);
    grad.addColorStop(0.32, C.CRIMSON);
    grad.addColorStop(0.55, col);
    grad.addColorStop(1, col);
    ctx.strokeStyle = grad;
    ctx.globalAlpha = lerp(0.55, 0.85, pRail) * pTan;
    ctx.lineWidth = i < 3 ? 4.2 : 1.8;
    ctx.stroke();
    ctx.restore();
  }

  // Gliding light pulses on the 3 tamed rails
  if (pRail > 0.4) {
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.38 + k * 0.33) % 1);
      const px = lerp(xMid + 40, xR - 30, u);
      ctx.beginPath();
      ctx.arc(px, railYs[k], 7, 0, TAU);
      ctx.fillStyle = railCols[k];
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, railYs[k], 14, 0, TAU);
      ctx.strokeStyle = railCols[k];
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Two Milestone Chips locking onto the precision rails
  if (pSee > 0.01) {
    V.drawCard(ctx, 680, 174, 340, 100, {
      fill: '#FFFFFF', border: C.COBALT, borderWidth: 2.5, alpha: pSee,
    });
    V.drawCheckIcon(ctx, 728, 224, 20, C.COBALT, pSee);
    V.drawText(ctx, '看清，再出发', 766, 224, { size: 30, weight: 800, font: F.SERIF, color: C.INK });
  }
  if (pLand > 0.01) {
    V.drawCard(ctx, 1140, 174, 340, 100, {
      fill: '#FFFFFF', border: C.EMERALD, borderWidth: 2.5, alpha: pLand,
    });
    V.drawCheckIcon(ctx, 1188, 224, 20, C.EMERALD, pLand);
    V.drawText(ctx, '落地，再前进', 1226, 224, { size: 30, weight: 800, font: F.SERIF, color: C.INK });
  }

  // Lower Centerpiece Closing Quote Card
  if (pQuote > 0.01) {
    const qx = 178, qy = 438, qw = W - 356, qh = 316;
    V.drawCard(ctx, qx, qy + (1 - pQuote) * 32, qw, qh, {
      fill: '#FFFFFF', border: C.INK, borderWidth: 2.5, r: 22, alpha: pQuote,
    });
    const cy = qy + (1 - pQuote) * 32;
    V.drawSelectionBox(ctx, qx - 8, cy - 8, qw + 16, qh + 16, pFinal, C.COBALT);
    V.drawHighlightSweep(ctx, W * 0.5 - 460, cy + 132, 920, 26, pQuote, 'rgba(242,193,78,0.48)');
    V.drawText(ctx, '真正快的推理，是每一步都不用重来。', W * 0.5, cy + 124, {
      size: 52, weight: 900, font: F.SERIF, color: C.INK, align: 'center',
    });
    const endTags = [
      { text: '01 看清已知', bg: C.COBALT_TINT, fg: C.COBALT },
      { text: '02 步步落地', bg: C.EMERALD_TINT, fg: C.EMERALD },
      { text: '03 当场抓错', bg: C.CRIMSON_TINT, fg: C.CRIMSON },
    ];
    ctx.save();
    ctx.font = `700 20px ${F.SANS}`;
    const widths = endTags.map((tg) => ctx.measureText(tg.text).width + 40);
    ctx.restore();
    const gap = 28;
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * 2;
    let bx = W * 0.5 - totalW / 2;
    endTags.forEach((tg, i) => {
      V.drawBadge(ctx, bx, cy + 206, tg.text, tg.bg, tg.fg, 20, 20);
      bx += widths[i] + gap;
    });
  }
};
})();
