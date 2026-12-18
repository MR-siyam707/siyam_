const os = require('os');
const moment = require('moment-timezone');
const mongoose = require('mongoose');
const Canvas = require('canvas');
const { createCanvas, loadImage } = Canvas;
const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');

let GIFEncoder = null;
try {
  GIFEncoder = require('gifencoder');
} catch (e) {
  GIFEncoder = null;
}

let si = null;
try {
  si = require('systeminformation');
} catch (e) {
  si = null;
}

const AUTHOR_NAME = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const userHistory = new Map();
const statsPath = path.join(__dirname, 'cache', 'command_stats.json');

function readCommandStats() {
  try {
    return fs.readJsonSync(statsPath);
  } catch (e) {
    return {};
  }
}

function writeCommandStats(data) {
  try {
    fs.ensureDirSync(path.dirname(statsPath));
    fs.writeJsonSync(statsPath, data);
  } catch (e) {}
}

function pickRandomMode(userId, totalModes = 6) {
  const key = String(userId || 'global');
  const last = userHistory.get(key);
  const recent = Array.isArray(last) ? last : (last !== undefined ? [last] : []);

  const all = Array.from({ length: totalModes }, (_, i) => i + 1);
  // Avoid repeating the immediately previous mode, and avoid back-to-back repeats
  const lastOne = recent[recent.length - 1];
  let candidates = all.filter((m) => m !== lastOne);
  if (candidates.length === 0) candidates = all;

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  const nextRecent = [...recent, chosen].slice(-2);
  userHistory.set(key, nextRecent);
  return chosen;
}

/* ============================================================================
 * MODE 1: Animated System Analytics (from uptime.js)
 * ========================================================================== */
const FONT_1 = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const C_1 = {
  cyan: "#00f0ff",
  pink: "#ff2bd6",
  violet: "#7b61ff",
  green: "#00ff9d",
  amber: "#ffb020",
  red: "#ff3d6e",
  blue: "#2f8bff"
};
const W_1 = 1200, H_1 = 885, FRAMES_1 = 36, INTRO_1 = 14, DELAY_1 = 70, GIF_SCALE_1 = 0.68;

function rgba1(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
function setFont1(ctx, size, weight = "bold") { ctx.font = `${weight} ${size}px ${FONT_1}`; }
function fitText1(ctx, text, maxWidth, size, weight = "bold", minSize = 12) {
  text = String(text);
  let s = size;
  setFont1(ctx, s, weight);
  while (ctx.measureText(text).width > maxWidth && s > minSize) { s -= 1; setFont1(ctx, s, weight); }
  if (ctx.measureText(text).width > maxWidth) {
    let t = text;
    while (t.length > 1 && ctx.measureText(t + "...").width > maxWidth) t = t.slice(0, -1);
    return t + "...";
  }
  return text;
}
function roundRectPath1(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function glowStroke1(ctx, color, width, blur) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.stroke(); ctx.restore();
}
function neonText1(ctx, text, x, y, color, blur = 22, core = "#ffffff") {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.fillText(text, x, y); ctx.shadowBlur = 0; ctx.fillStyle = core; ctx.fillText(text, x, y); ctx.restore();
}
function levelColor1(pct) { return pct < 60 ? C_1.green : pct < 85 ? C_1.amber : C_1.red; }
function easeOut1(t) { return 1 - Math.pow(1 - t, 3); }
function makeRng1(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function drawBackground1(ctx) {
  const g = ctx.createLinearGradient(0, 0, W_1, H_1);
  g.addColorStop(0, "#06060f"); g.addColorStop(0.5, "#0c0a1f"); g.addColorStop(1, "#04040a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W_1, H_1);
  const glow = (x, y, r, color, a) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rgba1(color, a)); rg.addColorStop(1, rgba1(color, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W_1, H_1);
  };
  glow(0, 0, 650, C_1.cyan, 0.26); glow(W_1, H_1, 750, C_1.pink, 0.26); glow(W_1, 0, 480, C_1.violet, 0.2); glow(0, H_1, 480, C_1.blue, 0.18);
  ctx.strokeStyle = rgba1(C_1.cyan, 0.045); ctx.lineWidth = 1;
  for (let x = 0; x < W_1; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H_1); ctx.stroke(); }
  for (let y = 0; y < H_1; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W_1, y); ctx.stroke(); }
}

