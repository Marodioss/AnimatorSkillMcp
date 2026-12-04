// 10-second proof clip for the v2 jointed rig: windup -> release -> cloak swirl -> power stance -> summon.
// Shows fluid pose blending, follow-through, smears, a moving parallax camera, spell FX and big captions.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Pen } from "../../templates/bridge/toon";
import { drawRigActor, hexA, rigHandPos, RigActor, EASE } from "./rig";

export const RIG_TEST_FRAMES = 300;
const W = 1080;
const H = 1920;
const GROUND_Y = 1330; // screen y of the ground line at zoom 1
const CH = 1.22; // character scale (design units -> px)
const EMERALD = "#2fc973";

const ZAYNA: RigActor = {
  id: "zayna",
  facing: 1,
  seed: 3,
  keys: [
    { f: 0, pose: "rest", face: "focus" },
    { f: 34, pose: { fSh: 4, fEl: 30, turn: 0.7, head: 4 }, face: "focus" },
    { f: 72, pose: "spell_windup", face: "fierce", ease: "out" },
    { f: 84, pose: { px: -32, py: 34, spine: -17, glow: 0.85 }, face: "fierce" },
    { f: 91, pose: "spell_release", face: "shout", ease: "snap" },
    { f: 118, pose: { px: 30, spine: 13, chest: 8, fSh: 88, glow: 0.55 }, face: "fierce", ease: "back" },
    { f: 150, pose: "cloak_swirl_turn", face: "resolve", ease: "anticip" },
    { f: 188, pose: "power_stance", face: "smirk", ease: "back" },
    { f: 228, pose: { py: 14, head: -2 }, face: "smirk" },
    { f: 258, pose: "arms_wide_summon", face: "mystic", ease: "anticip" },
    { f: 300, pose: { spine: -8, chest: -10, head: -12, fSh: 138, bSh: 138 }, face: "ominous" },
  ],
};

// ---------------------------------------------------------------- camera
interface Cam { x: number; y: number; zoom: number; rot: number }
const CAM_KEYS: Array<[number, Cam]> = [
  [0, { x: 10, y: -330, zoom: 1.55, rot: 0.0 }],
  [40, { x: 0, y: -360, zoom: 1.7, rot: -0.01 }],
  [84, { x: -70, y: -330, zoom: 1.86, rot: -0.03 }],
  [94, { x: 60, y: -240, zoom: 1.32, rot: 0.02 }],
  [150, { x: 30, y: -250, zoom: 1.38, rot: 0.012 }],
  [205, { x: 0, y: -90, zoom: 1.0, rot: 0.0 }],
  [300, { x: 0, y: -150, zoom: 1.12, rot: -0.006 }],
];

function camAt(f: number): Cam {
  let i = 0;
  while (i < CAM_KEYS.length - 1 && CAM_KEYS[i + 1][0] <= f) i++;
  const [fa, a] = CAM_KEYS[i];
  const [fb, b] = CAM_KEYS[Math.min(i + 1, CAM_KEYS.length - 1)];
  const t = fb === fa ? 0 : EASE.inout(Math.min(1, Math.max(0, (f - fa) / (fb - fa))));
  const L = (u: number, v: number) => u + (v - u) * t;
  const c = { x: L(a.x, b.x), y: L(a.y, b.y), zoom: L(a.zoom, b.zoom), rot: L(a.rot, b.rot) };
  // impact shake
  const sf = f - 91;
  if (sf >= 0 && sf < 26) {
    const k = Math.exp(-sf * 0.16);
    c.x += Math.sin(sf * 2.7) * 26 * k;
    c.y += Math.cos(sf * 3.3) * 18 * k;
    c.rot += Math.sin(sf * 2.1) * 0.02 * k;
  }
  return c;
}

/** apply camera for a parallax layer of depth k (0 = sky, 1 = character plane, >1 = foreground) */
function withLayer(g: CanvasRenderingContext2D, cam: Cam, k: number, fn: () => void) {
  g.save();
  g.translate(W / 2, GROUND_Y);
  g.rotate(cam.rot * Math.min(1, k));
  const z = 1 + (cam.zoom - 1) * k;
  g.scale(z, z);
  g.translate(-cam.x * k, -cam.y * k * 0.85 + (k - 1) * 0); // parallax
  fn();
  g.restore();
}

