(() => {
'use strict';
const V = window.V;
const { C, F, TAU, clamp01, lerp, easeOutCubic, easeOutBack, cueP, hash, cueAt } = V;

// =========================================================================
// ACT 2 — SCENE 02: read_goal_first [19.85 – 33.12]
// Cues: fork(20.825), pick(23.581), prob(27.803), max(28.632), root(30.099), spotlight(32.459)
// =========================================================================
window.SCENES.read_goal_first = function (ctx, W, H, beat, t) {
  const pEnter = cueP(t, beat.start, 0.5);
  const pFork = cueP(t, cueAt(beat, 'fork', 1.0), 0.6);
  const pPick = cueP(t, cueAt(beat, 'pick', 3.7), 0.65);
  const pProb = cueP(t, cueAt(beat, 'prob', 7.9), 0.45);
  const pMax = cueP(t, cueAt(beat, 'max', 8.8), 0.45);
  const pRoot = cueP(t, cueAt(beat, 'root', 10.2), 0.45);
  const pSpot = cueP(t, cueAt(beat, 'spotlight', 12.6), 0.85);

  // Left: Dense 500-word problem sheet
  const docX = 56, docY = 58, docW = 790, docH = 688;
  V.drawCard(ctx, docX, docY, docW, docH, { accent: C.MUTED, accentSide: 'top', alpha: pEnter });
  V.drawBadge(ctx, docX + 30, docY + 28, '题干正文 · 500 字复杂背景', '#EAE4DA', C.MUTED, 16, 14);

  const keyLines = [
    { row: 2, text: '关键前提：样本总体基准率仅 0.1%', col: C.COBALT },
    { row: 6, text: '硬性约束：仅统计工作日非维护时段', col: C.AMBER },
    { row: 10, text: '边界条件：不计空气阻力且数组非空', col: C.CRIMSON },
  ];
  const keyMap = new Map(keyLines.map((k) => [k.row, k]));

  for (let r = 0; r < 12; r++) {
    const ry = docY + 92 + r * 44;
    const isKey = keyMap.has(r);
    if (isKey && pSpot > 0.15) {
      const k = keyMap.get(r);
      V.drawHighlightSweep(ctx, docX + 30, ry - 4, docW - 60, 32, pSpot, 'rgba(242,193,78,0.42)');
      V.drawText(ctx, k.text, docX + 42, ry + 12, { size: 22, weight: 700, color: k.col });
    } else {
      const dim = isKey ? 1 : lerp(1, 0.22, pSpot);
      ctx.save();
      ctx.globalAlpha = dim * pEnter;
      const w1 = (docW - 80) * (0.62 + 0.34 * hash(r * 11 + 2));
      V.roundRect(ctx, docX + 34, ry + 4, w1, 14, 7);
      ctx.fillStyle = isKey ? '#B8B0A4' : '#D9D2C5';
      ctx.fill();
      ctx.restore();
    }
  }

  // Bottom question block inside document
  const qY = docY + docH - 102;
  V.drawCard(ctx, docX + 26, qY, docW - 52, 76, {
    fill: pPick > 0.1 ? C.COBALT_TINT : '#F6F2EA',
    border: pPick > 0.1 ? C.COBALT : C.BORDER_LIGHT,
    borderWidth: pPick > 0.1 ? 2.5 : 1.5,
    shadow: false,
  });
  V.drawText(ctx, '最后的问题：请问最终要求解的目标是什么？', docX + 50, qY + 38, {
    size: 23, weight: 800, color: pPick > 0.1 ? C.COBALT : C.INK,
  });
  if (pPick > 0) {
    V.drawSelectionBox(ctx, docX + 22, qY - 4, docW - 44, 84, pPick, C.COBALT);
  }

  // Translucent golden spotlight beam sweeping from right target box onto left document
  if (pSpot > 0.01) {
    ctx.save();
    const grad = ctx.createLinearGradient(960, 420, docX + 120, 340);
    grad.addColorStop(0, `rgba(242, 193, 78, ${0.42 * pSpot})`);
    grad.addColorStop(1, `rgba(242, 193, 78, ${0.06 * pSpot})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(950, 365);
    ctx.lineTo(docX + 20, docY + 100);
    ctx.lineTo(docX + 20, docY + 565);
    ctx.lineTo(950, 465);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Right panel: Decision fork + Goal-first spotlight filter
  const rx = 928, rw = 792;
  // Fork card at top right
  V.drawCard(ctx, rx, 58, rw, 192, { accent: C.GOLD, accentSide: 'left', alpha: pFork });
  V.drawText(ctx, '阅读顺序分叉', rx + 34, 100, { size: 19, weight: 700, color: C.MUTED });
  // Option A (crossed out after pick)
  V.drawCard(ctx, rx + 32, 128, 340, 92, {
    fill: '#F7F3EC', border: C.BORDER_LIGHT, shadow: false, alpha: lerp(1, 0.38, pPick),
  });
  V.drawText(ctx, '从头通读题干', rx + 202, 174, { size: 24, weight: 700, color: C.MUTED, align: 'center' });
  if (pPick > 0.3) {
    ctx.save();
    ctx.strokeStyle = C.CRIMSON;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rx + 66, 174);
    ctx.lineTo(rx + 66 + 272 * pPick, 174);
    ctx.stroke();
    ctx.restore();
  }
  // Option B (locked with cobalt handles!)
  V.drawCard(ctx, rx + 408, 128, 352, 92, {
    fill: pPick > 0.1 ? C.COBALT_TINT : '#FFFFFF',
    border: pPick > 0.1 ? C.COBALT : C.BORDER_LIGHT,
    borderWidth: 2.5,
    shadow: false,
  });
  V.drawLensIcon(ctx, rx + 450, 174, 18, C.COBALT);
  V.drawText(ctx, '先读问题 (3–5秒)', rx + 486, 174, { size: 25, weight: 800, color: C.COBALT });
  if (pPick > 0) {
    V.drawSelectionBox(ctx, rx + 404, 124, 360, 100, pPick, C.COBALT);
  }

  // Middle right: 3 Target Filter Chips
  const targets = [
    { p: pProb, title: '求概率', sub: '基准率 · 条件事件', color: C.COBALT, tint: C.COBALT_TINT },
    { p: pMax, title: '求最大值', sub: '目标函数 · 边界极值', color: C.EMERALD, tint: C.EMERALD_TINT },
    { p: pRoot, title: '找根因', sub: '异常指标 · 变更窗口', color: C.CRIMSON, tint: C.CRIMSON_TINT },
  ];
  const cw = 248, cgap = 24;
  targets.forEach((tg, i) => {
    if (tg.p <= 0.001) return;
    const cx = rx + i * (cw + cgap);
    const cy = 286 + (1 - tg.p) * 32;
    V.drawCard(ctx, cx, cy, cw, 198, { accent: tg.color, accentSide: 'top', alpha: tg.p });
    V.drawBadge(ctx, cx + 22, cy + 28, `TARGET 0${i + 1}`, tg.tint, tg.color, 14, 12);
    V.drawText(ctx, tg.title, cx + 22, cy + 98, { size: 32, weight: 800, font: F.SERIF, color: C.INK });
    V.drawText(ctx, tg.sub, cx + 22, cy + 148, { size: 18, weight: 600, color: C.MUTED });
  });

  // Bottom right: Spotlight Principle card
  if (pSpot > 0.01) {
    const sy = 524 + (1 - pSpot) * 28;
    V.drawCard(ctx, rx, sy, rw, 220, {
      fill: C.GOLD_TINT, border: C.AMBER, borderWidth: 2.5, accent: C.GOLD, accentSide: 'left', accentSize: 10, alpha: pSpot,
    });
    V.drawBadge(ctx, rx + 34, sy + 28, '核心机制 · 聚光灯效应', C.AMBER, '#FFFFFF', 16, 14);
    V.drawText(ctx, '目标 = 大脑的聚光灯过滤器', rx + 34, sy + 104, {
      size: 36, weight: 800, font: F.SERIF, color: C.INK,
    });
    V.drawText(ctx, '带着目标回扫题干：无关背景自动暗淡，关键已知量自动发光。', rx + 34, sy + 162, {
      size: 22, weight: 600, color: C.MUTED,
    });
  }
};

// =========================================================================
// ACT 2 — SCENE 03: three_ledgers [33.57 – 44.05]
// Cues: reread(34.642), known(37.55), unknown(38.404), bounds(39.195), negation(40.663), premise(42.232)
// =========================================================================
window.SCENES.three_ledgers = function (ctx, W, H, beat, t) {
  const pReread = cueP(t, cueAt(beat, 'reread', 1.0), 0.7);
  const pKnown = cueP(t, cueAt(beat, 'known', 3.9), 0.55);
  const pUnknown = cueP(t, cueAt(beat, 'unknown', 4.8), 0.55);
  const pBounds = cueP(t, cueAt(beat, 'bounds', 5.6), 0.55);
  const pNeg = cueP(t, cueAt(beat, 'negation', 7.1), 0.55);
  const pPrem = cueP(t, cueAt(beat, 'premise', 8.6), 0.55);

  // Left: Scanning problem document with moving cobalt laser scanline
  const dx = 48, dy = 52, dw = 440, dh = 520;
  V.drawCard(ctx, dx, dy, dw, dh, { accent: C.COBALT, accentSide: 'top' });
  V.drawText(ctx, '带着目标精读题干', dx + 28, dy + 42, { size: 24, weight: 800, font: F.SERIF, color: C.INK });
  for (let i = 0; i < 9; i++) {
    const ly = dy + 94 + i * 42;
    const lw = (dw - 72) * (0.55 + 0.42 * hash(i * 5 + 3));
    const hi = i === 1 || i === 4 || i === 7;
    V.roundRect(ctx, dx + 28, ly, lw, 16, 8);
    ctx.fillStyle = hi ? 'rgba(36,114,193,0.34)' : '#E5DFD5';
    ctx.fill();
  }
  // Laser scanline moving deterministically
  const scanPhase = ((t - beat.start) * 0.45) % 1;
  const scanY = lerp(dy + 74, dy + dh - 36, scanPhase);
  ctx.save();
  ctx.strokeStyle = C.COBALT;
  ctx.lineWidth = 3;
  ctx.shadowColor = C.COBALT;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(dx + 16, scanY);
  ctx.lineTo(dx + dw - 16, scanY);
  ctx.stroke();
  ctx.restore();

  // Connecting arrow to 3 ledger columns
  V.drawArrow(ctx, dx + dw + 14, dy + dh / 2, 548, dy + dh / 2, C.COBALT, 4, pReread, 14);

  // Right: 3 Ledger Columns
  const cols = [
    {
      p: pKnown, num: '01', title: '已知量', en: 'GIVEN', color: C.COBALT, tint: C.COBALT_TINT,
      items: ['输入数值与参数', '先验基准概率', '已观测到的事实'],
    },
    {
      p: pUnknown, num: '02', title: '未知量', en: 'UNKNOWN', color: C.AMBER, tint: C.GOLD_TINT,
      items: ['最终输出变量', '严格单位与口径', '成功判定标准'],
    },
    {
      p: pBounds, num: '03', title: '隐含边界', en: 'BOUNDS', color: C.CRIMSON, tint: C.CRIMSON_TINT,
      items: ['生效前提与范围', '极端零值 / 上限', '否定与排除条款'],
    },
  ];
  const colW = 368, colGap = 28, colStart = 562, colY = 52, colH = 520;
  cols.forEach((c, idx) => {
    const x = colStart + idx * (colW + colGap);
    const y = colY + (1 - c.p) * 34;
    if (c.p <= 0.001) return;
    V.drawCard(ctx, x, y, colW, colH, { accent: c.color, accentSide: 'top', accentSize: 9, alpha: c.p });
    V.drawBadge(ctx, x + 26, y + 30, `${c.num} · ${c.en}`, c.tint, c.color, 15, 14);
    V.drawText(ctx, c.title, x + 26, y + 104, { size: 38, weight: 800, font: F.SERIF, color: C.INK });
    c.items.forEach((item, j) => {
      const iy = y + 178 + j * 102;
      V.drawCard(ctx, x + 24, iy, colW - 48, 78, {
        fill: '#FAF8F4', border: C.BORDER_LIGHT, shadow: false,
      });
      ctx.beginPath();
      ctx.arc(x + 50, iy + 39, 7, 0, TAU);
      ctx.fillStyle = c.color;
      ctx.fill();
      V.drawText(ctx, item, x + 74, iy + 39, { size: 22, weight: 600, color: C.INK });
    });
  });

  // Bottom High-Risk Keyword Strip (cues.negation & cues.premise)
  const by = 608, bh = 150;
  V.drawCard(ctx, 48, by, W - 96, bh, {
    fill: '#FFFFFF', border: pNeg > 0.1 ? C.CRIMSON : C.BORDER_LIGHT, borderWidth: 2,
    accent: C.CRIMSON, accentSide: 'left', accentSize: 9, alpha: Math.max(0.25, pNeg),
  });
  V.drawWarnIcon(ctx, 98, by + bh / 2, 22, C.CRIMSON);
  V.drawText(ctx, '高危否定词 & 隐含前提（必须圈出！）', 138, by + 46, {
    size: 24, weight: 800, color: C.CRIMSON,
  });
  const chips = [
    { label: '“非空”', p: pNeg },
    { label: '“不计阻力”', p: pNeg },
    { label: '“仅限工作日”', p: pPrem },
    { label: '“至少一次”', p: pPrem },
    { label: '“排除维护窗”', p: pPrem },
  ];
  chips.forEach((ch, idx) => {
    const cx = 140 + idx * 308;
    const cy = by + 84;
    if (ch.p <= 0.01) return;
    V.drawHighlightSweep(ctx, cx, cy, 240, 42, ch.p, 'rgba(242,193,78,0.52)');
    V.drawText(ctx, ch.label, cx + 120, cy + 21, { size: 24, weight: 800, color: C.INK, align: 'center' });
    // Hand-drawn style crimson oval around each keyword
    ctx.save();
    ctx.strokeStyle = C.CRIMSON;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(cx + 120, cy + 21, 126, 26, -0.03, 0, TAU * ch.p);
    ctx.stroke();
    ctx.restore();
  });
};

// =========================================================================
// ACT 2 — SCENE 04: bayes_question [44.50 – 57.67]
// Cues: rate(47.256), accuracy(49.093), ask(52.996), intuition(55.381)
// =========================================================================
window.SCENES.bayes_question = function (ctx, W, H, beat, t) {
  const pEnter = cueP(t, beat.start, 0.5);
  const pRate = cueP(t, cueAt(beat, 'rate', 2.7), 0.55);
  const pAcc = cueP(t, cueAt(beat, 'accuracy', 4.6), 0.55);
  const pAsk = cueP(t, cueAt(beat, 'ask', 8.5), 0.6);
  const pInt = cueP(t, cueAt(beat, 'intuition', 10.9), 0.6);

  // Left: Clinical Lab Dossier Card
  const lx = 58, ly = 54, lw = 1040, lh = 696;
  V.drawCard(ctx, lx, ly, lw, lh, { accent: C.COBALT, accentSide: 'top', accentSize: 10, alpha: pEnter });
  V.drawBadge(ctx, lx + 38, ly + 36, 'REAL-WORLD PROBLEM 01 · 医学筛查贝叶斯陷阱', C.COBALT_TINT, C.COBALT, 16, 16);
  V.drawText(ctx, '医院罕见病检测报告', lx + 38, ly + 114, { size: 42, weight: 800, font: F.SERIF, color: C.INK });

  // Two large metric boxes
  const my = ly + 178, mw = 460, mh = 230;
  // Metric 1: Base rate 0.1%
  if (pRate > 0.01) {
    V.drawCard(ctx, lx + 38, my, mw, mh, {
      fill: C.GOLD_TINT, border: C.AMBER, borderWidth: 2, shadow: false, alpha: pRate,
    });
    V.drawText(ctx, '已知条件 1 · 罕见病发病率（基准率）', lx + 64, my + 44, { size: 20, weight: 700, color: C.AMBER });
    V.drawText(ctx, '0.1%', lx + 64, my + 128, { size: 84, weight: 900, font: F.MONO, color: C.INK });
    V.drawText(ctx, '每 1,000 人中约 1 人患病', lx + 64, my + 196, { size: 20, weight: 600, color: C.MUTED });
  }
  // Metric 2: Accuracy 99%
  if (pAcc > 0.01) {
    V.drawCard(ctx, lx + 38 + mw + 44, my, mw, mh, {
      fill: C.COBALT_TINT, border: C.COBALT, borderWidth: 2, shadow: false, alpha: pAcc,
    });
    V.drawText(ctx, '已知条件 2 · 检测试剂准确率', lx + 64 + mw + 44, my + 44, { size: 20, weight: 700, color: C.COBALT });
    V.drawText(ctx, '99%', lx + 64 + mw + 44, my + 128, { size: 84, weight: 900, font: F.MONO, color: C.COBALT });
    V.drawText(ctx, '无论患病或健康，判对概率 99%', lx + 64 + mw + 44, my + 196, { size: 20, weight: 600, color: C.MUTED });
  }

  // Target Question Box
  if (pAsk > 0.01) {
    const qy = ly + 462;
    V.drawCard(ctx, lx + 38, qy, lw - 76, 176, {
      fill: '#FFFFFF', border: C.COBALT, borderWidth: 2.5, shadow: false, alpha: pAsk,
    });
    V.drawBadge(ctx, lx + 64, qy + 24, '锁定目标问题', C.COBALT, '#FFFFFF', 16, 14);
    V.drawText(ctx, '已知你查出阳性，你真正患病的概率是多少？', lx + 64, qy + 92, {
      size: 32, weight: 800, font: F.SERIF, color: C.INK,
    });
    V.drawText(ctx, '求 P(患病 | 阳性)  ≠  P(阳性 | 患病)', lx + 64, qy + 142, {
      size: 24, weight: 700, font: F.MONO, color: C.COBALT,
    });
    V.drawSelectionBox(ctx, lx + 34, qy - 4, lw - 68, 184, pAsk, C.COBALT);
  }

  // Right: Giant tilted crimson intuition stamp
  if (pInt > 0.01) {
    const cx = 1435, cy = 400;
    const sc = lerp(1.5, 1.0, easeOutBack(pInt));
    ctx.save();
    ctx.globalAlpha = clamp01(pInt * 1.5);
    ctx.translate(cx, cy);
    ctx.rotate(-0.09);
    ctx.scale(sc, sc);
    V.drawCard(ctx, -260, -210, 520, 420, {
      fill: C.CRIMSON_TINT, border: C.CRIMSON, borderWidth: 5, r: 22,
    });
    V.drawWarnIcon(ctx, 0, -124, 34, C.CRIMSON);
    V.drawText(ctx, '直觉脱口而出', 0, -56, { size: 30, weight: 800, color: C.CRIMSON, align: 'center' });
    V.drawText(ctx, '99% ?', 0, 48, { size: 112, weight: 900, font: F.MONO, color: C.CRIMSON, align: 'center' });
    V.drawText(ctx, '直接把“准确率”当成“患病率”！', 0, 146, { size: 22, weight: 700, color: C.INK, align: 'center' });
    ctx.restore();
  }
};

// =========================================================================
// ACT 2 — SCENE 05: bayes_dots [58.12 – 71.42]
// Cues: grid(58.12), true_pos(60.595), false_pos(63.184), collect(64.677), answer(67.203), base_rate(69.257)
// =========================================================================
window.SCENES.bayes_dots = function (ctx, W, H, beat, t) {
  const pGrid = cueP(t, cueAt(beat, 'grid', 0), 0.9);
  const pTP = cueP(t, cueAt(beat, 'true_pos', 2.4), 0.55);
  const pFP = cueP(t, cueAt(beat, 'false_pos', 5.0), 0.75);
  const pCol = cueP(t, cueAt(beat, 'collect', 6.5), 0.7);
  const pAns = cueP(t, cueAt(beat, 'answer', 9.0), 0.6);
  const pBase = cueP(t, cueAt(beat, 'base_rate', 11.1), 0.6);

  // Left: 40 x 25 = 1,000-person precision dot matrix
  const gx = 44, gy = 48, gw = 1020, gh = 710;
  V.drawCard(ctx, gx, gy, gw, gh, { accent: C.COBALT, accentSide: 'top' });
  V.drawText(ctx, '1,000 名受检者样本点阵（40 × 25）', gx + 32, gy + 44, {
    size: 26, weight: 800, font: F.SERIF, color: C.INK,
  });

  // Legend top right of grid card
  ctx.beginPath(); ctx.arc(gx + 640, gy + 44, 7, 0, TAU); ctx.fillStyle = C.CRIMSON; ctx.fill();
  V.drawText(ctx, '真阳性 1人', gx + 658, gy + 44, { size: 17, weight: 700, color: C.CRIMSON });
  ctx.beginPath(); ctx.arc(gx + 800, gy + 44, 7, 0, TAU); ctx.fillStyle = C.AMBER; ctx.fill();
  V.drawText(ctx, '假阳性 ~10人', gx + 818, gy + 44, { size: 17, weight: 700, color: C.AMBER });

  // Deterministic 10 false-positive indices spread neatly across grid
  const fpIndices = new Set([67, 142, 231, 354, 488, 563, 675, 742, 839, 952]);
  const cols = 40, rows = 25;
  const padX = 36, padTop = 86;
  const cellX = (gw - padX * 2) / (cols - 1);
  const cellY = (gh - padTop - 38) / (rows - 1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const reveal = clamp01((pGrid * 1.25) - (c / cols) * 0.25);
      if (reveal <= 0.01) continue;
      const x = gx + padX + c * cellX;
      const y = gy + padTop + r * cellY;
      const isTP = idx === 0;
      const isFP = fpIndices.has(idx);

      let rad = 5.2 * reveal;
      let fill = pCol > 0.2 ? 'rgba(180,173,162,0.34)' : '#C8C0B4';

      if (isTP && pTP > 0.01) {
        rad = lerp(5.2, 10.5, pTP);
        fill = C.CRIMSON;
        // Pulsing halo
        const pulse = 1 + 0.22 * Math.sin(t * 7);
        ctx.beginPath();
        ctx.arc(x, y, 16 * pTP * pulse, 0, TAU);
        ctx.strokeStyle = `rgba(217,56,41,${0.7 * pTP})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (isFP && pFP > 0.01) {
        rad = lerp(5.2, 8.8, pFP);
        fill = C.AMBER;
        ctx.beginPath();
        ctx.arc(x, y, 13 * pFP, 0, TAU);
        ctx.strokeStyle = `rgba(201,130,18,${0.55 * pFP})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  // Right: Positive-tray collection & 9.0% reveal card
  const rx = 1104, ry = 48, rw = 628, rh = 710;
  V.drawCard(ctx, rx, ry, rw, rh, { accent: C.EMERALD, accentSide: 'top' });
  V.drawBadge(ctx, rx + 32, ry + 32, '只看所有“阳性”样本', C.EMERALD_TINT, C.EMERALD, 16, 14);

  // 11-dot positive tray
  if (pCol > 0.01) {
    V.drawCard(ctx, rx + 32, ry + 92, rw - 64, 152, {
      fill: '#FAF7F1', border: C.BORDER_LIGHT, shadow: false, alpha: pCol,
    });
    V.drawText(ctx, '总计 11 个阳性 = 1 个真患病 + 10 个健康误报', rx + 54, ry + 126, {
      size: 20, weight: 700, color: C.INK,
    });
    for (let i = 0; i < 11; i++) {
      const k = clamp01(pCol * 1.4 - i * 0.04);
      const dx = rx + 66 + i * 48;
      const dy = ry + 188;
      ctx.beginPath();
      ctx.arc(dx, dy, 16 * easeOutBack(k), 0, TAU);
      ctx.fillStyle = i === 0 ? C.CRIMSON : C.AMBER;
      ctx.fill();
      V.drawText(ctx, i === 0 ? '病' : '误', dx, dy + 1, {
        size: 14, weight: 800, color: '#FFFFFF', align: 'center',
      });
    }
  }

  // Giant hero answer: 1 / 11 ≈ 9.0%
  if (pAns > 0.01) {
    const ay = ry + 278;
    V.drawCard(ctx, rx + 32, ay, rw - 64, 174, {
      fill: C.COBALT_TINT, border: C.COBALT, borderWidth: 2.5, shadow: false, alpha: pAns,
    });
    V.drawText(ctx, '真实患病概率 P(患病 | 阳性)', rx + 56, ay + 36, { size: 20, weight: 700, color: C.COBALT });
    V.drawText(ctx, '1 / 11 ≈ 9.0%', rx + rw / 2, ay + 110, {
      size: 52, weight: 900, font: F.MONO, color: C.COBALT, align: 'center', maxWidth: rw - 104,
    });
  }

  // Dramatic 10x comparison bar (99% vs 9.0%)
  if (pBase > 0.01) {
    const by = ry + 486;
    V.drawText(ctx, '直觉 99%', rx + 36, by + 20, { size: 20, weight: 700, color: C.CRIMSON });
    V.roundRect(ctx, rx + 150, by + 6, 430 * pBase, 28, 7);
    ctx.fillStyle = C.CRIMSON;
    ctx.fill();

    V.drawText(ctx, '真相 9.0%', rx + 36, by + 72, { size: 20, weight: 800, color: C.COBALT });
    V.roundRect(ctx, rx + 150, by + 58, 430 * 0.091 * pBase, 28, 7);
    ctx.fillStyle = C.COBALT;
    ctx.fill();
    V.drawText(ctx, '相差 10 倍！', rx + 210, by + 72, { size: 22, weight: 900, color: C.CRIMSON });

    V.drawHighlightSweep(ctx, rx + 32, by + 118, rw - 64, 52, pBase, 'rgba(242,193,78,0.45)');
    V.drawText(ctx, '漏看 0.1% 基准率，逻辑起点就偏了 10 倍', rx + rw / 2, by + 144, {
      size: 22, weight: 800, color: C.INK, align: 'center',
    });
  }
};

// =========================================================================
// ACT 2 — SCENE 06: sla_filter [71.87 – 87.16]
// Cues: ticket(73.45), p99(77.8), mean_out(79.228), window(82.226), fade(84.356), key(85.338)
// =========================================================================
window.SCENES.sla_filter = function (ctx, W, H, beat, t) {
  const pTicket = cueP(t, cueAt(beat, 'ticket', 1.5), 0.6);
  const pP99 = cueP(t, cueAt(beat, 'p99', 5.9), 0.55);
  const pMean = cueP(t, cueAt(beat, 'mean_out', 7.3), 0.55);
  const pWin = cueP(t, cueAt(beat, 'window', 10.3), 0.55);
  const pFade = cueP(t, cueAt(beat, 'fade', 12.5), 0.65);
  const pKey = cueP(t, cueAt(beat, 'key', 13.5), 0.6);

  // Left: Engineering Slow-Query Ticket & SLA Contract Card
  const tx = 48, ty = 44, tw = 1034, th = 716;
  V.drawCard(ctx, tx, ty, tw, th, { alpha: Math.max(0.4, pTicket) });
  // Dark ticket header bar
  ctx.save();
  V.roundRect(ctx, tx, ty, tw, 76, 14);
  ctx.fillStyle = '#1E222C';
  ctx.fill();
  ctx.fillRect(tx, ty + 52, tw, 24);
  V.drawBadge(ctx, tx + 24, ty + 20, 'INC-4092', C.CRIMSON, '#FFFFFF', 15, 12);
  V.drawText(ctx, '结账服务慢查询工单 & 云服务 SLA 合同', tx + 150, ty + 38, {
    size: 24, weight: 700, color: C.IVORY,
  });
  ctx.restore();

  const rows = [
    { label: 'CPU 平均利用率', val: '42%（正常水位）', type: 'noise' },
    { label: '平均响应延迟 Avg', val: '18 ms', type: 'mean' },
    { label: '每秒请求量 QPS', val: '3,240 req/s', type: 'noise' },
    { label: 'P99 尾延迟（核心目标）', val: '1,840 ms', type: 'p99' },
    { label: 'JVM 堆内存占用', val: '61%', type: 'noise' },
    { label: '磁盘 I/O 等待占比', val: '12%', type: 'noise' },
    { label: 'SLA 可用性承诺', val: '月度 >= 99.9%', type: 'noise' },
    { label: '合同边界条款', val: '周日 02:00 计划维护窗口不计入', type: 'window' },
  ];

  rows.forEach((r, idx) => {
    const ry = ty + 96 + idx * 74;
    const isKeep = r.type === 'p99' || r.type === 'window';
    const alpha = isKeep ? 1 : lerp(1, 0.14, pFade);
    ctx.save();
    ctx.globalAlpha = alpha;

    const bg = (r.type === 'p99' && pP99 > 0.1) ? C.COBALT_TINT
      : ((r.type === 'window' && pWin > 0.1) ? C.GOLD_TINT : (idx % 2 === 0 ? '#FAF8F4' : '#FFFFFF'));
    V.drawCard(ctx, tx + 24, ry, tw - 48, 60, { fill: bg, border: C.BORDER_LIGHT, shadow: false, r: 10 });

    if (r.type === 'window' && pWin > 0.01) {
      V.drawHighlightSweep(ctx, tx + 34, ry + 8, tw - 68, 44, pWin, 'rgba(242,193,78,0.45)');
    }

    V.drawText(ctx, r.label, tx + 48, ry + 30, {
      size: 21, weight: isKeep ? 800 : 600,
      color: (r.type === 'p99' && pP99 > 0.1) ? C.COBALT : C.INK,
    });
    V.drawText(ctx, r.val, tx + tw - 54, ry + 30, {
      size: 22, weight: 800, font: F.MONO, align: 'right',
      color: (r.type === 'p99' && pP99 > 0.1) ? C.CRIMSON : (r.type === 'window' && pWin > 0.1 ? C.AMBER : C.MUTED),
    });

    if (r.type === 'p99' && pP99 > 0.01) {
      V.drawSelectionBox(ctx, tx + 20, ry - 4, tw - 40, 68, pP99, C.COBALT);
    }
    if (r.type === 'mean' && pMean > 0.01) {
      ctx.strokeStyle = C.CRIMSON;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tx + 40, ry + 30);
      ctx.lineTo(tx + 40 + (tw - 190) * pMean, ry + 30);
      ctx.stroke();
      V.drawBadge(ctx, tx + tw - 170, ry + 12, '干扰项', C.CRIMSON, '#FFFFFF', 15, 12);
    }
    ctx.restore();
  });

  // Right: Filtered Essential Constraints Card
  const rx = 1126, ry = 44, rw = 602, rh = 716;
  const kx = lerp(rx + 60, rx, pKey);
  V.drawCard(ctx, kx, ry, rw, rh, {
    accent: C.EMERALD, accentSide: 'top', accentSize: 10, alpha: Math.max(0.18, pKey),
  });
  V.drawBadge(ctx, kx + 32, ry + 34, '噪音退场 · 过滤 75% 干扰', C.EMERALD_TINT, C.EMERALD, 16, 14);
  V.drawText(ctx, '提取后的核心条件', kx + 32, ry + 108, {
    size: 36, weight: 800, font: F.SERIF, color: C.INK,
  });

  if (pP99 > 0.2) {
    V.drawCard(ctx, kx + 32, ry + 168, rw - 64, 180, {
      fill: C.COBALT_TINT, border: C.COBALT, borderWidth: 2, shadow: false, alpha: pP99,
    });
    V.drawCheckIcon(ctx, kx + 72, ry + 216, 18, C.COBALT, pP99);
    V.drawText(ctx, '目标指标（未知量）', kx + 104, ry + 216, { size: 20, weight: 700, color: C.COBALT });
    V.drawText(ctx, 'P99 尾延迟 = 1,840 ms', kx + 58, ry + 278, { size: 30, weight: 900, font: F.MONO, color: C.INK });
    V.drawText(ctx, '剔除平均延迟 Avg 掩盖的极端慢请求', kx + 58, ry + 322, { size: 18, weight: 600, color: C.MUTED });
  }

  if (pWin > 0.2) {
    V.drawCard(ctx, kx + 32, ry + 382, rw - 64, 180, {
      fill: C.GOLD_TINT, border: C.AMBER, borderWidth: 2, shadow: false, alpha: pWin,
    });
    V.drawCheckIcon(ctx, kx + 72, ry + 430, 18, C.AMBER, pWin);
    V.drawText(ctx, '合同边界（隐含约束）', kx + 104, ry + 430, { size: 20, weight: 700, color: C.AMBER });
    V.drawText(ctx, '计划维护窗口不计入 SLA', kx + 58, ry + 492, { size: 28, weight: 800, color: C.INK });
    V.drawText(ctx, '周日 02:00 波动直接排除，避免误判违约', kx + 58, ry + 536, { size: 18, weight: 600, color: C.MUTED });
  }

  if (pKey > 0.2) {
    const label = '先锁目标 + 划清边界 = 8 行变 2 行';
    ctx.save();
    ctx.font = `700 18px ${F.SANS}`;
    const bw = ctx.measureText(label).width + 40;
    ctx.restore();
    V.drawBadge(ctx, kx + (rw - bw) / 2, ry + 610, label, C.INK, '#FFFFFF', 18, 20);
  }
};
})();
