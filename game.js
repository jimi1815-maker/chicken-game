// =============================================================
//  小雞農場 Pixel Chick — 紅白機風格養雞小遊戲
//  畫面解析度 256 x 240（和紅白機一樣），由 CSS 放大顯示
// =============================================================

// ---------- 可以自由調整的設定（新手從這裡開始改） ----------
const CONFIG = {
  name: "PIYO",            // 小雞名字（只支援英文大寫、數字）
  hungerPerSecond: 2,      // 每秒肚子餓多少（100 → 0 約 50 秒）
  foodPerGrain: 12,        // 吃一顆飼料回復多少飽足度
  grainsPerFeed: 3,        // 按一次餵食撒幾顆
  maxGrains: 15,           // 地上最多幾顆飼料
  walkSpeed: 34,           // 走路速度（像素/秒）
  sound: true,             // 開關音效
};

// 紅白機（NES）色盤中挑出來的顏色
const PAL = {
  sky: "#3cbcfc", cloud: "#fcfcfc", sun: "#fce0a8",
  grass: "#00a800", grassDark: "#005800", dirt: "#ac7c00",
  fence: "#fca044", fenceDark: "#883800",
  barn: "#a80020", barnDark: "#580010", roof: "#7c7c7c",
  black: "#000000", white: "#fcfcfc", gray: "#bcbcbc",
  red: "#d82800", orange: "#fc9838", yellow: "#f8b800",
  hudBg: "#000000", barFull: "#00a800", barLow: "#d82800",
};

// ---------- 畫布 ----------
const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
const W = 256, H = 240;
const GROUND_TOP = 150, GROUND_BOTTOM = 222;

// ---------- 像素字型 3x5 ----------
const FONT = {
  A:[".#.","#.#","###","#.#","#.#"], B:["##.","#.#","##.","#.#","##."],
  C:[".##","#..","#..","#..",".##"], D:["##.","#.#","#.#","#.#","##."],
  E:["###","#..","##.","#..","###"], F:["###","#..","##.","#..","#.."],
  G:[".##","#..","#.#","#.#",".##"], H:["#.#","#.#","###","#.#","#.#"],
  I:["###",".#.",".#.",".#.","###"], J:["..#","..#","..#","#.#",".#."],
  K:["#.#","#.#","##.","#.#","#.#"], L:["#..","#..","#..","#..","###"],
  M:["#.#","###","###","#.#","#.#"], N:["##.","#.#","#.#","#.#","#.#"],
  O:[".#.","#.#","#.#","#.#",".#."], P:["##.","#.#","##.","#..","#.."],
  Q:[".#.","#.#","#.#","##.",".##"], R:["##.","#.#","##.","#.#","#.#"],
  S:[".##","#..",".#.","..#","##."], T:["###",".#.",".#.",".#.",".#."],
  U:["#.#","#.#","#.#","#.#","###"], V:["#.#","#.#","#.#","#.#",".#."],
  W:["#.#","#.#","###","###","#.#"], X:["#.#","#.#",".#.","#.#","#.#"],
  Y:["#.#","#.#",".#.",".#.",".#."], Z:["###","..#",".#.","#..","###"],
  0:["###","#.#","#.#","#.#","###"], 1:[".#.","##.",".#.",".#.","###"],
  2:["##.","..#",".#.","#..","###"], 3:["##.","..#",".#.","..#","##."],
  4:["#.#","#.#","###","..#","..#"], 5:["###","#..","##.","..#","##."],
  6:[".##","#..","###","#.#","###"], 7:["###","..#",".#.",".#.",".#."],
  8:["###","#.#","###","#.#","###"], 9:["###","#.#","###","..#","##."],
  ":":["...",".#.","...",".#.","..."], "!":[".#.",".#.",".#.","...",".#."],
  "-":["...","...","###","...","..."], " ":["...","...","...","...","..."],
};

function drawText(str, x, y, color, s = 2) {
  ctx.fillStyle = color;
  for (const ch of String(str).toUpperCase()) {
    const g = FONT[ch] || FONT[" "];
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++)
        if (g[r][c] === "#") ctx.fillRect(x + c * s, y + r * s, s, s);
    x += 4 * s;
  }
}