const rnd = (n: number) => {
  const x = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- environment
function drawSky(g: CanvasRenderingContext2D, f: number, flash: number) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#090a1f");
  gr.addColorStop(0.45, "#16224a");
  gr.addColorStop(0.75, "#1d4a5e");
  gr.addColorStop(1, "#0e1f2c");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // aurora ribbons
  for (let r = 0; r < 3; r++) {
    g.save();
    g.globalCompositeOperation = "lighter";
    g.beginPath();
    for (let x = -50; x <= W + 50; x += 30) {
      const y = 380 + r * 90 + Math.sin(x * 0.006 + f * 0.02 + r) * 70 + Math.sin(x * 0.013 - f * 0.015) * 30;
      if (x === -50) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.lineWidth = 70 - r * 18;
    g.strokeStyle = hexA(r === 1 ? "#58e0ff" : EMERALD, 0.1 + 0.05 * Math.sin(f * 0.05 + r) + flash * 0.25);
    g.stroke();
    g.restore();
  }
  // stars
  for (let i = 0; i < 120; i++) {
    const x = rnd(i) * W;
    const y = rnd(i + 500) * H * 0.55;
    const tw = 0.5 + 0.5 * Math.sin(f * 0.1 + i * 1.7);
    g.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw * rnd(i + 9)})`;
    g.fillRect(x, y, 2.2, 2.2);
  }
  // moon
  const mg = g.createRadialGradient(820, 300, 10, 820, 300, 220);
  mg.addColorStop(0, "rgba(230,250,255,0.95)");
  mg.addColorStop(0.32, "rgba(200,235,255,0.55)");
  mg.addColorStop(1, "rgba(120,180,255,0)");
  g.fillStyle = mg;
  g.beginPath();
  g.arc(820, 300, 220, 0, Math.PI * 2);
  g.fill();
}

function mountains(g: CanvasRenderingContext2D, seed: number, baseY: number, height: number, col: string, snow: string, span = 2600) {
  const pts: Array<[number, number]> = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const x = -span / 2 + (i / n) * span;
    const y = baseY - height * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + seed))) * (i % 2 ? 0.55 : 1);
    pts.push([x, y]);
  }
  g.beginPath();
  g.moveTo(-span / 2, baseY + 2000);
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.lineTo(span / 2, baseY + 2000);
  g.closePath();
  g.fillStyle = col;
  g.fill();
  // snow caps
  g.fillStyle = snow;
  pts.forEach(([x, y], i) => {
    if (i % 2) return;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 70, y + 90);
    g.lineTo(x - 25, y + 70);
    g.lineTo(x, y + 100);
    g.lineTo(x + 30, y + 72);
    g.lineTo(x + 72, y + 92);
    g.closePath();
    g.fill();
  });
}

function drawRuins(g: CanvasRenderingContext2D) {
  const pillar = (x: number, h: number, broken: number) => {
    g.fillStyle = "#2a3550";
    g.fillRect(x - 46, -h, 92, h);
    g.fillStyle = "#3a4a6c";
    g.fillRect(x - 46, -h, 26, h);
    g.fillStyle = "#1a2236";
    g.fillRect(x - 60, -24, 120, 24);
    g.beginPath();
    g.moveTo(x - 46, -h);
    g.lineTo(x - 10, -h - broken);
    g.lineTo(x + 18, -h - broken * 0.4);
    g.lineTo(x + 46, -h - broken * 0.8);
    g.lineTo(x + 46, -h);
    g.closePath();
    g.fillStyle = "#2a3550";
    g.fill();
    g.fillStyle = "rgba(235,245,255,0.85)";
    g.fillRect(x - 46, -h - 6, 92, 10);
  };
  pillar(-560, 760, 70);
  pillar(600, 560, 110);
  pillar(-980, 980, 40);
}

function drawGround(g: CanvasRenderingContext2D) {
  const gr = g.createLinearGradient(0, -30, 0, 700);
  gr.addColorStop(0, "#c9dcf0");
  gr.addColorStop(0.12, "#8ea9cc");
  gr.addColorStop(1, "#2a3b5c");
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-2200, 40);
  g.quadraticCurveTo(0, -40, 2200, 40);
  g.lineTo(2200, 1600);
  g.lineTo(-2200, 1600);
  g.closePath();
  g.fill();
  // rune circle etched in the snow
  g.strokeStyle = "rgba(47,201,115,0.22)";
  g.lineWidth = 6;
  g.beginPath();
  g.ellipse(0, 10, 420, 70, 0, 0, Math.PI * 2);
  g.stroke();
}

function drawSnow(g: CanvasRenderingContext2D, f: number, n: number, depthSize: number, alpha: number, wind: number) {
  for (let i = 0; i < n; i++) {
    const sp = 1.2 + rnd(i) * 2.2;
    const x = ((rnd(i + 77) * 2600 + f * wind * sp + Math.sin(f * 0.03 + i) * 30) % 2600) - 1300;
    const y = ((rnd(i + 33) * 2600 + f * sp * 3) % 2600) - 2000;
    const r = depthSize * (0.6 + rnd(i + 5));
    g.fillStyle = `rgba(240,248,255,${alpha * (0.5 + 0.5 * rnd(i + 2))})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
}