function drawFrameBorder1(ctx) {
  roundRectPath1(ctx, 14, 14, W_1 - 28, H_1 - 28, 30); glowStroke1(ctx, C_1.cyan, 4, 30);
  roundRectPath1(ctx, 26, 26, W_1 - 52, H_1 - 52, 24); ctx.strokeStyle = rgba1(C_1.pink, 0.45); ctx.lineWidth = 2; ctx.stroke();
  const o = 40, L = 56;
  for (const [cx, cy, dx, dy] of [[o, o, 1, 1], [W_1 - o, o, -1, 1], [o, H_1 - o, 1, -1], [W_1 - o, H_1 - o, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx, cy + dy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * L, cy); glowStroke1(ctx, C_1.pink, 4, 20);
  }
}

function drawDivider1(ctx, x1, x2, y) {
  const g = ctx.createLinearGradient(x1, 0, x2, 0);
  g.addColorStop(0, rgba1(C_1.cyan, 0)); g.addColorStop(0.25, C_1.cyan); g.addColorStop(0.75, C_1.pink); g.addColorStop(1, rgba1(C_1.pink, 0));
  ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.shadowColor = C_1.cyan; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  const cx = (x1 + x2) / 2;
  ctx.fillStyle = "#ffffff"; ctx.shadowColor = C_1.pink; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.moveTo(cx, y - 8); ctx.lineTo(cx + 8, y); ctx.lineTo(cx, y + 8); ctx.lineTo(cx - 8, y); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPanel1(ctx, x, y, w, h, title, color) {
  ctx.save(); roundRectPath1(ctx, x, y, w, h, 18); ctx.fillStyle = "rgba(10,10,28,0.82)"; ctx.fill(); glowStroke1(ctx, color, 2.2, 14); ctx.restore();
  ctx.save(); roundRectPath1(ctx, x + 18, y + 18, 5, 22, 2.5); ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.fillStyle = color; ctx.fill(); ctx.restore();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; setFont1(ctx, 18); neonText1(ctx, title, x + 34, y + 36, color, 12, "#ffffff");
}

function drawRow1(ctx, x, y, label, value, valueColor, maxWidth, size = 19) {
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; setFont1(ctx, 16, "normal"); ctx.fillStyle = rgba1("#ffffff", 0.55); ctx.fillText(label, x, y);
  ctx.fillStyle = valueColor || "#ffffff"; ctx.fillText(fitText1(ctx, value, maxWidth, size), x + 150, y);
}

function buildLayout1(data) {
  const px = 60, pw = W_1 - 120, midGap = 30, midW = (pw - midGap * 2) / 3, bGap = 22, bW = (pw - 36 - bGap * 3) / 4;
  const totalGB = parseFloat(data.totalRam) || 0, freeGB = parseFloat(data.freeRam) || 0, usedGB = Math.max(totalGB - freeGB, 0);
  const ramPct = totalGB > 0 ? (usedGB / totalGB) * 100 : 0;
  const cores = Math.max(parseInt(data.cpuCores) || 1, 1), load = parseFloat(data.cpuUsage) || 0;
  const loadPct = Math.min((load / cores) * 100, 100), lat = Math.max(Number(data.latency) || 0, 0);
  return {
    px, pw, midGap, midW, bGap, bW, midY: 382, midH: 232, botY: 640, botH: 170,
    totalGB, freeGB, usedGB, ramPct, loadPct, lat,
    latColor: lat < 150 ? C_1.green : lat < 400 ? C_1.amber : C_1.red,
    boxes: [{ n: data.days, l: "DAYS", c: C_1.cyan }, { n: data.hours, l: "HOURS", c: C_1.pink }, { n: data.mins, l: "MINUTES", c: C_1.violet }, { n: data.secs, l: "SECONDS", c: C_1.green }],
    pill: { w: 170, h: 46, x: W_1 - 70 - 170, y: 58 }
  };
}

function drawStatic1(ctx, data, L) {
  drawBackground1(ctx); drawFrameBorder1(ctx);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; setFont1(ctx, 50); neonText1(ctx, "SYSTEM ANALYTICS", 70, 92, C_1.cyan, 34);
  setFont1(ctx, 17, "normal"); ctx.fillStyle = rgba1("#ffffff", 0.55); ctx.fillText("GOAT BOT UPDATED  |  PREMIUM EDITION", 72, 122);
  const pl = L.pill;
  ctx.save(); roundRectPath1(ctx, pl.x, pl.y, pl.w, pl.h, pl.h / 2); ctx.fillStyle = "rgba(10,10,26,0.9)"; ctx.fill(); glowStroke1(ctx, C_1.green, 2.5, 18); ctx.restore();
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; setFont1(ctx, 20); neonText1(ctx, "ONLINE", pl.x + 50, pl.y + pl.h / 2 + 1, C_1.green, 12);
  drawDivider1(ctx, 70, W_1 - 70, 150);
  drawPanel1(ctx, L.px, 172, L.pw, 186, "UPTIME", C_1.cyan);
  L.boxes.forEach((b, i) => {
    const bx = L.px + 18 + i * (L.bW + L.bGap), by = 226;
    ctx.save(); roundRectPath1(ctx, bx, by, L.bW, 118, 14); ctx.fillStyle = "rgba(4,4,16,0.75)"; ctx.fill(); glowStroke1(ctx, b.c, 2, 12); ctx.restore();
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; setFont1(ctx, 15); ctx.fillStyle = rgba1("#ffffff", 0.6); ctx.fillText(b.l, bx + L.bW / 2, by + 96);
  });
  const x1 = L.px, x2 = L.px + L.midW + L.midGap, x3 = L.px + (L.midW + L.midGap) * 2, midY = L.midY;
  drawPanel1(ctx, x1, midY, L.midW, L.midH, "MEMORY", C_1.pink); drawPanel1(ctx, x2, midY, L.midW, L.midH, "CPU LOAD", C_1.violet); drawPanel1(ctx, x3, midY, L.midW, L.midH, "LATENCY", C_1.green);
  [x1, x2].forEach((gx) => { ctx.save(); ctx.beginPath(); ctx.arc(gx + 92, midY + 134, 56, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255,0.1)"; ctx.lineWidth = 14; ctx.stroke(); ctx.restore(); });
  const sideRows = (x, rows) => rows.forEach((r, i) => {
    const ry = midY + 92 + i * 32; setFont1(ctx, 15, "normal"); ctx.fillStyle = rgba1("#ffffff", 0.55); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(r[0], x + 172, ry);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "right"; ctx.fillText(fitText1(ctx, r[1], 90, 18), x + L.midW - 22, ry); ctx.textAlign = "left";
  });
  sideRows(x1, [["Used", `${L.usedGB.toFixed(1)} GB`], ["Free", `${L.freeGB.toFixed(1)} GB`], ["Total", `${L.totalGB.toFixed(1)} GB`], ["Process", `${data.usedRam} MB`]]);
  sideRows(x2, [["Load", `${data.cpuUsage}`], ["Cores", `${data.cpuCores}`], ["Speed", `${data.cpuSpeed} MHz`], ["Arch", `${data.architecture}`]]);
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; setFont1(ctx, 24); ctx.fillStyle = rgba1("#ffffff", 0.7); ctx.fillText("ms", x3 + L.midW / 2 + 36, midY + 124);
  ctx.save(); roundRectPath1(ctx, x3 + 28, midY + 156, L.midW - 56, 12, 6); ctx.fillStyle = "rgba(255,255,255,0.1)"; ctx.fill(); ctx.restore();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; setFont1(ctx, 15, "normal"); ctx.fillStyle = rgba1("#ffffff", 0.55); ctx.fillText("Platform", x3 + 28, midY + 204);
  ctx.fillStyle = "#ffffff"; ctx.fillText(fitText1(ctx, `${data.platform} (${data.osType})`, L.midW - 160, 18), x3 + 110, midY + 204);
  const leftW = 560, rightW = L.pw - leftW - 30;
  drawPanel1(ctx, L.px, L.botY, leftW, L.botH, "PROCESSOR & SYSTEM", C_1.amber);
  [["CPU Model", data.cpuModel || "Unknown", C_1.green], ["Node.js", data.nodeVersion, C_1.pink], ["OS Release", data.osRelease, "#ffffff"], ["Hostname", data.hostname, "#ffffff"]]
    .forEach((r, i) => drawRow1(ctx, L.px + 24, L.botY + 72 + i * 28, r[0], r[1], r[2], leftW - 196, 17));
  const rx = L.px + leftW + 30;
  drawPanel1(ctx, rx, L.botY, rightW, L.botH, "DATABASE & TIME", C_1.blue);
  [["Database", `● ${data.dbStatus}`, data.dbStatusColor], ["Mongoose", `v${data.mongooseVersion}`, C_1.green], ["Timezone", data.timezone, C_1.amber], ["Date / Time", `${data.dateNow}  ${data.timeNow}`, "#ffffff"]]
    .forEach((r, i) => drawRow1(ctx, rx + 24, L.botY + 72 + i * 28, r[0], r[1], r[2], rightW - 196, 17));
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; setFont1(ctx, 14, "normal"); ctx.fillStyle = rgba1("#ffffff", 0.5);
  ctx.fillText(`© Create by ${AUTHOR_NAME}  |  All Systems Operational`, 116, H_1 - 38);
  ctx.textAlign = "right"; ctx.fillText(`Generated: ${moment().format('HH:mm:ss')}`, W_1 - 116, H_1 - 38);
}

function makeParticles1() {
  const rnd = makeRng1(210), list = [];
  for (let i = 0; i < 70; i++) list.push({ x: rnd() * W_1, y0: rnd() * H_1, c: rnd() > 0.5 ? 2 : 1, r: rnd() * 2 + 0.7, a: rnd() * 0.5 + 0.25, amp: rnd() * 8 + 2, ph: rnd() * Math.PI * 2, color: rnd() > 0.5 ? C_1.cyan : C_1.pink });
  return list;
}

function drawGaugeDynamic1(ctx, cx, cy, r, pct, color, ph) {
  const start = -Math.PI / 2, clamped = Math.max(0, Math.min(100, pct));
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r + 15, ph, ph + Math.PI * 0.45); ctx.strokeStyle = rgba1(color, 0.55); ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + 15, ph + Math.PI, ph + Math.PI * 1.45); ctx.stroke(); ctx.restore();
  if (clamped > 0.4) {
    const end = start + (clamped / 100) * Math.PI * 2;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, start, end); ctx.lineCap = "round"; ctx.shadowColor = color; ctx.shadowBlur = 22; ctx.strokeStyle = color; ctx.lineWidth = 14; ctx.stroke(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(cx + Math.cos(end) * r, cy + Math.sin(end) * r, 5, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.fill(); ctx.restore();
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; setFont1(ctx, 32); neonText1(ctx, `${Math.round(clamped)}%`, cx, cy - 2, color, 14);
}

function drawDynamic1(ctx, k, L, particles) {
  const phase = (k / FRAMES_1) * Math.PI * 2, loop = k / FRAMES_1, p = easeOut1(Math.min(k / INTRO_1, 1));
  particles.forEach((pt) => {
    const y = (((pt.y0 - pt.c * H_1 * loop) % H_1) + H_1) % H_1;
    const x = pt.x + Math.sin(phase * pt.c + pt.ph) * pt.amp;
    ctx.fillStyle = rgba1(pt.color, Math.max(pt.a * (0.55 + 0.45 * Math.sin(phase * pt.c * 2 + pt.ph)), 0.05));
    ctx.beginPath(); ctx.arc(x, y, pt.r, 0, Math.PI * 2); ctx.fill();
  });
  const pl = L.pill, dotX = pl.x + 28, dotY = pl.y + pl.h / 2, ringFrac = (loop * 2) % 1;
  ctx.save(); ctx.beginPath(); ctx.arc(dotX, dotY, 7 + 12 * ringFrac, 0, Math.PI * 2); ctx.strokeStyle = rgba1(C_1.green, 0.8 * (1 - ringFrac)); ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(dotX, dotY, 7 + Math.sin(phase * 2) * 1.2, 0, Math.PI * 2); ctx.fillStyle = C_1.green; ctx.shadowColor = C_1.green; ctx.shadowBlur = 14 + 8 * Math.sin(phase * 2); ctx.fill(); ctx.restore();
  L.boxes.forEach((b, i) => {
    const bx = L.px + 18 + i * (L.bW + L.bGap), by = 226;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; setFont1(ctx, 62);
    neonText1(ctx, String(Math.round(Number(b.n) * p)).padStart(2, "0"), bx + L.bW / 2, by + 50, b.c, 26 + 6 * Math.sin(phase + i));
  });
  const x1 = L.px, x2 = L.px + L.midW + L.midGap, x3 = L.px + (L.midW + L.midGap) * 2, midY = L.midY;
  drawGaugeDynamic1(ctx, x1 + 92, midY + 134, 56, L.ramPct * p, levelColor1(L.ramPct), phase);
  drawGaugeDynamic1(ctx, x2 + 92, midY + 134, 56, L.loadPct * p, levelColor1(L.loadPct), -phase);
  ctx.textAlign = "right"; ctx.textBaseline = "middle"; setFont1(ctx, 64); neonText1(ctx, `${Math.round(L.lat * p)}`, x3 + L.midW / 2 + 28, midY + 112, L.latColor, 26);
  const barX = x3 + 28, barW = L.midW - 56, barPct = Math.min(L.lat / 500, 1) * p;
  ctx.save(); roundRectPath1(ctx, barX, midY + 156, Math.max(barW * barPct, 12), 12, 6); ctx.shadowColor = L.latColor; ctx.shadowBlur = 16; ctx.fillStyle = L.latColor; ctx.fill(); ctx.restore();
}

async function generateUptimeImage1(data) {
  const animated = !!GIFEncoder, scale = animated ? GIF_SCALE_1 : 1;
  const outW = Math.round(W_1 * scale), outH = Math.round(H_1 * scale);
  const L = buildLayout1(data), particles = makeParticles1();
  const staticCanvas = createCanvas(outW, outH);
  const sctx = staticCanvas.getContext('2d'); sctx.scale(scale, scale); drawStatic1(sctx, data, L);
  const canvas = createCanvas(outW, outH);
  const cacheDir = path.join(__dirname, 'cache'); fs.ensureDirSync(cacheDir);
  if (!animated) {
    const ctx = canvas.getContext('2d'); ctx.drawImage(staticCanvas, 0, 0); ctx.save(); ctx.scale(scale, scale); drawDynamic1(ctx, INTRO_1 + 2, L, particles); ctx.restore();
    const pngPath = path.join(cacheDir, `uptime_${Date.now()}.png`); fs.writeFileSync(pngPath, canvas.toBuffer('image/png')); return pngPath;
  }
  const gifPath = path.join(cacheDir, `uptime_${Date.now()}.gif`);
  const encoder = new GIFEncoder(outW, outH);
  const output = fs.createWriteStream(gifPath);
  const finished = new Promise((resolve, reject) => { output.on('finish', resolve); output.on('error', reject); });
  encoder.createReadStream().pipe(output); encoder.start(); encoder.setRepeat(0); encoder.setDelay(DELAY_1); encoder.setQuality(12);
  for (let k = 0; k < FRAMES_1; k++) {
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, outW, outH); ctx.drawImage(staticCanvas, 0, 0);
    ctx.save(); ctx.scale(scale, scale); drawDynamic1(ctx, k, L, particles); ctx.restore();
    encoder.addFrame(ctx);
  }
  encoder.finish(); await finished;
  return gifPath;
}

async function runMode1({ api, event }) {
  const { threadID, messageID } = event;
  const sendLoading = await api.sendMessage("⏳ Generating animated system analytics...", threadID);
  const uptime = process.uptime();
  const data = {
    days: Math.floor(uptime / 86400),
    hours: Math.floor((uptime % 86400) / 3600),
    mins: Math.floor((uptime % 3600) / 60),
    secs: Math.floor(uptime % 60),
    usedRam: (process.memoryUsage().rss / 1024 / 1024).toFixed(1),
    totalRam: (os.totalmem() / 1024 / 1024 / 1024).toFixed(1),
    freeRam: (os.freemem() / 1024 / 1024 / 1024).toFixed(1),
    cpuUsage: os.loadavg()[0].toFixed(2),
    cpuCores: os.cpus().length,
    cpuModel: os.cpus()[0].model,
    cpuSpeed: os.cpus()[0].speed,
    architecture: os.arch(),
    dbStatus: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
    dbStatusColor: mongoose.connection.readyState === 1 ? "#00ff88" : "#ff3366",
    timeNow: moment.tz("Asia/Dhaka").format("hh:mm:ss A"),
    dateNow: moment.tz("Asia/Dhaka").format("DD/MM/YYYY"),
    timezone: "Asia/Dhaka (GMT+6)",
    latency: Math.max(0, Date.now() - (event.timestamp || Date.now())),
    nodeVersion: process.version,
    mongooseVersion: mongoose.version,
    platform: os.platform(),
    hostname: os.hostname(),
    osType: os.type(),
    osRelease: os.release()
  };
  const imagePath = await generateUptimeImage1(data);
  if (sendLoading && sendLoading.messageID) await api.unsendMessage(sendLoading.messageID, threadID).catch(() => {});
  return api.sendMessage({ body: "𝐒𝐘𝐒𝐓𝐄𝐌 𝐀𝐍𝐀𝐋𝐘𝐓𝐈𝐂𝐒", attachment: fs.createReadStream(imagePath) }, threadID, () => fs.unlink(imagePath).catch(() => {}), messageID);
}

/* ============================================================================
 * MODES 2, 3, 4 (from uptime_2.js)
 * ========================================================================== */
function drawRoundRect2(ctx, x, y, width, height, radius) {
  radius = typeof radius === 'number' ? { tl: radius, tr: radius, br: radius, bl: radius } : Object.assign({ tl: 0, tr: 0, br: 0, bl: 0 }, radius);
  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y); ctx.lineTo(x + width - radius.tr, y); ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
  ctx.lineTo(x + width, y + height - radius.br); ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
  ctx.lineTo(x + radius.bl, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
  ctx.lineTo(x, y + radius.tl); ctx.quadraticCurveTo(x, y, x + radius.tl, y); ctx.closePath();
}
function roundRect2(ctx, x, y, w, h, r) { drawRoundRect2(ctx, x, y, w, h, r); }

async function runMode2({ message, event }) {
  const cacheDir = path.join(__dirname, "cache"); fs.ensureDirSync(cacheDir);
  const imgPath = path.join(cacheDir, `halftime_${event.senderID}_${Date.now()}.png`);
  const uptimeSeconds = process.uptime();
  const strDays = String(Math.floor(uptimeSeconds / 86400)).padStart(2, '0');
  const strHours = String(Math.floor((uptimeSeconds % 86400) / 3600)).padStart(2, '0');
  const strMins = String(Math.floor((uptimeSeconds % 3600) / 60)).padStart(2, '0');
  const strSecs = String(Math.floor(uptimeSeconds % 60)).padStart(2, '0');
  const totalMem = os.totalmem(), usedMem = totalMem - os.freemem();
  const memMB = (usedMem / 1024 / 1024).toFixed(1), ramPercent = Math.min(Math.round((usedMem / totalMem) * 100), 100);
  const cpuPercent = Math.min(Math.round((os.loadavg()[0] / os.cpus().length) * 100) || 12, 99);
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase();
  const dayStr = now.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const width = 1920, height = 1080, canvas = createCanvas(width, height), ctx = canvas.getContext("2d");
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 100, width / 2, height / 2, 1200);
  bgGrad.addColorStop(0, "#0e1329"); bgGrad.addColorStop(0.5, "#080a18"); bgGrad.addColorStop(1, "#03040a");
  ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, width, height);
  drawRoundRect2(ctx, 30, 30, width - 60, height - 60, 28); ctx.strokeStyle = "rgba(0, 210, 255, 0.35)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "rgba(11, 16, 38, 0.85)"; drawRoundRect2(ctx, 50, 45, width - 100, 115, 20); ctx.fill(); ctx.strokeStyle = "rgba(0, 210, 255, 0.45)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = "bold 42px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ffffff"; ctx.fillText(`👑 ${AUTHOR_NAME} 👑`, 85, 110);
  ctx.font = "bold 20px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ff9e00"; ctx.fillText("BOT HALF TIME • LIVE SYSTEM STATUS", 85, 142);
  ctx.textAlign = "right"; ctx.font = "bold 32px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ffd700"; ctx.fillText(timeStr, width - 85, 102);
  ctx.font = "bold 16px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#a5b0e8"; ctx.fillText(`${dateStr}  •  ${dayStr}`, width - 85, 136);
  const cx = width / 2, cy = 530, r = 260;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.strokeStyle = "#00d2ff"; ctx.lineWidth = 20; ctx.stroke();
  ctx.textAlign = "center"; ctx.font = "bold 40px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ffd700"; ctx.fillText("HALF TIME UPTIME", cx, cy - 68);
  const boxes = [{ val: strDays, label: "DAYS", c: "#00d2ff" }, { val: strHours, label: "HOURS", c: "#9d4edd" }, { val: strMins, label: "MINUTES", c: "#ff7b00" }, { val: strSecs, label: "SECONDS", c: "#ffd700" }];
  boxes.forEach((b, i) => {
    const bx = cx - 218 + i * 112, by = cy - 22;
    ctx.fillStyle = "rgba(18, 24, 48, 0.95)"; drawRoundRect2(ctx, bx, by, 100, 85, 12); ctx.fill(); ctx.strokeStyle = b.c; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = "bold 36px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ffffff"; ctx.fillText(b.val, bx + 50, by + 48);
    ctx.font = "bold 13px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = b.c; ctx.fillText(b.label, bx + 50, by + 71);
  });
  ctx.font = "bold 22px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ffffff"; ctx.fillText(`👑 ${AUTHOR_NAME} CHAT BOT  •  CPU ${cpuPercent}% • RAM ${memMB} MB (${ramPercent}%) 👑`, width / 2, 1018);
  await fs.writeFile(imgPath, canvas.toBuffer("image/png"));
  const res = await message.reply({ body: "", attachment: fs.createReadStream(imgPath) });
  setTimeout(() => fs.unlink(imgPath).catch(() => {}), 5000);
  return res;
}

async function runMode3({ api, message, event }) {
  const sendMsg = message && typeof message.reply === "function" ? (c) => message.reply(c) : (c) => api.sendMessage(c, event.threadID, event.messageID);
  const start = Date.now(), uptime = process.uptime();
  const days = Math.floor(uptime / 86400), hours = Math.floor((uptime % 86400) / 3600), minutes = Math.floor((uptime % 3600) / 60), seconds = Math.floor(uptime % 60);
  const mem = process.memoryUsage(), usedRAM = (mem.heapUsed / 1024 / 1024).toFixed(1), ping = Date.now() - start;
  const width = 980, height = 640, canvas = createCanvas(width, height), ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0b0b16"; ctx.fillRect(0, 0, width, height);
  roundRect2(ctx, 35, 35, 910, 570, 28); ctx.fillStyle = "rgba(12, 12, 24, 0.96)"; ctx.fill(); ctx.strokeStyle = "rgba(167, 139, 250, 0.4)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#7c3aed"; roundRect2(ctx, 55, 55, 870, 68, 16); ctx.fill();
  ctx.font = "bold 30px Arial"; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.fillText(`${AUTHOR_NAME}  •  BOT STATUS`, 490, 98);
  ctx.font = "bold 34px Arial"; ctx.fillText(`${days}d   ${hours}h   ${minutes}m   ${seconds}s`, 490, 215);
  const cards = [["PING", `${ping} ms`, 60, "#34d399"], ["PROCESS RAM", `${usedRAM} MB`, 280, "#fbbf24"], ["CPU LOAD", os.loadavg()[0].toFixed(2), 500, "#22d3ee"], ["CPU CORES", `${os.cpus().length}`, 720, "#a78bfa"]];
  cards.forEach(([t, v, x, c]) => {
    ctx.fillStyle = "rgba(24, 24, 46, 0.95)"; roundRect2(ctx, x, 255, 200, 85, 12); ctx.fill();
    ctx.fillStyle = c; ctx.fillRect(x, 255, 200, 4);
    ctx.font = "bold 13px Arial"; ctx.fillStyle = "#a5b4fc"; ctx.fillText(t, x + 100, 287);
    ctx.font = "bold 22px Arial"; ctx.fillStyle = "#ffffff"; ctx.fillText(v, x + 100, 317);
  });
  ctx.textAlign = "right"; ctx.font = "bold 18px Arial"; ctx.fillStyle = "#c4b5fd"; ctx.fillText(AUTHOR_NAME, 890, 540);
  const cachePath = path.join(__dirname, "cache"); fs.ensureDirSync(cachePath);
  const filePath = path.join(cachePath, `status_${Date.now()}.png`);
  await fs.writeFile(filePath, canvas.toBuffer("image/png"));
  await sendMsg({ body: "BOT STATUS CARD", attachment: fs.createReadStream(filePath) });
  setTimeout(() => fs.unlink(filePath).catch(() => {}), 30000);
}

async function runMode4({ api, message, event }) {
  const sendMsg = message && typeof message.reply === "function" ? (c, cb) => message.reply(c, cb) : (c, cb) => api.sendMessage(c, event.threadID, cb, event.messageID);
  const startTime = Date.now(), uptimeSeconds = process.uptime();
  const days = Math.floor(uptimeSeconds / 86400), hours = Math.floor((uptimeSeconds % 86400) / 3600), minutes = Math.floor((uptimeSeconds % 3600) / 60), seconds = Math.floor(uptimeSeconds % 60);
  const totalMem = os.totalmem() / 1024 / 1024 / 1024, usedMem = totalMem - os.freemem() / 1024 / 1024 / 1024;
  const ramPercent = Math.min(100, Math.round((usedMem / totalMem) * 100));
  const width = 1920, height = 1080, canvas = createCanvas(width, height), ctx = canvas.getContext("2d");
  ctx.fillStyle = "#080b11"; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#00f0ff"; ctx.lineWidth = 8; ctx.strokeRect(60, 60, width - 120, height - 120);
  ctx.fillStyle = "#00f0ff"; ctx.font = "bold 48px Arial"; ctx.fillText(`[${AUTHOR_NAME}]  |  ${moment().tz("Asia/Dhaka").format("DD/MM/YYYY")}`, 140, 175);
  [["DAYS", `${days}d`, 260, "#00f0ff"], ["HOURS", `${hours}h`, 410, "#ff007f"], ["MINUTES", `${minutes}m`, 560, "#ffd700"], ["SECONDS", `${seconds}s`, 710, "#00ff66"]].forEach(([l, v, y, c]) => {
    ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.strokeRect(140, y, 420, 120);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 46px Arial"; ctx.fillText(v, 170, y + 60);
    ctx.fillStyle = c; ctx.font = "bold 22px Arial"; ctx.fillText(l, 170, y + 96);
  });
  try {
    const avatarUrl = `https://graph.facebook.com/${event.senderID}/picture?height=1000&width=1000&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
    const imgRes = await axios.get(avatarUrl, { responseType: "arraybuffer", timeout: 6000 });
    const userImg = await loadImage(Buffer.from(imgRes.data));
    ctx.drawImage(userImg, 680, 260, 580, 580);
  } catch (_) {}
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd700"; ctx.font = "bold 42px Arial"; ctx.fillText(`Developed by: ${AUTHOR_NAME}`, width / 2, 915);
  ctx.fillStyle = "#00ff66"; ctx.font = "bold 42px Arial"; ctx.fillText(`RAM: ${ramPercent}%  •  PING: ${Date.now() - startTime}ms`, width / 2, 975);
  const cacheDir = path.join(__dirname, "cache"); fs.ensureDirSync(cacheDir);
  const imagePath = path.join(cacheDir, `upt_hd_${Date.now()}.png`);
  fs.writeFileSync(imagePath, canvas.toBuffer("image/png"));
  return sendMsg({ attachment: fs.createReadStream(imagePath) }, () => fs.unlink(imagePath).catch(() => {}));
}

/* ============================================================================
 * MODES 5 & 6: HUD Overview (from up.js)
 * ========================================================================== */
function fmtBytes5(bytes) { return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB'; }
function fmtUptime5(seconds) {
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60), s = Math.floor(seconds % 60);
  return `${d}d ${h}h ${m}m ${s}s`;
}
function roundRect5(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawPanel5(ctx, x, y, w, h, r = 20) {
  ctx.save(); ctx.shadowColor = 'rgba(45,150,255,0.6)'; ctx.shadowBlur = 18; roundRect5(ctx, x, y, w, h, r);
  ctx.fillStyle = '#050f20'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1c6fe0'; ctx.stroke(); ctx.restore();
}
function drawProgressBar5(ctx, x, y, w, h, pct, color) {
  roundRect5(ctx, x, y, w, h, h / 2); ctx.fillStyle = '#0b1b33'; ctx.fill();
  roundRect5(ctx, x, y, Math.max(h, (w * Math.min(pct, 100)) / 100), h, h / 2); ctx.fillStyle = color; ctx.fill();
}
function drawGauge5(ctx, cx, cy, radius, pct, color, fontSize = 30) {
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.strokeStyle = '#0b1b33'; ctx.lineWidth = 26; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.min(pct, 100)) / 100); ctx.strokeStyle = color; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.stroke();
  ctx.fillStyle = '#f5faff'; ctx.font = `bold ${fontSize}px Sans`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${pct.toFixed(2)}%`, cx, cy);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

async function generateHUD5({ timestamp }) {
  const totalMem = os.totalmem(), usedMem = totalMem - os.freemem();
  const ramPct = (usedMem / totalMem) * 100, cpuPct = Math.min(100, (os.loadavg()[0] / os.cpus().length) * 100);
  const rawStats = readCommandStats();
  const topCommands = Object.entries(rawStats).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count }));
  const maxCount = topCommands.length ? topCommands[0].count : 1;
  let storage = [], processes = [];
  if (si) {
    const [fsSize, procs] = await Promise.all([si.fsSize().catch(() => []), si.processes().catch(() => null)]);
    storage = fsSize.slice(0, 3).map((d) => ({ name: d.mount, used: d.used, size: d.size, pct: d.use }));
    if (procs && procs.list) processes = procs.list.sort((a, b) => b.cpu - a.cpu).slice(0, 5).map((p) => ({ name: p.name, cpu: p.cpu.toFixed(2) + '%', mem: (p.memRss / 1024).toFixed(1) + ' MB' }));
  }
  const W = 3400, H = 2000, canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#03080f'; ctx.fillRect(0, 0, W, H);
  drawPanel5(ctx, 30, 30, W - 60, H - 60, 34);
  ctx.fillStyle = '#38ecff'; ctx.font = 'bold 78px Sans'; ctx.fillText(`● SYSTEM OVERVIEW — ${AUTHOR_NAME}`, 110, 150);
  drawPanel5(ctx, 110, 230, 1900, 1050);
  [['BOT UPTIME', fmtUptime5(process.uptime())], ['PING', `${Date.now() - timestamp} ms`], ['RAM', `${fmtBytes5(usedMem)} / ${fmtBytes5(totalMem)}`], ['CPU LOAD', `${cpuPct.toFixed(2)}%`], ['PLATFORM', `${os.platform()} (${os.arch()})`], ['NODE.JS', process.version], ['HOSTNAME', os.hostname()]]
    .forEach(([label, val], i) => {
      const ry = 350 + i * 140;
      ctx.fillStyle = '#39ffb8'; ctx.font = 'bold 40px monospace'; ctx.fillText(label, 210, ry);
      ctx.fillStyle = '#f5faff'; ctx.font = '40px monospace'; ctx.fillText(':  ' + val, 690, ry);
      if (label === 'RAM') drawProgressBar5(ctx, 690, ry + 30, 950, 30, ramPct, '#38ecff');
    });
  drawPanel5(ctx, 2060, 230, 1230, 500);
  ctx.fillStyle = '#38ecff'; ctx.font = 'bold 36px Sans'; ctx.fillText('● CPU USAGE', 2105, 290);
  drawGauge5(ctx, 2290, 490, 145, cpuPct, '#4a90ff', 50);
  drawPanel5(ctx, 2060, 780, 1230, 500);
  ctx.fillStyle = '#38ecff'; ctx.font = 'bold 36px Sans'; ctx.fillText('● RAM USAGE', 2105, 840);
  drawGauge5(ctx, 2290, 1040, 145, ramPct, '#39ffb8', 50);
  drawPanel5(ctx, 110, 1330, 1026, 500);
  ctx.fillStyle = '#38ecff'; ctx.font = 'bold 36px Sans'; ctx.fillText('☰  STORAGE', 155, 1395);
  (storage.length ? storage : [{ name: '/', used: 0, size: 1, pct: 0 }]).forEach((d, i) => {
    const sy = 1480 + i * 115; ctx.fillStyle = '#f5faff'; ctx.font = 'bold 30px monospace'; ctx.fillText(d.name, 155, sy); drawProgressBar5(ctx, 410, sy - 26, 380, 22, d.pct, '#4a90ff');
  });
  drawPanel5(ctx, 1186, 1330, 1026, 500);
  ctx.fillStyle = '#38ecff'; ctx.font = 'bold 36px Sans'; ctx.fillText('★  TOP COMMANDS', 1231, 1395);
  (topCommands.length ? topCommands : [{ name: 'N/A', count: 0 }]).forEach((c, i) => {
    const cy = 1485 + i * 82; ctx.fillStyle = '#f5faff'; ctx.font = 'bold 30px monospace'; ctx.fillText(`${i + 1}. ${c.name}`, 1231, cy); drawProgressBar5(ctx, 1231, cy + 18, 860, 18, (c.count / maxCount) * 100, '#39ffb8');
  });
  drawPanel5(ctx, 2262, 1330, 1026, 500);
  ctx.fillStyle = '#38ecff'; ctx.font = 'bold 36px Sans'; ctx.fillText('☰  TOP PROCESSES', 2307, 1395);
  (processes.length ? processes : [{ name: 'node', cpu: '—', mem: '—' }]).forEach((p, i) => {
    const py = 1475 + i * 72; ctx.fillStyle = '#f5faff'; ctx.font = 'bold 30px monospace'; ctx.fillText(`${p.name}  ${p.cpu}  ${p.mem}`, 2307, py);
  });
  return canvas.toBuffer('image/png');
}

