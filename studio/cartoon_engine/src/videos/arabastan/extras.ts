// Painted "extras" for story staging: hooded mages, wolves, sheep, and a looming shadow figure.
// Same 600 x 1000 card design space as the cast (soles / paws at y = 975), animated per frame and stateless.
import { Pen } from "../../templates/bridge/toon";

const INK = "#140e1a";
type G = CanvasRenderingContext2D;

function fillInk(g: G, fill: string | CanvasGradient, w = 7) {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = w;
  g.strokeStyle = INK;
  g.lineJoin = "round";
  g.stroke();
}

function glowDot(g: G, x: number, y: number, r: number, col: string) {
  const h = g.createRadialGradient(x, y, 0, x, y, r * 3);
  h.addColorStop(0, col);
  h.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = h;
  g.beginPath();
  g.arc(x, y, r * 3, 0, 7);
  g.fill();
  g.fillStyle = "#fff6e8";
  g.beginPath();
  g.arc(x, y, r * 0.55, 0, 7);
  g.fill();
}

/** hooded mage. mode: stand | kneel | cast | bow */
export function drawMage(p: Pen, f: number, seed: number, mode = "stand", robe = "#2a2238", trim = "#b8475f") {
  const g = p.g;
  const t = f / 30 + seed * 1.7;
  const kneel = mode === "kneel" || mode === "bow";
  const cast = mode === "cast";
  const H = kneel ? 560 : 820; // figure height
  const top = 975 - H;
  const sway = Math.sin(t * 1.6) * 6 + (cast ? Math.sin(t * 9) * 3 : 0);
  const bow = kneel ? 60 + Math.sin(t * 1.2) * 8 : 0;
  g.save();
  // robe
  g.beginPath();
  g.moveTo(300 - (kneel ? 200 : 150), 975);
  g.bezierCurveTo(300 - 160, 975 - H * 0.5, 300 - 95 + sway, top + 150, 300 - 70 + sway + bow * 0.4, top + 110);
  g.lineTo(300 + 80 + sway + bow * 0.4, top + 110);
  g.bezierCurveTo(300 + 110 + sway, top + 160, 300 + 170, 975 - H * 0.5, 300 + (kneel ? 210 : 160), 975);
  g.closePath();
  const rg = g.createLinearGradient(150, 0, 450, 0);
  rg.addColorStop(0, robe);
  rg.addColorStop(1, "#0d0a14");
  fillInk(g, rg);
  // robe folds + trim
  g.strokeStyle = "rgba(0,0,0,0.35)";
  g.lineWidth = 6;
  for (const dx of [-60, 0, 55]) {
    g.beginPath();
    g.moveTo(300 + dx + sway * 0.6, top + 200);
    g.quadraticCurveTo(300 + dx * 1.3, 975 - H * 0.3, 300 + dx * 1.5, 970);
    g.stroke();
  }
  g.strokeStyle = trim;
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(300 - (kneel ? 196 : 146), 960);
  g.lineTo(300 + (kneel ? 206 : 156), 960);
  g.stroke();
  // hood (head bowed forward when kneeling)
  const hx = 300 + sway + bow;
  const hy = top + 70 + bow * 0.5;
  g.beginPath();
  g.moveTo(hx - 95, hy + 60);
  g.bezierCurveTo(hx - 105, hy - 60, hx - 20, hy - 120, hx + 30, hy - 105);
  g.bezierCurveTo(hx + 95, hy - 80, hx + 105, hy + 20, hx + 90, hy + 70);
  g.closePath();
  fillInk(g, robe);
  // dark opening + glowing eyes
  g.beginPath();
  g.ellipse(hx + 14, hy + 5, 52, 60, 0.1, 0, 7);
  g.fillStyle = "#07050b";
  g.fill();
  if (!kneel || mode === "kneel") {
    const blink = Math.sin(t * 0.9 + seed) > 0.985 ? 0.2 : 1;
    g.globalAlpha = blink;
    glowDot(g, hx - 4, hy + 4, 7, "rgba(255,70,110,0.8)");
    glowDot(g, hx + 30, hy + 4, 7, "rgba(255,70,110,0.8)");
    g.globalAlpha = 1;
  }
  // hands
  if (cast) {
    const lift = 0.5 + 0.5 * Math.sin(t * 4);
    for (const sd of [-1, 1]) {
      const x = 300 + sd * 150 + sway;
      const y = top + 210 - lift * 40;
      g.beginPath();
      g.moveTo(300 + sd * 70 + sway, top + 220);
      g.quadraticCurveTo(300 + sd * 130, top + 260, x, y);
      g.lineWidth = 46;
      g.strokeStyle = INK;
      g.lineCap = "round";
      g.stroke();
      g.lineWidth = 32;
      g.strokeStyle = robe;
      g.stroke();
      glowDot(g, x, y - 10, 22 + lift * 10, "rgba(255,60,110,0.9)");
    }
  } else {
    g.beginPath();
    g.ellipse(300 + sway * 0.5 + bow * 0.5, top + 300, 44, 28, 0, 0, 7);
    fillInk(g, "#c7a48a", 6);
  }
  g.restore();
}

