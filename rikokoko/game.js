// リコリコ！（変形8ステージ＆リコちゃん満載のマッチ3パズル）
(() => {
  const canvas = document.getElementById("boardCanvas");
  const ctx = canvas.getContext("2d");
  const mapBtn = document.getElementById("mapBtn");
  const soundBtn = document.getElementById("soundBtn");
  const stageLabel = document.getElementById("stageLabel");
  const stageName = document.getElementById("stageName");
  const slateLeftEl = document.getElementById("slateLeft");
  const movesValEl = document.getElementById("movesVal");
  const movesBox = document.getElementById("movesBox");
  const scoreValEl = document.getElementById("scoreVal");
  const rikoAvatar = document.getElementById("rikoAvatar");
  const rikoBubble = document.getElementById("rikoBubble");
  const comboFloat = document.getElementById("comboFloat");
  const rikoCutin = document.getElementById("rikoCutin");
  const cutinText = document.getElementById("cutinText");

  const mapOverlay = document.getElementById("mapOverlay");
  const stageListEl = document.getElementById("stageList");
  const resultOverlay = document.getElementById("resultOverlay");
  const starsRow = document.getElementById("starsRow");
  const resultTitle = document.getElementById("resultTitle");
  const finalScore = document.getElementById("finalScore");
  const resultSub = document.getElementById("resultSub");
  const nextBtn = document.getElementById("nextBtn");
  const retryBtn = document.getElementById("retryBtn");
  const backMapBtn = document.getElementById("backMapBtn");

  // ---- Load Riko-chan Block & Rainbow Images ----
  const rikoFaceImg = new Image();
  rikoFaceImg.src = "./assets/riko_face.png";
  const rikoRainbowImg = new Image();
  rikoRainbowImg.src = "./assets/riko_rainbow.png";

  // ---- 5 Block Types (Type 4 IS Riko-chan herself!!) ----
  const TYPES = [
    { id: 0, emoji: "🌼", bg: "#facc15", border: "#b45309", glow: "#fef08a" },
    { id: 1, emoji: "⚽", bg: "#22c55e", border: "#166534", glow: "#bbf7d0" },
    { id: 2, emoji: "🐹", bg: "#fb923c", border: "#9a3412", glow: "#fed7aa" },
    { id: 3, emoji: "💎", bg: "#38bdf8", border: "#075985", glow: "#bae6fd" },
    { id: 4, isRiko: true, bg: "#f472b6", border: "#9d174d", glow: "#fbcfe8" },
  ];

  const CHEER_LINES = [
    "リコリコ〜！", "すごい！", "やったね！", "いいかんじ！",
    "ミラクル！", "キラキラ〜！", "もっともっと！", "だいせいこう！",
  ];

  // ---- 8 Varied Non-Square Stages ----
  // Legend: '.' = HOLE (no tile), '0' = active empty tile, '1' = yellow slate, '2' = double pink slate
  const STAGES = [
    {
      name: "はじめの原っぱ",
      icon: "🟩",
      moves: 18, star2: 3500, star3: 6000,
      layout: [
        ".00000.",
        "0011100",
        "0111110",
        "0111110",
        "0011100",
        "0000000",
        ".00000.",
      ],
    },
    {
      name: "ミモザのダイヤ",
      icon: "🔷",
      moves: 20, star2: 4800, star3: 8200,
      layout: [
        "...00...",
        "..0110..",
        ".011110.",
        "01122110",
        "01122110",
        ".011110.",
        "..0110..",
        "...00...",
      ],
    },
    {
      name: "ハートの丘",
      icon: "💗",
      moves: 22, star2: 6000, star3: 10000,
      layout: [
        ".00..00.",
        "01100110",
        "01211210",
        "01122110",
        ".011110.",
        "..0110..",
        "...00...",
      ],
    },
    {
      name: "十字ロード",
      icon: "➕",
      moves: 22, star2: 6800, star3: 11200,
      layout: [
        "..0110..",
        "..0110..",
        "00122100",
        "11222211",
        "11222211",
        "00122100",
        "..0110..",
        "..0110..",
      ],
    },
    {
      name: "ドーナツの池",
      icon: "🍩",
      moves: 24, star2: 7500, star3: 12500,
      layout: [
        ".000000.",
        "01111110",
        "012..210",
        "01....10",
        "01....10",
        "012..210",
        "01111110",
        ".000000.",
      ],
    },
    {
      name: "リボンガーデン",
      icon: "🎀",
      moves: 24, star2: 8000, star3: 13200,
      layout: [
        "010...010",
        "1210.0121",
        "121111121",
        "011222110",
        "121111121",
        "1210.0121",
        "010...010",
      ],
    },
    {
      name: "ツインアイランド",
      icon: "🏝️",
      moves: 25, star2: 9000, star3: 14800,
      layout: [
        "0110.0110",
        "1221.1221",
        "1221.1221",
        "011111110",
        "011111110",
        "1221.1221",
        "1221.1221",
        "0110.0110",
      ],
    },
    {
      name: "港のお城",
      icon: "🏰",
      moves: 28, star2: 11000, star3: 18000,
      layout: [
        "0.0.0.0.0",
        "000000000",
        "011222110",
        "112222211",
        "122020221",
        "122222221",
        "011222110",
        "001111100",
        "..01110..",
      ],
    },
  ];

  let ROWS = 7, COLS = 7;
  let cellSize = 48;
  let active = []; // active[r][c] = bool
  let grid = [];   // grid[r][c] = { type, special, yOff, scale } | null
  let slates = []; // slates[r][c] = 0|1|2

  let currentStageIdx = 0;
  let movesLeft = 18;
  let score = 0;
  let playing = false;
  let busy = false;
  let selected = null;
  let dragStart = null;
  let particles = [];
  let floating = [];
  let comboCount = 0;
  // All 8 stages unlocked from start? Unlock sequentially, keep stage 1 & 2 open so user can immediately see non-square shapes!
  let progress = JSON.parse(localStorage.getItem("rikoriko_progress") || '{"unlocked":3,"stars":{}}');
  if ((progress.unlocked || 1) < 3) progress.unlocked = 3;

  // ---- Audio ----
  let audioCtx = null, muted = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  function beep(freq, dur = 0.08, type = "sine", vol = 0.14, to = null) {
    if (muted || !audioCtx) return;
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  }
  const sfxSwap = () => beep(340, 0.06, "triangle", 0.12, 460);
  const sfxBad = () => beep(220, 0.12, "sawtooth", 0.10, 150);
  const sfxMatch = (c) => { const b = 420 + Math.min(c, 6) * 75; beep(b, 0.11, "sine", 0.16, b * 1.45); };
  const sfxSpecial = () => { beep(240, 0.22, "sawtooth", 0.18, 70); beep(680, 0.18, "triangle", 0.16, 1200); };
  const sfxClear = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.18, "triangle", 0.18), i * 80));

  soundBtn.addEventListener("click", () => {
    muted = !muted;
    soundBtn.textContent = muted ? "🔇" : "🔊";
  });

  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const randType = () => Math.floor(Math.random() * TYPES.length);

  function countSlates() {
    let n = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (active[r][c] && slates[r][c] > 0) n++;
    return n;
  }

  function updateHUD() {
    slateLeftEl.textContent = String(countSlates());
    movesValEl.textContent = String(movesLeft);
    movesBox.classList.toggle("low", movesLeft <= 5 && movesLeft > 0);
    scoreValEl.textContent = score.toLocaleString();
  }

  function cheerRiko(customText = null, showCutin = false) {
    rikoAvatar.classList.remove("happy");
    void rikoAvatar.offsetWidth;
    rikoAvatar.classList.add("happy");
    const msg = customText || CHEER_LINES[Math.floor(Math.random() * CHEER_LINES.length)];
    rikoBubble.textContent = msg;
    if (showCutin) {
      cutinText.textContent = msg;
      rikoCutin.classList.remove("hidden");
      void rikoCutin.offsetWidth;
      setTimeout(() => rikoCutin.classList.add("hidden"), 900);
    }
  }

  function spawnBurst(r, c, color) {
    const x = (c + 0.5) * cellSize;
    const y = (r + 0.5) * cellSize;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      particles.push({
        x, y, vx: Math.cos(a) * (60 + Math.random() * 65), vy: Math.sin(a) * (60 + Math.random() * 65),
        r: 4 + Math.random() * 3, color, life: 0.4,
      });
    }
  }

  function resizeBoard() {
    const wrap = canvas.parentElement;
    const availW = wrap.clientWidth - 12;
    const availH = wrap.clientHeight - 12;
    cellSize = Math.floor(Math.max(28, Math.min(availW / COLS, availH / ROWS, 56)));
    const w = cellSize * COLS;
    const h = cellSize * ROWS;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderStageList() {
    stageListEl.innerHTML = "";
    STAGES.forEach((st, idx) => {
      const unlocked = idx + 1 <= (progress.unlocked || 3);
      const earned = progress.stars[idx] || 0;
      const btn = document.createElement("button");
      btn.className = "stage-btn";
      btn.disabled = !unlocked;
      const starStr = "★".repeat(earned) + "☆".repeat(3 - earned);
      btn.innerHTML = `<span class="stage-shape">${st.icon}</span><span>${idx + 1}. ${st.name}</span><span class="stage-stars">${unlocked ? starStr : "🔒"}</span>`;
      btn.addEventListener("click", () => startStage(idx));
      stageListEl.appendChild(btn);
    });
  }

  function startStage(idx) {
    ensureAudio();
    currentStageIdx = idx;
    const st = STAGES[idx];
    ROWS = st.layout.length;
    COLS = st.layout[0].length;
    stageLabel.textContent = `STAGE ${idx + 1}`;
    stageName.textContent = `${st.icon} ${st.name}`;
    movesLeft = st.moves;
    score = 0;
    comboCount = 0;
    selected = null;
    busy = false;
    playing = true;
    particles = [];
    floating = [];

    active = [];
    slates = [];
    grid = [];
    for (let r = 0; r < ROWS; r++) {
      active[r] = [];
      slates[r] = [];
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        const ch = st.layout[r][c];
        const isOn = ch !== ".";
        active[r][c] = isOn;
        slates[r][c] = isOn ? parseInt(ch, 10) : 0;
        if (!isOn) {
          grid[r][c] = null;
        } else {
          let t = randType();
          while (
            (c >= 2 && active[r][c - 1] && active[r][c - 2] && grid[r][c - 1].type === t && grid[r][c - 2].type === t) ||
            (r >= 2 && active[r - 1][c] && active[r - 2][c] && grid[r - 1][c].type === t && grid[r - 2][c].type === t)
          ) {
            t = randType();
          }
          grid[r][c] = { type: t, special: null, yOff: -40 - r * 8, scale: 1 };
        }
      }
    }

    mapOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    resizeBoard();
    updateHUD();
    cheerRiko("スタート！", false);
  }

  // ---- Gravity that cleanly skips HOLE tiles! ----
  function collapseColumn(c) {
    const activeRows = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (active[r][c]) activeRows.push(r);
    }
    const kept = [];
    for (const r of activeRows) {
      if (grid[r][c] !== null) kept.push({ cell: grid[r][c], fromR: r });
    }
    for (let i = 0; i < activeRows.length; i++) {
      const targetR = activeRows[i];
      if (i < kept.length) {
        const item = kept[i];
        grid[targetR][c] = item.cell;
        if (targetR !== item.fromR) {
          item.cell.yOff -= (targetR - item.fromR) * cellSize;
        }
      } else {
        grid[targetR][c] = { type: randType(), special: null, yOff: -cellSize * (1.8 + (i - kept.length) * 0.6), scale: 1 };
      }
    }
  }

  function findMatches() {
    const groups = [];
    // Horizontal
    for (let r = 0; r < ROWS; r++) {
      let c = 0;
      while (c < COLS) {
        const cell = active[r][c] ? grid[r][c] : null;
        if (!cell || cell.special === "rainbow") { c++; continue; }
        let end = c + 1;
        while (end < COLS && active[r][end] && grid[r][end] && grid[r][end].special !== "rainbow" && grid[r][end].type === cell.type) end++;
        if (end - c >= 3) {
          const cells = [];
          for (let k = c; k < end; k++) cells.push({ r, c: k });
          groups.push({ dir: "h", cells, type: cell.type });
        }
        c = end;
      }
    }
    // Vertical
    for (let c = 0; c < COLS; c++) {
      let r = 0;
      while (r < ROWS) {
        const cell = active[r][c] ? grid[r][c] : null;
        if (!cell || cell.special === "rainbow") { r++; continue; }
        let end = r + 1;
        while (end < ROWS && active[end][c] && grid[end][c] && grid[end][c].special !== "rainbow" && grid[end][c].type === cell.type) end++;
        if (end - r >= 3) {
          const cells = [];
          for (let k = r; k < end; k++) cells.push({ r: k, c });
          groups.push({ dir: "v", cells, type: cell.type });
        }
        r = end;
      }
    }
    return groups;
  }

  function addSpecialTrigger(r, c, toClearSet) {
    const cell = grid[r]?.[c];
    if (!cell || !cell.special) return;
    sfxSpecial();
    if (cell.special === "row") {
      for (let cc = 0; cc < COLS; cc++) if (active[r][cc]) toClearSet.add(`${r},${cc}`);
    } else if (cell.special === "col") {
      for (let rr = 0; rr < ROWS; rr++) if (active[rr][c]) toClearSet.add(`${rr},${c}`);
    }
  }

  async function processMatches(initialGroups, swappedPos = null) {
    let groups = initialGroups;
    comboCount = 0;
    while (groups.length > 0) {
      comboCount += 1;
      if (comboCount >= 2) {
        comboFloat.textContent = `${comboCount}連鎖！`;
        comboFloat.classList.remove("hidden");
      }
      sfxMatch(comboCount);
      cheerRiko(comboCount >= 3 ? `リコリコ ${comboCount}連鎖！` : null, comboCount >= 3);

      const toClear = new Set();
      const specialsToCreate = [];
      for (const g of groups) {
        for (const p of g.cells) toClear.add(`${p.r},${p.c}`);
        if (g.cells.length >= 4) {
          const anchor = (swappedPos && g.cells.find((p) => p.r === swappedPos.r && p.c === swappedPos.c))
            || g.cells[Math.floor(g.cells.length / 2)];
          specialsToCreate.push({
            r: anchor.r, c: anchor.c, type: g.type,
            special: g.cells.length >= 5 ? "rainbow" : (g.dir === "h" ? "row" : "col"),
          });
        }
      }

      const checked = new Set();
      let changed = true;
      while (changed) {
        changed = false;
        for (const key of Array.from(toClear)) {
          if (checked.has(key)) continue;
          checked.add(key);
          const [r, c] = key.split(",").map(Number);
          if (grid[r][c]?.special === "row" || grid[r][c]?.special === "col") {
            const before = toClear.size;
            addSpecialTrigger(r, c, toClear);
            if (toClear.size > before) changed = true;
          }
        }
      }

      const gain = toClear.size * 120 * comboCount;
      score += gain;
      for (const key of toClear) {
        const [r, c] = key.split(",").map(Number);
        const cell = grid[r][c];
        if (cell) spawnBurst(r, c, cell.special === "rainbow" ? "#fde047" : TYPES[cell.type].glow);
        if (slates[r][c] > 0) { slates[r][c] -= 1; score += 200; }
        grid[r][c] = null;
      }
      for (const sp of specialsToCreate) {
        grid[sp.r][sp.c] = { type: sp.type, special: sp.special, yOff: 0, scale: 1.4 };
      }
      floating.push({ x: canvas.clientWidth / 2, y: canvas.clientHeight * 0.45, text: `+${gain}`, life: 0.7 });
      updateHUD();
      await delay(140);
      for (let c = 0; c < COLS; c++) collapseColumn(c);
      await delay(170);
      swappedPos = null;
      groups = findMatches();
    }
    setTimeout(() => comboFloat.classList.add("hidden"), 450);
  }

  async function trySwap(a, b) {
    if (busy || !playing) return;
    if (!active[a.r]?.[a.c] || !active[b.r]?.[b.c]) return;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return;
    busy = true;
    selected = null;
    sfxSwap();

    const cellA = grid[a.r][a.c];
    const cellB = grid[b.r][b.c];

    if (cellA?.special === "rainbow" || cellB?.special === "rainbow") {
      movesLeft -= 1;
      const targetType = cellA.special === "rainbow" ? cellB.type : cellA.type;
      const toClear = new Set([`${a.r},${a.c}`, `${b.r},${b.c}`]);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (active[r][c] && grid[r][c]?.type === targetType) toClear.add(`${r},${c}`);
        }
      }
      sfxSpecial();
      cheerRiko("リコリコ・ミラクル！", true);
      let gain = 0;
      for (const k of toClear) {
        const [r, c] = k.split(",").map(Number);
        spawnBurst(r, c, "#fde047");
        if (slates[r][c] > 0) { slates[r][c] -= 1; gain += 200; }
        grid[r][c] = null; gain += 180;
      }
      score += gain;
      floating.push({ x: canvas.clientWidth / 2, y: canvas.clientHeight / 2, text: `RAINBOW! +${gain}`, life: 0.9 });
      updateHUD();
      await delay(180);
      for (let c = 0; c < COLS; c++) collapseColumn(c);
      await delay(180);
      const next = findMatches();
      if (next.length > 0) await processMatches(next);
      checkEndCondition();
      busy = false;
      return;
    }

    grid[a.r][a.c] = cellB;
    grid[b.r][b.c] = cellA;
    await delay(90);

    const matches = findMatches();
    if (matches.length === 0) {
      sfxBad();
      grid[a.r][a.c] = cellA;
      grid[b.r][b.c] = cellB;
      busy = false;
      return;
    }
    movesLeft -= 1;
    updateHUD();
    await processMatches(matches, b);
    checkEndCondition();
    busy = false;
  }

  function checkEndCondition() {
    if (countSlates() === 0) {
      playing = false;
      const st = STAGES[currentStageIdx];
      const bonus = movesLeft * 500;
      score += bonus;
      updateHUD();
      const stars = score >= st.star3 ? 3 : score >= st.star2 ? 2 : 1;
      progress.stars[currentStageIdx] = Math.max(progress.stars[currentStageIdx] || 0, stars);
      if (currentStageIdx + 2 > (progress.unlocked || 3) && currentStageIdx + 1 < STAGES.length) {
        progress.unlocked = currentStageIdx + 2;
      }
      localStorage.setItem("rikoriko_progress", JSON.stringify(progress));
      sfxClear();
      cheerRiko("クリアやったー！", true);
      starsRow.textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
      resultTitle.textContent = "ステージクリア！";
      finalScore.textContent = score.toLocaleString();
      resultSub.textContent = `残り手数ボーナス +${bonus.toLocaleString()}！`;
      nextBtn.classList.toggle("hidden", currentStageIdx >= STAGES.length - 1);
      setTimeout(() => resultOverlay.classList.remove("hidden"), 450);
    } else if (movesLeft <= 0) {
      playing = false;
      starsRow.textContent = "💧";
      resultTitle.textContent = "あとすこし！";
      finalScore.textContent = score.toLocaleString();
      resultSub.textContent = `のこり石板 ${countSlates()} 枚！もう一回リコリコ！`;
      nextBtn.classList.add("hidden");
      resultOverlay.classList.remove("hidden");
    }
  }

  // ---- Input ----
  function posToCell(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor(x / cellSize);
    const r = Math.floor(y / cellSize);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || !active[r]?.[c]) return null;
    return { r, c, x, y };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!playing || busy) return;
    ensureAudio();
    const hit = posToCell(e);
    if (!hit) return;
    dragStart = hit;
    if (selected) {
      if (selected.r === hit.r && selected.c === hit.c) selected = null;
      else if (Math.abs(selected.r - hit.r) + Math.abs(selected.c - hit.c) === 1) {
        trySwap(selected, hit);
        dragStart = null;
      } else selected = { r: hit.r, c: hit.c };
    } else selected = { r: hit.r, c: hit.c };
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragStart || !playing || busy) return;
    const rect = canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - dragStart.x;
    const dy = e.clientY - rect.top - dragStart.y;
    if (Math.hypot(dx, dy) > cellSize * 0.36) {
      const target = { r: dragStart.r, c: dragStart.c };
      if (Math.abs(dx) > Math.abs(dy)) target.c += dx > 0 ? 1 : -1;
      else target.r += dy > 0 ? 1 : -1;
      const start = { r: dragStart.r, c: dragStart.c };
      dragStart = null;
      if (active[target.r]?.[target.c]) trySwap(start, target);
    }
  });
  window.addEventListener("pointerup", () => (dragStart = null));

  mapBtn.addEventListener("click", () => { renderStageList(); mapOverlay.classList.remove("hidden"); });
  backMapBtn.addEventListener("click", () => { resultOverlay.classList.add("hidden"); renderStageList(); mapOverlay.classList.remove("hidden"); });
  retryBtn.addEventListener("click", () => startStage(currentStageIdx));
  nextBtn.addEventListener("click", () => startStage(Math.min(STAGES.length - 1, currentStageIdx + 1)));
  window.addEventListener("resize", resizeBoard);

  // ---- Draw Loop ----
  let lastTs = performance.now();
  function draw(now) {
    const dt = Math.min(0.05, (now - lastTs) * 0.001);
    lastTs = now;
    ctx.clearRect(0, 0, cellSize * COLS, cellSize * ROWS);

    // Draw ONLY active tiles (holes stay transparent so the stage shape pops cleanly!)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!active[r]?.[c]) continue;
        const x = c * cellSize, y = r * cellSize;
        const sv = slates[r][c];
        if (sv === 2) {
          ctx.fillStyle = "rgba(236, 72, 153, 0.90)";
          ctx.strokeStyle = "#fde047";
        } else if (sv === 1) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.78)";
          ctx.strokeStyle = "#fef9c3";
        } else {
          ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(18, 52, 34, 0.56)" : "rgba(18, 52, 34, 0.42)";
          ctx.strokeStyle = "rgba(255,255,255,0.2)";
        }
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, cellSize - 4, cellSize - 4, 8);
        ctx.fill();
        ctx.lineWidth = sv > 0 ? 2.5 : 1;
        ctx.stroke();

        if (sv === 2) {
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.font = "bold 9px sans-serif";
          ctx.textAlign = "right";
          ctx.textBaseline = "top";
          ctx.fillText("×2", x + cellSize - 5, y + 4);
        }
      }
    }

    // Draw blocks (including Riko-chan Face Block & Rainbow Riko Medal!)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!active[r]?.[c]) continue;
        const cell = grid[r]?.[c];
        if (!cell) continue;
        cell.yOff *= Math.pow(0.0005, dt);
        if (Math.abs(cell.yOff) < 0.4) cell.yOff = 0;
        const isSel = selected && selected.r === r && selected.c === c;
        const tgtScale = isSel ? 1.12 : 1.0;
        cell.scale += (tgtScale - cell.scale) * Math.min(1, dt * 16);

        const cx = (c + 0.5) * cellSize;
        const cy = (r + 0.5) * cellSize + cell.yOff;
        const rad = cellSize * 0.41 * cell.scale;

        if (cell.special === "rainbow") {
          const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad * 1.1);
          grad.addColorStop(0, "#fff");
          grad.addColorStop(0.45, "#facc15");
          grad.addColorStop(0.8, "#ec4899");
          grad.addColorStop(1, "#3b82f6");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(cx, cy, rad * 1.05, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
          if (rikoRainbowImg.complete) {
            ctx.drawImage(rikoRainbowImg, cx - rad * 0.88, cy - rad * 0.88, rad * 1.76, rad * 1.76);
          }
        } else {
          const t = TYPES[cell.type];
          ctx.fillStyle = t.bg;
          ctx.strokeStyle = isSel ? "#ffffff" : t.border;
          ctx.lineWidth = isSel ? 3.5 : 2;
          ctx.beginPath();
          ctx.roundRect(cx - rad, cy - rad, rad * 2, rad * 2, rad * 0.46);
          ctx.fill(); ctx.stroke();

          if (t.isRiko && rikoFaceImg.complete) {
            ctx.drawImage(rikoFaceImg, cx - rad * 0.86, cy - rad * 0.86, rad * 1.72, rad * 1.72);
          } else {
            ctx.fillStyle = "rgba(255,255,255,0.28)";
            ctx.beginPath();
            ctx.ellipse(cx, cy - rad * 0.42, rad * 0.5, rad * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = `${Math.round(cellSize * 0.52 * cell.scale)}px serif`;
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(t.emoji, cx, cy + 2);
          }

          if (cell.special === "row" || cell.special === "col") {
            ctx.fillStyle = "#fff";
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 3;
            ctx.font = `900 ${Math.round(cellSize * 0.34)}px sans-serif`;
            const arrow = cell.special === "row" ? "↔" : "↕";
            ctx.strokeText(arrow, cx, cy - rad * 0.56);
            ctx.fillText(arrow, cx, cy - rad * 0.56);
          }
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life * 2.2);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    for (let i = floating.length - 1; i >= 0; i--) {
      const f = floating[i];
      f.life -= dt; f.y -= 36 * dt;
      if (f.life <= 0) { floating.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life * 1.5);
      ctx.font = "900 18px sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = "#fde047";
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    requestAnimationFrame(draw);
  }

  renderStageList();
  // Seed initial background board visually behind overlay
  const s0 = STAGES[0];
  ROWS = s0.layout.length; COLS = s0.layout[0].length;
  active = s0.layout.map((row) => [...row].map((c) => c !== "."));
  slates = s0.layout.map((row) => [...row].map((c) => (c === "." ? 0 : parseInt(c, 10))));
  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  resizeBoard();
  requestAnimationFrame(draw);
})();