// ---------- 小雞像素圖 16x16 ----------
// K=黑框 W=白 G=灰(翅膀) R=紅(雞冠) O=橘(嘴、腳) .=透明
const BODY = [
  "..........RR....",
  ".........RRRR...",
  ".........KKKKK..",
  "........KWWWWWK.",
  "........KWWWKWKO",
  "........KWWWWWKO",
  "K.......KWWWWRK.",
  "KK.....KWWWWWRK.",
  "KWK...KWWWWWWK..",
  "KWWKKKWWWWWWWK..",
  ".KWWWGGGGWWWWK..",
  ".KWWWWGGGWWWK...",
  "..KWWWWWWWWK....",
  "...KKKKKKKK.....",
];
const LEGS = [
  [".....O..O.......", "....OO.OO......."],   // 站立 / 走路 1
  ["....O....O......", "...OO...OO......"],   // 走路 2
];
const COLORS = { K: PAL.black, W: PAL.white, G: PAL.gray, R: PAL.red, O: PAL.orange };

function drawSprite(rows, x, y, s, flip) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const col = COLORS[row[c]];
      if (!col) continue;
      const cx = flip ? row.length - 1 - c : c;
      ctx.fillStyle = col;
      ctx.fillRect(x + cx * s, y + r * s, s, s);
    }
  }
}

const HEART = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
function drawHeart(x, y) {
  ctx.fillStyle = PAL.red;
  HEART.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === "#") ctx.fillRect(x + c, y + r, 1, 1);
  }));
}

// ---------- 音效（紅白機方波） ----------
let audio = null;
function beep(freq, dur = 0.08, type = "square") {
  if (!CONFIG.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* 沒有音效也能玩 */ }
}

// ---------- 遊戲狀態 ----------
function loadSave() {
  try { return JSON.parse(localStorage.getItem("pixel-chick-save")) || {}; }
  catch (e) { return {}; }
}
function save() {
  try { localStorage.setItem("pixel-chick-save", JSON.stringify({ hunger: hen.hunger, fed: state.fed })); }
  catch (e) { /* 存檔失敗就算了 */ }
}

const saved = loadSave();
const state = { fed: saved.fed || 0, time: 0 };
const hen = {
  x: 110, y: 190, dir: 1,
  hunger: saved.hunger ?? 80,   // 100 = 飽，0 = 很餓
  mode: "idle",                 // idle | walk | peck
  target: null, timer: 1, walkAnim: 0, food: null,
};
const grains = [];     // 飼料 { x, y, vy, landY, landed }
const hearts = [];     // 愛心特效 { x, y, life }
const clouds = [{ x: 20, y: 28 }, { x: 140, y: 46 }, { x: 210, y: 20 }];

// ---------- 餵食 ----------
function feed(atX) {
  for (let i = 0; i < CONFIG.grainsPerFeed; i++) {
    if (grains.length >= CONFIG.maxGrains) break;
    const x = Math.max(20, Math.min(W - 20, (atX ?? 30 + Math.random() * 196) + (Math.random() * 30 - 15)));
    grains.push({
      x, y: GROUND_TOP - 70 - Math.random() * 20, vy: 0,
      landY: GROUND_TOP + 22 + Math.random() * (GROUND_BOTTOM - GROUND_TOP - 30),
      landed: false,
    });
  }
  beep(660, 0.05); setTimeout(() => beep(880, 0.05), 60);
}