/** wolf in side view. mode: prowl | snarl | lunge | flee */
export function drawWolf(p: Pen, f: number, seed: number, mode = "prowl") {
  const g = p.g;
  const speed = mode === "flee" ? 0.55 : mode === "lunge" ? 0.4 : mode === "prowl" ? 0.22 : 0;
  const ph = f * speed + seed;
  const crouch = mode === "snarl" ? 28 : mode === "prowl" ? 12 : 0;
  const by = 975 - 150 + crouch + Math.abs(Math.sin(ph)) * (mode === "flee" ? -16 : -5);
  const fur = "#8792a8";
  const furD = "#4e566a";
  g.save();
  if (mode === "flee") {
    g.translate(600, 0);
    g.scale(-1, 1); // runs away
  }
  // legs (4, phase-shifted)
  const leg = (x: number, phase: number, back: boolean) => {
    const sw = Math.sin(ph + phase) * (speed > 0 ? 26 : 2);
    g.beginPath();
    g.moveTo(x, by + 10);
    g.lineTo(x + sw * 0.5, by + 80);
    g.lineTo(x + sw, 972);
    g.lineWidth = 26;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.stroke();
    g.lineWidth = 15;
    g.strokeStyle = back ? furD : fur;
    g.stroke();
  };
  leg(170, Math.PI, true);
  leg(400, 0, true);
  // tail
  g.beginPath();
  g.moveTo(120, by - 30);
  g.bezierCurveTo(60, by - 60 + Math.sin(ph) * 10, 30, by + 10, 50, by + 40);
  g.bezierCurveTo(80, by + 10, 100, by - 10, 135, by);
  g.closePath();
  fillInk(g, furD, 6);
  // body
  g.beginPath();
  g.moveTo(120, by - 20);
  g.bezierCurveTo(150, by - 85, 380, by - 95, 430, by - 60);
  g.bezierCurveTo(460, by - 20, 440, by + 50, 400, by + 55);
  g.bezierCurveTo(300, by + 70, 170, by + 60, 130, by + 30);
  g.closePath();
  const bg = g.createLinearGradient(0, by - 90, 0, by + 70);
  bg.addColorStop(0, "#7c879e");
  bg.addColorStop(1, furD);
  fillInk(g, bg, 7);
  leg(200, 0.4, false);
  leg(420, Math.PI + 0.4, false);
  // head + snout
  const hy = by - 70 + (mode === "snarl" ? 22 : mode === "lunge" ? -10 : 0);
  const hx = 470 + (mode === "lunge" ? 20 : 0);
  g.beginPath();
  g.moveTo(hx - 50, hy + 50);
  g.bezierCurveTo(hx - 60, hy - 20, hx - 10, hy - 50, hx + 30, hy - 30);
  g.lineTo(hx + 105, hy + 5);
  g.lineTo(hx + 100, hy + 28);
  g.bezierCurveTo(hx + 60, hy + 50, hx, hy + 70, hx - 50, hy + 50);
  g.closePath();
  fillInk(g, fur, 7);
  // ears
  for (const dx of [-30, 0]) {
    g.beginPath();
    g.moveTo(hx + dx - 12, hy - 30);
    g.lineTo(hx + dx + 2, hy - 82);
    g.lineTo(hx + dx + 22, hy - 32);
    g.closePath();
    fillInk(g, furD, 6);
  }
  // snarl teeth
  if (mode === "snarl" || mode === "lunge") {
    g.fillStyle = "#f4efe6";
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(hx + 50 + i * 12, hy + 24);
      g.lineTo(hx + 56 + i * 12, hy + 38);
      g.lineTo(hx + 62 + i * 12, hy + 24);
      g.fill();
    }
  }
  g.fillStyle = INK;
  g.beginPath();
  g.arc(hx + 102, hy + 12, 8, 0, 7);
  g.fill();
  glowDot(g, hx + 28, hy - 6, 8, "rgba(255,214,80,0.95)");
  g.restore();
}

