// リコパン！（リコちゃん満載のポコパン風 一筆書きパズルアクション）
(() => {
  const appShell = document.getElementById("appShell");
  const canvas = document.getElementById("boardCanvas");
  const ctx = canvas.getContext("2d");
  const scoreVal = document.getElementById("scoreVal");
  const timerVal = document.getElementById("timerVal");
  const timerPill = document.getElementById("timerPill");
  const soundBtn = document.getElementById("soundBtn");
  const comboBadge = document.getElementById("comboBadge");
  const comboNum = document.getElementById("comboNum");
  const feverBanner = document.getElementById("feverBanner");
  const feverFill = document.getElementById("feverFill");
  const koCountEl = document.getElementById("koCount");
  const heroWrap = document.getElementById("heroWrap");
  const rikoBubble = document.getElementById("rikoBubble");
  const rikoCutin = document.getElementById("rikoCutin");
  const cutinText = document.getElementById("cutinText");
  const monsterWrap = document.getElementById("monsterWrap");
  const monsterBody = document.getElementById("monsterBody");
  const monsterName = document.getElementById("monsterName");
  const monsterHpFill = document.getElementById("monsterHpFill");
  const fxLayer = document.getElementById("fxLayer");

  const startOverlay = document.getElementById("startOverlay");
  const resultOverlay = document.getElementById("resultOverlay");
  const playBtn = document.getElementById("playBtn");
  const retryBtn = document.getElementById("retryBtn");
  const bestScoreStart = document.getElementById("bestScoreStart");
  const bestScoreEnd = document.getElementById("bestScoreEnd");
  const finalScore = document.getElementById("finalScore");
  const maxComboEnd = document.getElementById("maxComboEnd");
  const koEnd = document.getElementById("koEnd");
  const newRecordBadge = document.getElementById("newRecordBadge");

  // Load Riko-chan Block & Rainbow Bomb Images
  const rikoFaceImg = new Image();
  rikoFaceImg.src = "./assets/riko_face.png";
  const rikoRainbowImg = new Image();
  rikoRainbowImg.src = "./assets/riko_rainbow.png";

  // 5 Block Types (Type 4 IS Riko-chan herself!!)
  const BLOCK_TYPES = [
    { id: 0, name: "ミモザ", emoji: "🌼", bg: "#facc15", border: "#b45309", glow: "#fef08a" },
    { id: 1, name: "サッカー", emoji: "⚽", bg: "#22c55e", border: "#166534", glow: "#bbf7d0" },
    { id: 2, name: "モルモット", emoji: "🐹", bg: "#fb923c", border: "#9a3412", glow: "#fed7aa" },
    { id: 3, name: "リボン", emoji: "💎", bg: "#38bdf8", border: "#075985", glow: "#bae6fd" },
    { id: 4, name: "リコちゃん", isRiko: true, emoji: "😊", bg: "#f472b6", border: "#9d174d", glow: "#fbcfe8" },
  ];

  const CHEER_LINES = [
    "リコパン〜！", "いけ〜っ！", "すごい！", "やったね！",
    "ミラクル！", "キラキラ〜！", "どんどんいくよ！", "だいせいこう！",
  ];

  const MONSTERS = [
    { emoji: "👾", name: "ピヨスライム", hp: 100 },
    { emoji: "🐙", name: "タコぼん", hp: 140 },
    { emoji: "👻", name: "フワおばけ", hp: 180 },
    { emoji: "🐲", name: "ちびドラゴン", hp: 230 },
    { emoji: "👑", name: "キングスライム", hp: 300 },
  ];

  // ---- Audio ----
  let audioCtx = null, muted = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  function beep(freq, dur = 0.08, type = "sine", vol = 0.14, slideTo = null) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now); gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(now); osc.stop(now + dur);
  }
  const playSelect = (s) => {
    const scale = [330, 392, 440, 494, 523, 587, 659, 784, 880, 988];
    beep(scale[Math.min(s, scale.length - 1)], 0.08, "triangle", 0.16);
  };
  const playPop = (n) => {
    beep(420, 0.11, "sine", 0.18, 720);
    if (n >= 5) setTimeout(() => beep(660, 0.14, "triangle", 0.16, 1040), 50);
  };
  const playBomb = () => { beep(180, 0.25, "sawtooth", 0.22, 48); beep(120, 0.30, "triangle", 0.20, 35); };
  const playKO = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.14, "triangle", 0.18), i * 60));
  const playFever = () => [587, 740, 880, 1174].forEach((f, i) => setTimeout(() => beep(f, 0.16, "sine", 0.16), i * 50));

  soundBtn.addEventListener("click", () => {
    muted = !muted;
    soundBtn.textContent = muted ? "🔇" : "🔊";
  });

  // ---- Hex Grid ----
  const COLS = 7, ROWS = 7;
  let hexR = 26, boardOx = 0, boardOy = 0;
  let grid = [];
  let nextId = 1;

  let running = false, score = 0;
  let bestScore = parseInt(localStorage.getItem("rikopan_best") || "0", 10);
  let timeLeft = 60, combo = 0, maxCombo = 0, comboTimer = 0;
  let feverGauge = 0, feverTime = 0, koCount = 0;
  let monsterIdx = 0, monsterHp = MONSTERS[0].hp, monsterMaxHp = MONSTERS[0].hp;
  let dragging = false, chain = [], pointerPos = { x: 0, y: 0 };
  let particles = [], floatingTexts = [];
  let lastTs = performance.now();

  bestScoreStart.textContent = bestScore.toLocaleString();

  function cheerRiko(msg = null, showCutin = false) {
    rikoBubble.textContent = msg || CHEER_LINES[Math.floor(Math.random() * CHEER_LINES.length)];
    if (showCutin) {
      cutinText.textContent = msg || "リコパン〜！！";
      rikoCutin.classList.remove("hidden");
      void rikoCutin.offsetWidth;
      setTimeout(() => rikoCutin.classList.add("hidden"), 900);
    }
  }

  function makeCell(type = Math.floor(Math.random() * BLOCK_TYPES.length), isBomb = false, yOffset = 0) {
    return { type, isBomb, yOffset, scale: 1, id: nextId++ };
  }

  function initGrid() {
    grid = [];
    for (let c = 0; c < COLS; c++) {
      grid[c] = [];
      for (let r = 0; r < ROWS; r++) {
        grid[c][r] = makeCell(Math.floor(Math.random() * BLOCK_TYPES.length), false, -80 - r * 14);
      }
    }
  }

  function resizeBoard() {
    const wrap = canvas.parentElement;
    const availW = wrap.clientWidth - 8;
    const availH = wrap.clientHeight - 8;
    const maxRByW = availW / (COLS * 1.56 + 0.56);
    const maxRByH = availH / ((ROWS + 0.6) * Math.sqrt(3));
    hexR = Math.max(18, Math.min(34, Math.floor(Math.min(maxRByW, maxRByH))));
    const w = Math.floor(hexR * (COLS * 1.5 + 0.7));
    const h = Math.floor(hexR * ((ROWS + 0.55) * Math.sqrt(3) + 0.35));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    boardOx = hexR * 1.08;
    boardOy = hexR * 1.02;
  }

  function cellCenter(c, r) {
    const dx = hexR * 1.52;
    const dy = hexR * Math.sqrt(3) * 0.99;
    return { x: boardOx + c * dx, y: boardOy + r * dy + (c % 2 === 1 ? dy * 0.5 : 0) };
  }

  function areNeighbors(a, b) {
    if (a.c === b.c && a.r === b.r) return false;
    const dirs = a.c % 2 === 1
      ? [[1,0],[1,1],[0,-1],[0,1],[-1,0],[-1,1]]
      : [[1,-1],[1,0],[0,-1],[0,1],[-1,-1],[-1,0]];
    return dirs.some(([dc, dr]) => a.c + dc === b.c && a.r + dr === b.r);
  }

  function getNeighbors(c, r) {
    const dirs = c % 2 === 1
      ? [[1,0],[1,1],[0,-1],[0,1],[-1,0],[-1,1]]
      : [[1,-1],[1,0],[0,-1],[0,1],[-1,-1],[-1,0]];
    return dirs.map(([dc, dr]) => ({ c: c + dc, r: r + dr }))
      .filter((p) => p.c >= 0 && p.c < COLS && p.r >= 0 && p.r < ROWS);
  }

  function hitTestCell(px, py) {
    let best = null, bestD = hexR * 1.04;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const pt = cellCenter(c, r);
        const d = Math.hypot(px - pt.x, py - pt.y);
        if (d < bestD) { bestD = d; best = { c, r }; }
      }
    }
    return best;
  }

  function fireAttack(damage, emoji, isRikoShot = false) {
    heroWrap.classList.remove("attack");
    void heroWrap.offsetWidth;
    heroWrap.classList.add("attack");

    const shot = isRikoShot ? document.createElement("img") : document.createElement("div");
    if (isRikoShot) {
      shot.className = "projectile-img";
      shot.src = "./assets/riko_face.png";
    } else {
      shot.className = "projectile";
      shot.textContent = emoji;
    }
    fxLayer.appendChild(shot);
    setTimeout(() => {
      shot.remove();
      monsterWrap.classList.remove("hit");
      void monsterWrap.offsetWidth;
      monsterWrap.classList.add("hit");

      const dmg = document.createElement("div");
      dmg.className = "dmg-pop";
      dmg.textContent = `-${damage}`;
      fxLayer.appendChild(dmg);
      setTimeout(() => dmg.remove(), 650);

      monsterHp -= damage;
      if (monsterHp <= 0) {
        koCount += 1;
        koCountEl.textContent = `KO: ${koCount}`;
        const bonus = 1500;
        score += bonus;
        scoreVal.textContent = score.toLocaleString();
        timeLeft = Math.min(99, timeLeft + 3);
        playKO();
        cheerRiko("KOやったー！+3秒", true);
        floatingTexts.push({ x: canvas.clientWidth / 2, y: 40, text: `KO! +${bonus} & +3秒`, life: 1.0, color: "#fde047" });

        monsterIdx = (monsterIdx + 1) % MONSTERS.length;
        const m = MONSTERS[monsterIdx];
        monsterMaxHp = m.hp + koCount * 20;
        monsterHp = monsterMaxHp;
        monsterBody.textContent = m.emoji;
        monsterName.textContent = m.name;
      }
      monsterHpFill.style.width = `${Math.max(0, (monsterHp / monsterMaxHp) * 100)}%`;
    }, 280);
  }

  function spawnHexBurst(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      particles.push({ x, y, vx: Math.cos(a) * (70 + Math.random() * 80), vy: Math.sin(a) * (70 + Math.random() * 80), r: 4 + Math.random() * 4, color, life: 0.42 });
    }
  }

  function collapseAndRefill() {
    for (let c = 0; c < COLS; c++) {
      const kept = [];
      for (let r = ROWS - 1; r >= 0; r--) if (grid[c][r] !== null) kept.push(grid[c][r]);
      const missing = ROWS - kept.length;
      for (let i = 0; i < missing; i++) kept.push(makeCell(Math.floor(Math.random() * BLOCK_TYPES.length), false, -(missing - i) * hexR * 1.7));
      for (let r = ROWS - 1; r >= 0; r--) {
        const cell = kept[ROWS - 1 - r];
        if (cell !== grid[c][r]) cell.yOffset -= hexR * 1.1;
        grid[c][r] = cell;
      }
    }
  }

  function clearCells(toClear, sourceEmoji, makeBombAt = null, isRikoShot = false) {
    if (toClear.length === 0) return;
    combo += 1;
    maxCombo = Math.max(maxCombo, combo);
    comboTimer = 2.6;
    comboNum.textContent = String(combo);
    comboBadge.classList.toggle("hidden", combo < 2);

    const mult = (feverTime > 0 ? 2 : 1) * (1 + Math.min(combo, 10) * 0.15);
    const pts = Math.round(toClear.length * toClear.length * 45 * mult);
    score += pts;
    scoreVal.textContent = score.toLocaleString();

    if (toClear.length >= 6 || combo >= 4) {
      cheerRiko(toClear.length >= 6 ? "リコパン・ドカーン！" : `リコ ${combo}コンボ！`, true);
    } else {
      cheerRiko(null, false);
    }

    if (feverTime <= 0) {
      feverGauge = Math.min(100, feverGauge + toClear.length * 6.5 + combo * 2.5);
      if (feverGauge >= 100) {
        feverTime = 8.0;
        feverGauge = 100;
        appShell.classList.add("fever-active");
        feverBanner.classList.remove("hidden");
        playFever();
        cheerRiko("FEVER ×2！！", true);
      }
    }

    let avgX = 0, avgY = 0;
    for (const p of toClear) {
      const cell = grid[p.c][p.r];
      if (!cell) continue;
      const pt = cellCenter(p.c, p.r);
      avgX += pt.x; avgY += pt.y;
      spawnHexBurst(pt.x, pt.y, cell.isBomb ? "#facc15" : BLOCK_TYPES[cell.type].glow);
      grid[p.c][p.r] = null;
    }
    avgX /= toClear.length; avgY /= toClear.length;
    floatingTexts.push({ x: avgX, y: avgY, text: `+${pts}`, life: 0.72, color: "#fff" });

    if (makeBombAt) {
      grid[makeBombAt.c][makeBombAt.r] = makeCell(4, true, 0);
      grid[makeBombAt.c][makeBombAt.r].scale = 1.45;
    }

    fireAttack(Math.round(toClear.length * 10 * (feverTime > 0 ? 1.8 : 1)), sourceEmoji, isRikoShot);
    collapseAndRefill();
  }

  function detonateBombAt(bc, br) {
    const seen = new Set();
    const list = [];
    const push = (c, r) => {
      const k = `${c},${r}`;
      if (!seen.has(k) && grid[c]?.[r]) { seen.add(k); list.push({ c, r }); }
    };
    push(bc, br);
    for (const n of getNeighbors(bc, br)) {
      push(n.c, n.r);
      for (const n2 of getNeighbors(n.c, n.r)) if (Math.random() < 0.45) push(n2.c, n2.r);
    }
    playBomb();
    clearCells(list, "💥", null, true);
  }

  function resolveChain() {
    if (chain.length === 1) {
      const only = chain[0];
      if (grid[only.c][only.r]?.isBomb) detonateBombAt(only.c, only.r);
      chain = [];
      return;
    }
    if (chain.length < 3) { chain = []; return; }

    const bombInChain = chain.find((p) => grid[p.c][p.r]?.isBomb);
    const first = grid[chain[0].c][chain[0].r];
    const isRikoType = !!bombInChain || BLOCK_TYPES[first.type].isRiko;
    const emoji = bombInChain ? "💥" : BLOCK_TYPES[first.type].emoji;

    const seen = new Set();
    const toClear = [];
    for (const p of chain) {
      const k = `${p.c},${p.r}`;
      if (!seen.has(k)) { seen.add(k); toClear.push(p); }
      if (grid[p.c][p.r]?.isBomb) {
        for (const n of getNeighbors(p.c, p.r)) {
          const nk = `${n.c},${n.r}`;
          if (!seen.has(nk) && grid[n.c]?.[n.r]) { seen.add(nk); toClear.push(n); }
        }
      }
    }
    const lastPos = chain.length >= 7 ? chain[chain.length - 1] : null;
    if (bombInChain) playBomb(); else playPop(toClear.length);
    clearCells(toClear, emoji, lastPos, isRikoType);
    chain = [];
  }

  // ---- Pointer ----
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!running) return;
    ensureAudio();
    const pos = getCanvasPos(e);
    pointerPos = pos;
    const cell = hitTestCell(pos.x, pos.y);
    if (!cell || !grid[cell.c][cell.r]) return;
    dragging = true;
    chain = [cell];
    grid[cell.c][cell.r].scale = 1.18;
    playSelect(0);
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging || !running) return;
    const pos = getCanvasPos(e);
    pointerPos = pos;
    const cell = hitTestCell(pos.x, pos.y);
    if (!cell || !grid[cell.c][cell.r]) return;
    const top = chain[chain.length - 1];
    if (cell.c === top.c && cell.r === top.r) return;
    if (chain.length >= 2) {
      const prev = chain[chain.length - 2];
      if (cell.c === prev.c && cell.r === prev.r) { chain.pop(); return; }
    }
    if (chain.some((p) => p.c === cell.c && p.r === cell.r)) return;
    if (!areNeighbors(top, cell)) return;
    const target = grid[cell.c][cell.r], origin = grid[chain[0].c][chain[0].r];
    if (target.isBomb || origin.isBomb || target.type === origin.type) {
      chain.push(cell);
      target.scale = 1.18;
      playSelect(chain.length - 1);
    }
  });

  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    resolveChain();
  });

  function startGame() {
    ensureAudio();
    score = 0; timeLeft = 60; combo = 0; maxCombo = 0; comboTimer = 0;
    feverGauge = 0; feverTime = 0; koCount = 0;
    monsterIdx = 0; monsterMaxHp = MONSTERS[0].hp; monsterHp = monsterMaxHp;
    monsterBody.textContent = MONSTERS[0].emoji; monsterName.textContent = MONSTERS[0].name;
    monsterHpFill.style.width = "100%";
    scoreVal.textContent = "0"; timerVal.textContent = "60"; timerPill.classList.remove("urgent");
    koCountEl.textContent = "KO: 0";
    comboBadge.classList.add("hidden"); feverBanner.classList.add("hidden");
    appShell.classList.remove("fever-active");
    chain = []; particles = []; floatingTexts = [];
    initGrid();
    startOverlay.classList.add("hidden"); resultOverlay.classList.add("hidden");
    running = true;
    playFever();
    cheerRiko("スタート！", true);
  }

  function endGame() {
    running = false; dragging = false; chain = [];
    const isNew = score > bestScore;
    if (isNew) { bestScore = score; localStorage.setItem("rikopan_best", String(bestScore)); }
    finalScore.textContent = score.toLocaleString();
    bestScoreEnd.textContent = bestScore.toLocaleString();
    bestScoreStart.textContent = bestScore.toLocaleString();
    maxComboEnd.textContent = String(maxCombo);
    koEnd.textContent = String(koCount);
    newRecordBadge.classList.toggle("hidden", !isNew);
    resultOverlay.classList.remove("hidden");
    playKO();
  }

  playBtn.addEventListener("click", startGame);
  retryBtn.addEventListener("click", startGame);
  window.addEventListener("resize", resizeBoard);

  function drawHex(x, y, r, fill, stroke, lineW = 3) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lineW; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTs) * 0.001);
    lastTs = now;

    if (running) {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; timerVal.textContent = "0"; endGame(); }
      else { timerVal.textContent = String(Math.ceil(timeLeft)); timerPill.classList.toggle("urgent", timeLeft <= 10); }

      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; comboBadge.classList.add("hidden"); } }
      if (feverTime > 0) {
        feverTime -= dt;
        feverGauge = Math.max(0, (feverTime / 8.0) * 100);
        if (feverTime <= 0) {
          feverTime = 0; feverGauge = 0;
          appShell.classList.remove("fever-active"); feverBanner.classList.add("hidden");
        }
      }
      feverFill.style.width = `${feverGauge}%`;
    }

    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const pt = cellCenter(c, r);
        drawHex(pt.x, pt.y, hexR * 0.94, "rgba(15, 23, 42, 0.34)", "rgba(255,255,255,0.1)", 1.5);
      }
    }

    if (chain.length > 0) {
      ctx.save();
      ctx.strokeStyle = feverTime > 0 ? "#fde047" : "#ffffff";
      ctx.lineWidth = Math.max(7, hexR * 0.30);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.globalAlpha = 0.85;
      ctx.beginPath();
      chain.forEach((p, idx) => {
        const pt = cellCenter(p.c, p.r);
        if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
      });
      if (dragging) ctx.lineTo(pointerPos.x, pointerPos.y);
      ctx.stroke(); ctx.restore();
    }

    const inChainSet = new Set(chain.map((p) => `${p.c},${p.r}`));
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const cell = grid[c]?.[r];
        if (!cell) continue;
        cell.yOffset *= Math.pow(0.001, dt);
        if (Math.abs(cell.yOffset) < 0.4) cell.yOffset = 0;
        const targetScale = inChainSet.has(`${c},${r}`) ? 1.12 : 1.0;
        cell.scale += (targetScale - cell.scale) * Math.min(1, dt * 16);

        const pt = cellCenter(c, r);
        const y = pt.y + cell.yOffset;
        const rad = hexR * 0.90 * cell.scale;

        if (cell.isBomb) {
          const pulse = 1 + Math.sin(now * 0.012) * 0.07;
          const grad = ctx.createRadialGradient(pt.x, y, 2, pt.x, y, rad * pulse);
          grad.addColorStop(0, "#fff"); grad.addColorStop(0.5, "#facc15"); grad.addColorStop(1, "#ec4899");
          drawHex(pt.x, y, rad * pulse, grad, "#ffffff", 3.5);
          if (rikoRainbowImg.complete) {
            ctx.drawImage(rikoRainbowImg, pt.x - rad * 0.78, y - rad * 0.78, rad * 1.56, rad * 1.56);
          }
        } else {
          const bt = BLOCK_TYPES[cell.type];
          drawHex(pt.x, y, rad, bt.bg, inChainSet.has(`${c},${r}`) ? "#ffffff" : bt.border, inChainSet.has(`${c},${r}`) ? 4 : 2.5);
          if (bt.isRiko && rikoFaceImg.complete) {
            ctx.drawImage(rikoFaceImg, pt.x - rad * 0.76, y - rad * 0.76, rad * 1.52, rad * 1.52);
          } else {
            ctx.fillStyle = "rgba(255,255,255,0.28)";
            ctx.beginPath(); ctx.ellipse(pt.x, y - rad * 0.36, rad * 0.46, rad * 0.22, 0, 0, Math.PI * 2); ctx.fill();
            ctx.font = `${Math.round(hexR * 0.92 * cell.scale)}px serif`;
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(bt.emoji, pt.x, y + 2);
          }
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 180 * dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life * 2.2);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt; ft.y -= 42 * dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life * 1.6);
      ctx.font = "900 18px sans-serif"; ctx.textAlign = "center";
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    requestAnimationFrame(loop);
  }

  resizeBoard();
  initGrid();
  requestAnimationFrame(loop);
})();