// ---------- 更新 ----------
function update(dt) {
  state.time += dt;
  hen.hunger = Math.max(0, hen.hunger - CONFIG.hungerPerSecond * dt);

  clouds.forEach(c => { c.x += 4 * dt; if (c.x > W + 30) c.x = -40; });

  grains.forEach(g => {
    if (g.landed) return;
    g.vy += 300 * dt; g.y += g.vy * dt;
    if (g.y >= g.landY) { g.y = g.landY; g.landed = true; }
  });

  for (let i = hearts.length - 1; i >= 0; i--) {
    hearts[i].y -= 14 * dt; hearts[i].life -= dt;
    if (hearts[i].life <= 0) hearts.splice(i, 1);
  }

  // 找最近、已落地的飼料
  const landed = grains.filter(g => g.landed);
  if (hen.mode !== "peck" && landed.length && hen.hunger < 100) {
    let best = null, bd = Infinity;
    for (const g of landed) {
      const d = Math.hypot(g.x - hen.x, g.y - hen.y);
      if (d < bd) { bd = d; best = g; }
    }
    hen.food = best;
    hen.dir = best.x >= hen.x ? 1 : -1;
    hen.target = { x: best.x - hen.dir * 12, y: best.y };
    hen.mode = "walk";
  }

  const speed = CONFIG.walkSpeed * (hen.hunger < 30 ? 0.7 : 1);

  if (hen.mode === "walk" && hen.target) {
    const dx = hen.target.x - hen.x, dy = hen.target.y - hen.y;
    const d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1) hen.dir = dx > 0 ? 1 : -1;
    hen.walkAnim += dt;
    if (d < 2) {
      if (hen.food && grains.includes(hen.food)) { hen.mode = "peck"; hen.timer = 0.6; beep(330, 0.04); }
      else { hen.mode = "idle"; hen.timer = 1 + Math.random() * 2; }
      hen.target = null;
    } else {
      hen.x += (dx / d) * Math.min(speed * dt, d);
      hen.y += (dy / d) * Math.min(speed * dt, d);
    }
  } else if (hen.mode === "peck") {
    hen.timer -= dt;
    if (hen.timer <= 0) {
      const i = grains.indexOf(hen.food);
      if (i >= 0) {
        grains.splice(i, 1);
        hen.hunger = Math.min(100, hen.hunger + CONFIG.foodPerGrain);
        state.fed++;
        hearts.push({ x: hen.x - 3, y: hen.y - 40, life: 1 });
        beep(990, 0.06); setTimeout(() => beep(1320, 0.08), 70);
        save();
      }
      hen.food = null; hen.mode = "idle"; hen.timer = 0.3;
    }
  } else { // idle：偶爾自己散步
    hen.timer -= dt;
    if (hen.timer <= 0) {
      hen.target = {
        x: 30 + Math.random() * 190,
        y: GROUND_TOP + 30 + Math.random() * (GROUND_BOTTOM - GROUND_TOP - 32),
      };
      hen.food = null;
      hen.mode = "walk";
    }
  }

  if (Math.floor(state.time) % 5 === 0 && state.time % 1 < dt) save();
}

// ---------- 繪製 ----------
function drawBackground() {
  ctx.fillStyle = PAL.sky; ctx.fillRect(0, 0, W, GROUND_TOP);

  // 太陽
  ctx.fillStyle = PAL.sun; ctx.fillRect(28, 36, 16, 16); ctx.fillRect(24, 40, 24, 8); ctx.fillRect(32, 32, 8, 24);

  // 雲
  ctx.fillStyle = PAL.cloud;
  clouds.forEach(c => {
    const x = Math.floor(c.x);
    ctx.fillRect(x, c.y + 4, 32, 8); ctx.fillRect(x + 6, c.y, 14, 6); ctx.fillRect(x + 16, c.y + 2, 10, 4);
  });

  // 雞舍
  ctx.fillStyle = PAL.roof; for (let i = 0; i < 16; i++) ctx.fillRect(176 + i, 96 - i, 64 - i * 2, 1);
  ctx.fillRect(176, 96, 64, 4);
  ctx.fillStyle = PAL.barn; ctx.fillRect(182, 100, 52, 52);
  ctx.fillStyle = PAL.barnDark; ctx.fillRect(200, 118, 16, 34);
  ctx.fillStyle = PAL.white; ctx.fillRect(200, 118, 16, 2); ctx.fillRect(207, 118, 2, 34);

  // 草地
  ctx.fillStyle = PAL.grass; ctx.fillRect(0, GROUND_TOP, W, H - GROUND_TOP);
  ctx.fillStyle = PAL.grassDark;
  for (let i = 0; i < 40; i++) {
    const x = (i * 53) % W, y = GROUND_TOP + 8 + ((i * 37) % (H - GROUND_TOP - 12));
    ctx.fillRect(x, y, 1, 2); ctx.fillRect(x + 2, y - 1, 1, 3); ctx.fillRect(x + 4, y, 1, 2);
  }

  // 柵欄
  for (let x = 0; x < 176; x += 16) {
    ctx.fillStyle = PAL.fenceDark; ctx.fillRect(x + 2, 124, 6, 30);
    ctx.fillStyle = PAL.fence; ctx.fillRect(x + 3, 122, 4, 30);
  }
  ctx.fillStyle = PAL.fence; ctx.fillRect(0, 130, 176, 3); ctx.fillRect(0, 142, 176, 3);
}