/** woolly sheep; grazes (head bob) */
export function drawSheep(p: Pen, f: number, seed: number) {
  const g = p.g;
  const ph = f * 0.06 + seed * 2.1;
  const graze = Math.max(0, Math.sin(ph)) * 40;
  const by = 975 - 150;
  g.save();
  for (const x of [220, 260, 370, 410]) {
    g.beginPath();
    g.moveTo(x, by + 40);
    g.lineTo(x, 972);
    g.lineWidth = 22;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.stroke();
    g.lineWidth = 12;
    g.strokeStyle = "#2a2226";
    g.stroke();
  }
  // wool cloud
  g.beginPath();
  const puffs = 11;
  for (let i = 0; i <= puffs; i++) {
    const a = (i / puffs) * Math.PI * 2;
    const x = 315 + Math.cos(a) * 140;
    const y = by - 10 + Math.sin(a) * 72;
    if (i === 0) g.moveTo(x, y);
    else g.quadraticCurveTo(315 + Math.cos(a - 0.3) * 175, by - 10 + Math.sin(a - 0.3) * 100, x, y);
  }
  g.closePath();
  const wg = g.createLinearGradient(0, by - 90, 0, by + 70);
  wg.addColorStop(0, "#fbf6ea");
  wg.addColorStop(1, "#c9bea8");
  fillInk(g, wg, 7);
  // head
  const hx = 470;
  const hy = by - 30 + graze;
  g.beginPath();
  g.ellipse(hx, hy, 44, 56, -0.5, 0, 7);
  fillInk(g, "#2e2528", 6);
  g.beginPath();
  g.ellipse(hx - 32, hy - 36, 26, 12, -0.4, 0, 7);
  fillInk(g, "#2e2528", 5);
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(hx + 10, hy - 14, 6, 0, 7);
  g.fill();
  g.restore();
}

/** featureless looming shadow figure (the unknown who drags her into the dark) */
export function drawShadow(p: Pen, f: number, seed: number) {
  const g = p.g;
  const t = f / 30 + seed;
  const sway = Math.sin(t * 0.9) * 10;
  g.save();
  const grad = g.createLinearGradient(0, 60, 0, 975);
  grad.addColorStop(0, "rgba(4,3,8,0.98)");
  grad.addColorStop(1, "rgba(4,3,8,0.75)");
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(80, 975);
  g.bezierCurveTo(120, 600, 170 + sway, 260, 230 + sway, 170);
  g.bezierCurveTo(250 + sway, 60, 360 + sway, 60, 380 + sway, 170);
  g.bezierCurveTo(440 + sway, 260, 490, 600, 530, 975);
  g.closePath();
  g.fill();
  // tendrils at the hem
  for (let i = 0; i < 6; i++) {
    const x = 110 + i * 75;
    g.beginPath();
    g.moveTo(x, 975);
    g.quadraticCurveTo(x + Math.sin(t * 2 + i) * 30, 930, x + 20, 900);
    g.lineWidth = 16;
    g.strokeStyle = "rgba(4,3,8,0.9)";
    g.stroke();
  }
  glowDot(g, 285 + sway, 165, 5, "rgba(150,255,200,0.6)");
  glowDot(g, 325 + sway, 165, 5, "rgba(150,255,200,0.6)");
  g.restore();
}