async function runMode5Or6({ api, event }, withBody) {
  const { threadID, messageID, timestamp } = event;
  const cachePath = path.join(__dirname, 'cache', `up_hud_${Date.now()}.png`);
  fs.ensureDirSync(path.join(__dirname, 'cache'));
  const buffer = await generateHUD5({ timestamp: timestamp || Date.now() });
  fs.writeFileSync(cachePath, buffer);
  const payload = { attachment: fs.createReadStream(cachePath) };
  if (withBody) {
    const uptime = process.uptime();
    const uptimeStr = `${Math.floor(uptime / 86400)}d ${Math.floor((uptime % 86400) / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`;
    const ping = Date.now() - (timestamp || Date.now());
    const totalMem = os.totalmem(), usedMem = totalMem - os.freemem();
    payload.body =
`✧━━━━━━━━━━━━━━━━━━━━✧
    𝗦𝗬𝗦𝗧𝗘𝗠 𝗢𝗩𝗘𝗥𝗩𝗜𝗘𝗪
✧━━━━━━━━━━━━━━━━━━━━✧
⏱ Uptime   : ${uptimeStr}
🏓 Ping    : ${ping} ms
📦 Node    : ${process.version}
🖥 Platform: ${os.platform()} (${os.arch()})
💾 Memory  : ${(usedMem / 1024 / 1024 / 1024).toFixed(2)} GB / ${(totalMem / 1024 / 1024 / 1024).toFixed(2)} GB
✧━━━━━━━━━━━━━━━━━━━━✧
⚡ Powered by ${AUTHOR_NAME}`;
  }
  return api.sendMessage(payload, threadID, () => fs.unlink(cachePath).catch(() => {}), messageID);
}

/* ============================================================================
 * EXPORTED COMMAND
 * ========================================================================== */
module.exports = {
  config: {
    name: "up",
    aliases: ["upall", "uptime"],
    version: "13.0",
    author: AUTHOR_NAME,
    countDown: 2,
    role: 0,
    description: "Unified Random Multi-Style Uptime Dashboard (3 sources, 6 modes)",
    category: "system",
    guide: "{pn}"
  },

  onChat: async function ({ event }) {
    const body = (event.body || '').trim();
    if (!body) return;
    const match = body.match(/^[^a-zA-Z0-9]*([a-zA-Z0-9_]+)/);
    if (!match) return;
    const cmd = match[1].toLowerCase();
    const data = readCommandStats();
    data[cmd] = (data[cmd] || 0) + 1;
    writeCommandStats(data);
  },

  onStart: async function (context) {
    const mode = pickRandomMode(context.event && context.event.senderID, 6);
    if (mode === 1) return await runMode1(context);
    if (mode === 2) return await runMode2(context);
    if (mode === 3) return await runMode3(context);
    if (mode === 4) return await runMode4(context);
    if (mode === 5) return await runMode5Or6(context, false);
    return await runMode5Or6(context, true);
  }
};