function drawHen() {
  const s = 2;
  const peckBob = hen.mode === "peck" ? (Math.floor(hen.timer * 10) % 2) * 3 : 0;
  const walkFrame = hen.mode === "walk" ? Math.floor(hen.walkAnim * 8) % 2 : 0;
  const breathe = hen.mode === "idle" ? Math.floor(state.time * 2) % 2 : 0;
  const x = Math.round(hen.x - 16), y = Math.round(hen.y - 32);

  // 影子
  ctx.fillStyle = PAL.grassDark; ctx.fillRect(x + 6, Math.round(hen.y) - 1, 20, 3);

  drawSprite(BODY, x, y + peckBob + breathe, s, hen.dir < 0);
  drawSprite(LEGS[walkFrame], x, y + BODY.length * s, s, hen.dir < 0);

  // 肚子餓時頭上冒出「!」
  if (hen.hunger < 30 && Math.floor(state.time * 3) % 2 === 0) {
    ctx.fillStyle = PAL.white; ctx.fillRect(x + 12, y - 16, 10, 14);
    drawText("!", x + 14, y - 14, PAL.red, 2);
  }
}

function drawHUD() {
  ctx.fillStyle = PAL.hudBg; ctx.fillRect(0, 0, W, 24);
  drawText(CONFIG.name, 6, 7, PAL.white);

  drawText("FOOD", 70, 7, PAL.white);
  const segs = 10, filled = Math.ceil(hen.hunger / 10);
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i < filled ? (hen.hunger < 30 ? PAL.barLow : PAL.barFull) : "#383838";
    ctx.fillRect(104 + i * 7, 7, 5, 10);
  }

  drawText("FED " + String(state.fed).padStart(3, "0"), 182, 7, PAL.yellow);

  const mood = hen.hunger >= 70 ? "HAPPY!" : hen.hunger >= 30 ? "OK" : "HUNGRY";
  const moodColor = hen.hunger >= 70 ? PAL.white : hen.hunger >= 30 ? PAL.yellow : PAL.red;
  ctx.fillStyle = PAL.hudBg; ctx.fillRect(0, H - 18, W, 18);
  drawText(mood, 6, H - 14, moodColor);
  drawText("A:FEED", W - 54, H - 14, PAL.gray);
}

function draw() {
  drawBackground();
  ctx.fillStyle = PAL.yellow;
  grains.forEach(g => {
    const x = Math.round(g.x), y = Math.round(g.y);
    ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 3, y + 1, 2, 2); ctx.fillRect(x + 1, y + 3, 2, 2);
  });
  drawHen();
  hearts.forEach(h => drawHeart(Math.round(h.x), Math.round(h.y)));
  drawHUD();
}

// ---------- 主迴圈 ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------- 操作 ----------
document.addEventListener("keydown", e => {
  if (e.code === "Space" || e.code === "KeyA" || e.code === "KeyZ") { e.preventDefault(); feed(); }
});
document.getElementById("btn-feed").addEventListener("click", () => feed());
canvas.addEventListener("click", e => {
  const r = canvas.getBoundingClientRect();
  feed(((e.clientX - r.left) / r.width) * W);
});
window.addEventListener("beforeunload", save);