/** air spirit: a glowing wisp with a trailing tail and two calm eyes (solid core so the alpha-tested card holds it) */
export function drawSpirit(p: Pen, f: number, seed: number) {
  const g = p.g;
  const t = f / 30 + seed * 1.3;
  const sw = Math.sin(t * 2.2) * 30;
  g.save();
  const halo = g.createRadialGradient(300, 420, 20, 300, 420, 280);
  halo.addColorStop(0, "rgba(190,255,240,0.9)");
  halo.addColorStop(0.5, "rgba(120,230,220,0.55)");
  halo.addColorStop(1, "rgba(120,230,220,0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(300, 420, 280, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(300, 250);
  g.bezierCurveTo(420, 260, 430, 430, 360, 520);
  g.bezierCurveTo(330, 620, 360 + sw, 760, 300 + sw * 1.4, 900);
  g.bezierCurveTo(250 + sw, 760, 250, 620, 240, 520);
  g.bezierCurveTo(170, 430, 180, 260, 300, 250);
  g.closePath();
  const body = g.createLinearGradient(0, 250, 0, 900);
  body.addColorStop(0, "#e9fffa");
  body.addColorStop(1, "#6fd8cf");
  g.fillStyle = body;
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = "#2a7f86";
  g.stroke();
  // arms reaching (they carry her)
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.moveTo(300 + sd * 70, 430);
    g.quadraticCurveTo(300 + sd * 170, 400 + Math.sin(t * 3 + sd) * 30, 300 + sd * 200, 330);
    g.lineWidth = 26;
    g.strokeStyle = "#bff5ec";
    g.lineCap = "round";
    g.stroke();
  }
  g.fillStyle = "#1b4f5a";
  for (const dx of [-28, 28]) {
    g.beginPath();
    g.ellipse(300 + dx, 360, 9, 14, 0, 0, 7);
    g.fill();
  }
  g.restore();
}

/** Zaydoun, the white-robed sage: long white beard (it moves when he speaks), staff with an emerald orb.
 *  talk = 0..1 mouth opening from the voice track. */
