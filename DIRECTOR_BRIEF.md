# Director's Brief: 《如何高效、准确地进行逻辑推导》
**Style Archetype**: `paper-kinetic` (Opus 5.6 Vox-Editorial Kinetic Essay)
**Resolution & Frame Rate**: Native `1920×1080` @ `30 fps`
**Target Duration**: ~160–195 seconds (tight, high-signal, zero filler, 14–18 well-paced beats across 5 acts)
**Language**: Chinese narration (`zh-CN-YunyangNeural`, `rate="-2%"`, `pitch="-2Hz"`) + clean bilingual or Chinese bottom subtitles (never overlapping stage content)

## Core Topic & Required Pillars (All 3 Must Be Covered Deeply With Real-World Problems)

### Act I — Hook (`~15s`): 为什么聪明人也会在逻辑推导中“翻车”？
- Core insight: 逻辑失误很少源于“不够聪明”，而源于**无约束的大脑漫游**——还没看清条件就开跑、一口气在脑中推演十步（“雷霆大思考”）、以及直到最后才发现第一步就错了。
- Signature visual: 一张干净的题目/问题卡片在 `#141518` 暗底反转中炸裂成纠缠的红色思维乱线，随后被青蓝色工程网格收束为清晰的三阶推导仪表盘。

### Act II — Pillar 1 (`~45s`): 看清已知量——先读“问题”，还是先读“题干”？
- **Core Rule — 目标锚定双扫法 (Goal-Anchored Bidirectional Reading)**:
  1. **先用 3–5 秒扫“最后的问题/目标”**：明确最终输出类型、单位与约束（求最大值？求概率？定位根因？），给大脑装上“聚光灯过滤器”。
  2. **再带着目标精读题干，显式建立「已知量 · 未知量 · 隐含边界」三栏账本**：圈出硬约束、否定词、前提范围（如“非空”“仅限工作日”“在检测呈阳性的前提下”）。
- **Real-World Problem 1 (医学/贝叶斯筛查假阳性陷阱)**:
  - 某种罕见病发病率 `0.1%`，检测试剂准确率 `99%`。如果你查出阳性，你真正患病的概率是多少？
  - 没看清目标（求 `P(患病|阳性)` 还是 `P(阳性|患病)`）和漏掉先验已知量（`0.1%` 基准率），直觉会喊 `99%`；显式抽出 1000 人样本点阵（1 个真阳性 vs ~10 个假阳性），真实概率仅约 `9.0%`！
- **Real-World Problem 2 (职场/工程需求与 SLA 合同阅读)**:
  - 一份系统慢查询工单或云服务 SLA 合同里写满背景指标；先锁定目标指标（例如 `P99 尾延迟` 而非平均延迟，或“排除计划维护窗口”），瞬间过滤掉 80% 干扰信息，精准抓住关键已知条件。

### Act III — Pillar 2 (`~55s`): Long-Horizon Task——像 Agent 一样步步落地，避免“雷霆大思考”
- **What is “雷霆大思考” (Premature Branch Explosion / Overthinking Spiral)?**:
  - 在第 1 步还没验证时，就在脑子里同时模拟第 5 步、第 8 步的所有分支（分支数 $3^n$ 指数爆炸），工作记忆溢出、反复自我推翻、原地空转却零产出。
- **The Agent-Style Stepwise Protocol (如何拆解并详实可靠落实每一步)**:
  1. **把长任务拆成 3–5 个可验证的里程碑（Milestone DAG）**：每一步必须有**具体可检验的产物（Artifact / Invariant）**，而不是模糊的“思考一下”。
  2. **外置中间状态 + 单步闭环（Externalized State & Atomic Commit）**：把已确认结论落盘成检查点/状态卡，让每步工作记忆复杂度维持在 $O(1)$；一次只检验一个可证伪假设。
  3. **设置防“雷霆大思考”熔断器**：只要当前步骤具备最小验证条件，立刻执行验证并锁定结果，禁止跨步空想。
- **Real-World Problem 3 (线上生产故障排查 — 经典 Long-Horizon Engineering Task)**:
  - 某电商大促前发布新版本，结账接口延迟暴涨 10 倍。
  - 对比两种模式：
    - 左侧（暗底警示）：**雷霆大思考**——同时猜 GC、DNS、数据库锁、CDN、内核参数，盲改三处配置越改越乱。
    - 右侧（纸面精控）：**Agent 四步闭环**——`Step 1 锁定时间窗与影响面 (日志 Diff)` → `Step 2 二分隔离瓶颈层 (网关/应用/DB)` → `Step 3 最小复现并验证假设 (EXPLAIN 索引失效)` → `Step 4 灰度修复并监控回落`。每一步都产出确定证据并打勾锁定！