// ---------------------------------------------------------------- FX
function drawBeam(g: CanvasRenderingContext2D, hand: [number, number], f: number) {
  const sf = f - 90;
  if (sf < 0 || sf > 30) return;
  const life = sf < 4 ? sf / 4 : Math.max(0, 1 - (sf - 4) / 26);
  const len = 2400 * Math.min(1, sf / 5);
  g.save();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 4; i++) {
    const w = (150 - i * 34) * life;
    const gr = g.createLinearGradient(hand[0], 0, hand[0] + len, 0);
    gr.addColorStop(0, hexA(i === 3 ? "#ffffff" : EMERALD, 0.9 * life));
    gr.addColorStop(1, hexA(EMERALD, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(hand[0], hand[1] - w * 0.15);
    g.lineTo(hand[0] + len, hand[1] - w / 2 + Math.sin(f + i) * 10);
    g.lineTo(hand[0] + len, hand[1] + w / 2);
    g.lineTo(hand[0], hand[1] + w * 0.15);
    g.closePath();
    g.fill();
  }
  // shockwave rings at the hand
  for (let r = 0; r < 3; r++) {
    const rr = (sf - r * 3) * 26;
    if (rr <= 0) continue;
    g.strokeStyle = hexA(r === 0 ? "#ffffff" : EMERALD, Math.max(0, 0.7 - rr / 700));
    g.lineWidth = 14 - r * 3;
    g.beginPath();
    g.ellipse(hand[0], hand[1], rr * 0.55, rr, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // sparks
  for (let i = 0; i < 26; i++) {
    const a = rnd(i) * Math.PI * 2;
    const d = sf * (14 + rnd(i + 3) * 30);
    g.fillStyle = hexA(i % 3 ? EMERALD : "#ffffff", Math.max(0, 1 - sf / 24));
    g.beginPath();
    g.arc(hand[0] + Math.cos(a) * d, hand[1] + Math.sin(a) * d * 0.7, 5, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function drawMandala(g: CanvasRenderingContext2D, f: number) {
  const sf = f - 240;
  if (sf < 0) return;
  const a = Math.min(1, sf / 20);
  const R = 360 * EASE.back(Math.min(1, sf / 22));
  g.save();
  g.translate(0, -620);
  g.globalCompositeOperation = "lighter";
  g.rotate(f * 0.012);
  for (let ring = 0; ring < 3; ring++) {
    const r = R * (1 - ring * 0.24);
    g.strokeStyle = hexA(ring === 1 ? "#f5d47a" : EMERALD, 0.7 * a);
    g.lineWidth = 8 - ring * 2;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
    const n = 12 - ring * 3;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 * (ring % 2 ? -1 : 1) + f * 0.01 * ring;
      g.fillStyle = hexA("#ffffff", 0.8 * a);
      g.fillRect(Math.cos(t) * r - 6, Math.sin(t) * r - 6, 12, 12);
    }
  }
  g.beginPath();
  for (let i = 0; i <= 6; i++) {
    const t = (i / 6) * Math.PI * 2;
    g.lineTo(Math.cos(t) * R * 0.76, Math.sin(t) * R * 0.76);
  }
  g.strokeStyle = hexA(EMERALD, 0.6 * a);
  g.lineWidth = 5;
  g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- captions
const CAPTIONS: Array<{ a: number; b: number; words: string[] }> = [
  { a: 4, b: 40, words: ["ONE", "SPELL", "LEFT."] },
  { a: 46, b: 88, words: ["SHE", "MADE", "IT", "COUNT."] },
  { a: 152, b: 200, words: ["THE", "MOUNTAIN", "BOWED."] },
  { a: 238, b: 296, words: ["AND", "MALIK", "IS", "NEXT."] },
];

function drawCaptions(g: CanvasRenderingContext2D, f: number) {
  const c = CAPTIONS.find((x) => f >= x.a && f < x.b);
  if (!c) return;
  const per = (c.b - c.a - 6) / c.words.length;
  const shown = Math.min(c.words.length, Math.floor((f - c.a) / per) + 1);
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 104px 'Arial Black', Impact, sans-serif";
  g.lineJoin = "round";
  // two lines max
  const lines: string[][] = c.words.length > 2 ? [c.words.slice(0, 2), c.words.slice(2)] : [c.words];
  let idx = 0;
  lines.forEach((ln, li) => {
    const y = 1440 + li * 122;
    const full = ln.join(" ");
    const totalW = g.measureText(full).width;
    let x = W / 2 - totalW / 2;
    ln.forEach((w) => {
      const ww = g.measureText(w).width;
      const sp = g.measureText(" ").width;
      if (idx < shown) {
        const age = f - (c.a + idx * per);
        const pop = EASE.back(Math.min(1, age / 6));
        const active = idx === shown - 1;
        g.save();
        g.translate(x + ww / 2, y);
        g.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
        g.lineWidth = 22;
        g.strokeStyle = "#120d1a";
        g.strokeText(w, 0, 0);
        g.fillStyle = active ? "#7dffb3" : "#ffffff";
        g.fillText(w, 0, 0);
        g.restore();
      }
      x += ww + sp;
      idx++;
    });
  });
  g.restore();
}

// ---------------------------------------------------------------- composition
export const RigTestShort: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const cam = camAt(f);
    const flash = f >= 90 && f < 100 ? 1 - (f - 90) / 10 : 0;

    drawSky(g, f, flash);
    withLayer(g, cam, 0.12, () => mountains(g, 1, -420, 520, "#1b2b4d", "rgba(220,235,255,0.75)"));
    withLayer(g, cam, 0.3, () => mountains(g, 4, -170, 420, "#23365c", "rgba(235,245,255,0.9)", 3200));
    withLayer(g, cam, 0.55, () => drawRuins(g));
    withLayer(g, cam, 0.7, () => drawSnow(g, f, 50, 3, 0.5, 0.6));
    withLayer(g, cam, 1, () => {
      drawGround(g);
      drawMandala(g, f);
      g.save();
      g.translate(-300 * CH, -975 * CH);
      g.scale(CH, CH);
      drawRigActor(new Pen(g), ZAYNA, f, { light: -1 });
      g.restore();
      const hp = rigHandPos(ZAYNA, f, "near");
      drawBeam(g, [(hp[0] - 300) * CH, (hp[1] - 975) * CH], f);
    });
    withLayer(g, cam, 1.6, () => drawSnow(g, f, 26, 9, 0.75, 1.4));

    // screen flash + vignette
    if (flash > 0) {
      g.fillStyle = `rgba(200,255,225,${0.55 * flash})`;
      g.fillRect(0, 0, W, H);
    }
    const vg = g.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(5,3,12,0.62)");
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);

    drawCaptions(g, f);

    // series badge (context opener style)
    if (f < 70) {
      const a = Math.min(1, f / 8) * Math.min(1, (70 - f) / 10);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = "rgba(10,8,20,0.6)";
      g.fillRect(60, 150, 520, 92);
      g.fillStyle = EMERALD;
      g.fillRect(60, 150, 10, 92);
      g.font = "800 40px 'Arial Black', Impact, sans-serif";
      g.fillStyle = "#ffffff";
      g.textBaseline = "middle";
      g.fillText("TALES OF THE NINE RINGS", 90, 182);
      g.font = "700 30px Arial, sans-serif";
      g.fillStyle = "#cfe9dc";
      g.fillText("RIG TEST · v2 CHARACTER", 90, 222);
      g.restore();
    }
  }, [f]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090a1f" }}>
      <canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} />
    </AbsoluteFill>
  );
};