export function drawSage(p: Pen, f: number, seed: number, talk = 0) {
  const g = p.g;
  const t = f / 30 + seed;
  const sway = Math.sin(t * 1.1) * 4;
  g.save();
  // staff (behind the far hand)
  g.lineCap = "round";
  g.strokeStyle = INK;
  g.lineWidth = 26;
  g.beginPath();
  g.moveTo(455, 960);
  g.lineTo(440 + sway * 0.3, 210);
  g.stroke();
  g.strokeStyle = "#7a5634";
  g.lineWidth = 15;
  g.stroke();
  glowDot(g, 440 + sway * 0.3, 195, 22 + Math.sin(t * 3) * 3, "rgba(80,255,170,0.85)");
  // robe
  g.beginPath();
  g.moveTo(140, 975);
  g.bezierCurveTo(150, 640, 205 + sway, 360, 235 + sway, 330);
  g.lineTo(365 + sway, 330);
  g.bezierCurveTo(395 + sway, 360, 450, 640, 460, 975);
  g.closePath();
  const rg = g.createLinearGradient(140, 0, 460, 0);
  rg.addColorStop(0, "#f4f1ea");
  rg.addColorStop(1, "#b9bccb");
  fillInk(g, rg, 7);
  g.strokeStyle = "#3f6fae";
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(300 + sway, 360);
  g.lineTo(300, 970);
  g.stroke();
  g.strokeStyle = "rgba(60,70,100,0.25)";
  g.lineWidth = 6;
  for (const dx of [-80, -35, 45, 90]) {
    g.beginPath();
    g.moveTo(300 + dx * 0.5 + sway, 420);
    g.quadraticCurveTo(300 + dx, 700, 300 + dx * 1.3, 965);
    g.stroke();
  }
  // hands
  g.beginPath();
  g.ellipse(440 + sway * 0.3, 520, 26, 30, 0, 0, 7);
  fillInk(g, "#d8b090", 6);
  g.beginPath();
  g.ellipse(215 + sway, 560, 24, 28, 0, 0, 7);
  fillInk(g, "#d8b090", 6);
  // head
  const hx = 300 + sway;
  const hy = 245;
  g.beginPath();
  g.ellipse(hx, hy, 62, 74, 0, 0, 7);
  fillInk(g, "#d8b090", 7);
  // white hair mane
  g.beginPath();
  g.moveTo(hx - 70, hy + 40);
  g.bezierCurveTo(hx - 95, hy - 60, hx - 40, hy - 110, hx, hy - 105);
  g.bezierCurveTo(hx + 40, hy - 110, hx + 95, hy - 60, hx + 70, hy + 40);
  g.bezierCurveTo(hx + 60, hy - 30, hx + 30, hy - 60, hx, hy - 62);
  g.bezierCurveTo(hx - 30, hy - 60, hx - 60, hy - 30, hx - 70, hy + 40);
  g.closePath();
  fillInk(g, "#f2f2f4", 6);
  // eyes (calm, half closed) + brows
  g.fillStyle = INK;
  for (const dx of [-22, 22]) {
    g.beginPath();
    g.ellipse(hx + dx, hy - 6, 9, 4.5, 0, 0, 7);
    g.fill();
    g.strokeStyle = "#e9e9ee";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(hx + dx - 14, hy - 22);
    g.lineTo(hx + dx + 14, hy - 24 + (dx < 0 ? 3 : 0));
    g.stroke();
  }
  // mouth (dark gap behind the moustache when speaking)
  const jaw = talk * 22;
  if (talk > 0.05) {
    g.fillStyle = "#3a1a22";
    g.beginPath();
    g.ellipse(hx, hy + 38 + jaw * 0.3, 16, 4 + jaw * 0.5, 0, 0, 7);
    g.fill();
  }
  // long beard: drops with the jaw
  g.beginPath();
  g.moveTo(hx - 48, hy + 22);
  g.bezierCurveTo(hx - 58, hy + 120 + jaw, hx - 22, hy + 230 + jaw, hx + Math.sin(t * 1.4) * 8, hy + 270 + jaw);
  g.bezierCurveTo(hx + 22, hy + 230 + jaw, hx + 58, hy + 120 + jaw, hx + 48, hy + 22);
  g.bezierCurveTo(hx + 30, hy + 42 + jaw * 0.6, hx - 30, hy + 42 + jaw * 0.6, hx - 48, hy + 22);
  g.closePath();
  const bg = g.createLinearGradient(0, hy, 0, hy + 270);
  bg.addColorStop(0, "#ffffff");
  bg.addColorStop(1, "#d4d7e2");
  fillInk(g, bg, 6);
  // moustache
  g.beginPath();
  g.moveTo(hx - 34, hy + 34);
  g.quadraticCurveTo(hx, hy + 18, hx + 34, hy + 34);
  g.quadraticCurveTo(hx, hy + 30, hx - 34, hy + 34);
  fillInk(g, "#ffffff", 4);
  g.restore();
}