### Act IV — Pillar 3 (`~45s`): 在思考中实时发现错误（In-Flight Error Detection）
- Don't wait until the end to "check if it feels right" — embed 4 fast probes inside each step:
  1. **量纲与单位检验 (Dimensional & Unit Check)**
  2. **极端边界压力测试 (Boundary / Extreme-Case Probe: 0, 1, ∞)**
  3. **反例主动攻击 (Adversarial Counterexample)**
  4. **独立路径回代/费米估算 + 警惕“显然/大概”警报词**
- **Real-World Problem 4 (1999 NASA 火星气候轨道器坠毁 — $1.25 亿单位错误)**:
  - 承包商输出英制冲量 `lbf·s`，NASA 导航系统按公制 `N·s` 读取（相差 `4.45×`），一步简单的量纲探针本可挽回 1.25 亿美元的探测器。Visual: 火星轨道切入轨迹偏离动画 + 红色单位冲突高亮框。
- **Real-World Problem 5 (商业定价 / A/B 测试辛普森悖论 & 回代检验)**:
  - 促销定价“先涨 20% 再降 20% 等于原价？”——代入 100 元立刻回代现形：`100 → 120 → 96`（净亏 4%）；以及产品改版 A/B 测试中总体转化率下降但各分层全部上升的辛普森悖论——用分组极端值/不变量探针在汇报前当场揪出逻辑漏洞。

### Act V — Full-Circle Synthesis (`~18s`): 高效逻辑推导的三道闸门
- Summarize the complete closed-loop architecture:
  1. **Gate 1 锚定已知**：先扫目标，再立三栏账本（已知 / 未知 / 边界）
  2. **Gate 2 原子推进**：Agent 里程碑 + 外置状态，熔断“雷霆大思考”
  3. **Gate 3 实时探针**：量纲 · 极值 · 反例 · 回代，把错误拦截在当下
- Visual callback: 混沌红线彻底驯服为精准运转的三阶闭环仪表盘，定格收尾金句卡片。

## Technical & Design Contract
1. **Palette (`paper-kinetic`)**:
   - Paper canvas `#F8F4F0` with subtle dot grid (`24px`, `rgba(24,25,27,0.07)`)
   - Contrast obsidian flip `#141518` (used intentionally for Hook chaos, "雷霆大思考" explosion, and NASA space trajectory!)
   - Ink charcoal `#18191B`, muted graphite `#655C5D`
   - Vox cobalt `#2472C1`, editorial crimson `#D93829`, emerald `#168A5B` (verified checkmarks), highlighter yellow `#F2C14E`
2. **Fonts (Guaranteed Available on Local Termux Chromium)**:
   - Use `@font-face` or system stack: `"Noto Sans CJK SC", "Noto Sans SC", "DejaVu Sans", sans-serif` and `"Noto Serif CJK SC", "Noto Serif SC", "DejaVu Serif", serif`, mono `"DejaVu Sans Mono", monospace`.
   - Note: Local Termux has `/system/fonts/NotoSansCJK-Regular.ttc` and `/system/fonts/NotoSerifCJK-Regular.ttc`.
3. **Deterministic Contract (`scene.html`)**:
   - `window.__VIDEO_META__ = { width: 1920, height: 1080, fps: 30, duration }`
   - Pure deterministic `window.__seekTo(timeSec)` — NO `setInterval`, NO `Date.now()`, NO unpaused CSS `@keyframes`.
   - Every beat (`1.5s–4.5s` visual cadence) must continuously animate (stroke-dashoffset, counter ticks, dot-grid fills, tree branching, trajectory curves, highlight sweeps).
   - Safe margins: `72px` left/right, top header `y=28..96`, main stage `y=110..910`, dedicated bottom subtitle bar `y=930..1052` (zero overlap!).
4. **Audio Pipeline**:
   - Voice: `edge-tts` (`zh-CN-YunyangNeural`, `rate="-2%"`, `pitch="-2Hz"`), cached per beat in `build/tts_cache/`.
   - **Critical**: Measure every synthesized clip's exact duration with `ffprobe`, compute exact `start`/`end` timestamps (with clean `0.35s–0.55s` breathing gaps between beats), write final synced `beats.json` and `beats_data.js`, concatenate `build/voice.wav` with studio vocal EQ (`highpass=f=80,equalizer=f=220:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.5:g=-1.4`), synthesize a warm D-key ambient pad `build/bgm.wav`, and run:
     `python3 scripts/mix_audio.py --beats beats.json --voice build/voice.wav --bgm build/bgm.wav --bgm-gain 0.16 --output audio.wav`