/** the talking ram: curled horns, jaw drops while it speaks */
export function drawRam(p: Pen, f: number, seed: number, talk = 0) {
  const g = p.g;
  const ph = f * 0.05 + seed;
  const by = 975 - 170;
  g.save();
  for (const x of [215, 255, 375, 415]) {
    g.beginPath();
    g.moveTo(x, by + 40);
    g.lineTo(x, 972);
    g.lineWidth = 24;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.stroke();
    g.lineWidth = 13;
    g.strokeStyle = "#3a2e28";
    g.stroke();
  }
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = 310 + Math.cos(a) * 150;
    const y = by - 10 + Math.sin(a) * 78;
    if (i === 0) g.moveTo(x, y);
    else g.quadraticCurveTo(310 + Math.cos(a - 0.26) * 185, by - 10 + Math.sin(a - 0.26) * 104, x, y);
  }
  g.closePath();
  const wg = g.createLinearGradient(0, by - 90, 0, by + 70);
  wg.addColorStop(0, "#e8dcc4");
  wg.addColorStop(1, "#a8987c");
  fillInk(g, wg, 7);
  // head (faces the viewer, three-quarter)
  const hx = 455;
  const hy = by - 95 + Math.sin(ph) * 3;
  const jaw = talk * 26;
  g.beginPath();
  g.moveTo(hx - 50, hy - 40);
  g.bezierCurveTo(hx - 60, hy + 40, hx - 30, hy + 95 + jaw, hx, hy + 100 + jaw);
  g.bezierCurveTo(hx + 30, hy + 95 + jaw, hx + 60, hy + 40, hx + 50, hy - 40);
  g.bezierCurveTo(hx + 30, hy - 70, hx - 30, hy - 70, hx - 50, hy - 40);
  g.closePath();
  fillInk(g, "#4a3c34", 6);
  if (talk > 0.05) {
    g.fillStyle = "#24100f";
    g.beginPath();
    g.ellipse(hx, hy + 78 + jaw * 0.5, 16, 3 + jaw * 0.35, 0, 0, 7);
    g.fill();
  }
  // curled horns
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.arc(hx + sd * 52, hy + 2, 32, Math.PI * 1.05, Math.PI * 2.9);
    g.lineWidth = 30;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 20;
    g.strokeStyle = "#c9b48a";
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(90,70,40,0.6)";
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.beginPath();
      g.moveTo(hx + sd * 52 + Math.cos(a) * 24, hy + 2 + Math.sin(a) * 24);
      g.lineTo(hx + sd * 52 + Math.cos(a) * 40, hy + 2 + Math.sin(a) * 40);
      g.stroke();
    }
  }
  // wise amber eyes
  for (const dx of [-20, 20]) {
    g.fillStyle = "#f3e2a0";
    g.beginPath();
    g.ellipse(hx + dx, hy + 4, 9, 7, 0, 0, 7);
    g.fill();
    g.fillStyle = INK;
    g.fillRect(hx + dx - 6, hy + 2, 12, 4);
  }
  g.restore();
}

/** the Marid: a huge emerald smoke-jinn rising from the ring, arms crossed; eyes flare while it speaks */
export function drawMarid(p: Pen, f: number, seed: number, talk = 0) {
  const g = p.g;
  const t = f / 30 + seed;
  g.save();
  // smoke tail spiralling down
  for (let i = 0; i < 9; i++) {
    const y = 980 - i * 60;
    const x = 300 + Math.sin(t * 2 + i * 0.7) * (20 + i * 6);
    const r = 30 + i * 12;
    const c = g.createRadialGradient(x, y, 2, x, y, r);
    c.addColorStop(0, "rgba(120,255,190,0.95)");
    c.addColorStop(1, "rgba(40,170,110,0.0)");
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  // torso
  g.beginPath();
  g.moveTo(300, 560);
  g.bezierCurveTo(150, 520, 110, 360, 160, 300);
  g.bezierCurveTo(210, 250, 390, 250, 440, 300);
  g.bezierCurveTo(490, 360, 450, 520, 300, 560);
  g.closePath();
  const tg = g.createLinearGradient(0, 260, 0, 560);
  tg.addColorStop(0, "#5ff0a8");
  tg.addColorStop(1, "#1e8f62");
  fillInk(g, tg, 7);
  // crossed arms
  g.beginPath();
  g.ellipse(300, 410, 150, 42, -0.08, 0, 7);
  fillInk(g, "#3fcf8a", 6);
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.arc(300 + sd * 120, 410, 22, 0, 7);
    fillInk(g, "#e8c25a", 5); // gold bracers
  }
  // head
  g.beginPath();
  g.ellipse(300, 205, 70, 80, 0, 0, 7);
  fillInk(g, "#4fe39a", 7);
  // topknot + ear points
  g.beginPath();
  g.moveTo(285, 130);
  g.quadraticCurveTo(300, 60 + Math.sin(t * 3) * 8, 315, 130);
  fillInk(g, "#2a6b4d", 5);
  // eyes flare when speaking
  const flare = 0.7 + talk * 1.4;
  for (const dx of [-26, 26]) glowDot(g, 300 + dx, 195, 8 * flare, "rgba(255,255,200,0.95)");
  // mouth
  g.fillStyle = "#0f3a28";
  g.beginPath();
  g.ellipse(300, 245 + talk * 4, 22, 3 + talk * 14, 0, 0, 7);
  g.fill();
  g.restore();
}

/** a captive girl: kneeling in iron chains (mode "chained") or standing free with broken cuffs (mode "free") */
export function drawCaptive(p: Pen, f: number, seed: number, mode = "chained") {
  const g = p.g;
  const t = f / 30 + seed * 2.3;
  const free = mode === "free";
  const H = free ? 760 : 520;
  const top = 975 - H;
  const sway = Math.sin(t * 1.3) * (free ? 5 : 3);
  const dress = ["#6b4a7a", "#3f6d8a", "#8a4a4a", "#5a6b3f"][seed % 4];
  g.save();
  // dress
  g.beginPath();
  g.moveTo(300 - (free ? 120 : 170), 975);
  g.bezierCurveTo(300 - 120, 975 - H * 0.45, 300 - 70 + sway, top + 170, 300 - 55 + sway, top + 150);
  g.lineTo(300 + 60 + sway, top + 150);
  g.bezierCurveTo(300 + 75 + sway, top + 170, 300 + 125, 975 - H * 0.45, 300 + (free ? 125 : 175), 975);
  g.closePath();
  fillInk(g, dress, 7);
  // head + hair
  const hx = 300 + sway;
  const hy = top + 85 + (free ? 0 : 20);
  g.beginPath();
  g.ellipse(hx, hy + 10, 70, 82, 0, 0, 7);
  fillInk(g, "#2a1d1a", 6);
  g.beginPath();
  g.ellipse(hx, hy, 52, 62, 0, 0, 7);
  fillInk(g, "#d9b08e", 6);
  g.fillStyle = INK;
  for (const dx of [-18, 18]) {
    g.beginPath();
    g.ellipse(hx + dx, hy - 2, 6, free ? 8 : 3, 0, 0, 7);
    g.fill();
  }
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.beginPath();
  g.arc(hx, hy + 30, 12, free ? 0.2 : Math.PI + 0.3, free ? Math.PI - 0.2 : Math.PI * 2 - 0.3);
  g.stroke();
  // arms + iron cuffs and chain
  const wy = free ? top + 330 : top + 300;
  for (const sd of [-1, 1]) {
    const wx = 300 + sd * (free ? 120 : 40) + sway;
    g.beginPath();
    g.moveTo(300 + sd * 50 + sway, top + 190);
    g.quadraticCurveTo(300 + sd * 90, top + 260, wx, wy);
    g.lineWidth = 34;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.stroke();
    g.lineWidth = 22;
    g.strokeStyle = "#d9b08e";
    g.stroke();
    g.beginPath();
    g.ellipse(wx, wy, 22, 16, 0, 0, 7);
    fillInk(g, "#55565e", 5);
  }
  if (!free) {
    g.strokeStyle = "#6c6e78";
    g.lineWidth = 8;
    for (let k = 0; k < 7; k++) {
      g.beginPath();
      g.ellipse(300 + sway + (k - 3) * 22, wy + 40 + Math.abs(k - 3) * 30, 12, 8, k % 2 ? 0 : 1.2, 0, 7);
      g.stroke();
    }
  }
  g.restore();
}
