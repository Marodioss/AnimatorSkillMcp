// Story locations for "Tales of the Nine Rings": every place the narration names gets its own readable set
// (sky + two parallax mountain layers + floor + props + particles + its own light), so a viewer always knows
// WHERE the scene is: summit stone circle, cliff edge, snowy valley, shepherd's hut, highland pasture,
// the night path to the summit, and the fall down the cliff face.
import * as THREE from "three";
import { NOINK } from "../../templates/bridge/ink";
import { twoTone } from "../../templates/bridge/shade";
import { ctex } from "../../templates/bridge/paint";
import { InstancedBatch } from "../../templates/engine/instancing";
import { hearthGlowTex, obsidianRuinsTex } from "./paint";
import type { ShotDef } from "./story";

export type LocationId =
  | "summit_circle"
  | "cliff_edge"
  | "valley_snow"
  | "shepherd_hut"
  | "pasture"
  | "mountain_path"
  | "fall_abyss"
  | "stone_hut"
  | "ice_needle"
  | "aryan_sanctum"
  | "mountain_village";

// ------------------------------------------------------------------ painted textures
type Sky = { top: string; mid: string; low: string; moon?: [number, number]; sun?: [number, number]; stars: number; aurora?: string };

const skyTex = (key: string, o: Sky) =>
  ctex(key, 1024, 1536, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 1536);
    gr.addColorStop(0, o.top);
    gr.addColorStop(0.55, o.mid);
    gr.addColorStop(1, o.low);
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 1536);
    if (o.aurora) {
      for (let i = 0; i < 3; i++) {
        const y = 260 + i * 90;
        const a = g.createLinearGradient(0, y - 80, 0, y + 80);
        a.addColorStop(0, "rgba(0,0,0,0)");
        a.addColorStop(0.5, o.aurora);
        a.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = a;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(300, y - 120 + i * 40, 700, y + 110, 1024, y - 40);
        g.lineTo(1024, y + 70);
        g.bezierCurveTo(700, y + 180, 300, y - 40, 0, y + 80);
        g.fill();
      }
    }
    for (let i = 0; i < o.stars; i++) {
      const x = r() * 1024;
      const y = r() * 1000;
      const s = r() < 0.08 ? 2.6 : 0.8 + r() * 1.2;
      g.fillStyle = `rgba(255,250,235,${0.35 + r() * 0.6})`;
      g.beginPath();
      g.arc(x, y, s, 0, 7);
      g.fill();
    }
    const disc = (cx: number, cy: number, rad: number, core: string, halo: string) => {
      const h = g.createRadialGradient(cx, cy, rad * 0.6, cx, cy, rad * 4.2);
      h.addColorStop(0, halo);
      h.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = h;
      g.fillRect(0, 0, 1024, 1536);
      g.fillStyle = core;
      g.beginPath();
      g.arc(cx, cy, rad, 0, 7);
      g.fill();
    };
    if (o.moon) {
      disc(o.moon[0], o.moon[1], 70, "#fff6df", "rgba(200,220,255,0.38)");
      g.fillStyle = "rgba(170,175,200,0.35)";
      for (const [dx, dy, rr] of [[-20, -14, 14], [18, 12, 10], [4, 30, 7], [-28, 24, 6]]) {
        g.beginPath();
        g.arc(o.moon[0] + dx, o.moon[1] + dy, rr, 0, 7);
        g.fill();
      }
    }
    if (o.sun) disc(o.sun[0], o.sun[1], 62, "#fff0c2", "rgba(255,170,90,0.55)");
  });

/** cut-out mountain range (transparent above the ridge) with snow caps; `peak` = Mount Sulaym's tall spire */
const ridgeTex = (key: string, body: string, snow: string, seed: number, peak: boolean, glow?: string) =>
  ctex(key, 2048, 1024, (g, r) => {
    const pts: [number, number][] = [];
    let y = 640;
    for (let x = 0; x <= 2048; x += 32) {
      y += (r() - 0.5) * 90 + Math.sin(x * 0.004 + seed) * 18;
      y = Math.max(380, Math.min(820, y));
      let yy = y;
      if (peak) {
        const d = Math.abs(x - 1024) / 1024;
        yy = Math.min(yy, 90 + d * 1500);
      }
      pts.push([x, yy]);
    }
    g.beginPath();
    g.moveTo(0, 1024);
    for (const [x, yy] of pts) g.lineTo(x, yy);
    g.lineTo(2048, 1024);
    g.closePath();
    const bg = g.createLinearGradient(0, 100, 0, 1024);
    bg.addColorStop(0, body);
    bg.addColorStop(1, "#05060c");
    g.fillStyle = bg;
    g.fill();
    // snow caps: offset copy of the ridge clipped near the top
    g.save();
    g.clip();
    g.fillStyle = snow;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.lineTo(x1, y1 + 40 + r() * 50);
      g.lineTo(x0, y0 + 60 + r() * 70);
      g.closePath();
      g.fill();
    }
    // rock striations
    g.strokeStyle = "rgba(0,0,0,0.25)";
    g.lineWidth = 6;
    for (let i = 0; i < 40; i++) {
      const x = r() * 2048;
      g.beginPath();
      g.moveTo(x, 300 + r() * 400);
      g.lineTo(x + (r() - 0.5) * 160, 1024);
      g.stroke();
    }
    g.restore();
    if (peak && glow) {
      const h = g.createRadialGradient(1024, 110, 4, 1024, 110, 150);
      h.addColorStop(0, glow);
      h.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = h;
      g.fillRect(800, 0, 448, 320);
    }
  });

const cloudsTex = () =>
  ctex("locCloudSea", 2048, 512, (g, r) => {
    for (let i = 0; i < 90; i++) {
      const x = r() * 2048;
      const y = 180 + r() * 260;
      const rad = 60 + r() * 140;
      const c = g.createRadialGradient(x, y, 4, x, y, rad);
      c.addColorStop(0, "rgba(205,215,240,0.55)");
      c.addColorStop(1, "rgba(205,215,240,0)");
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
    }
  });

const snowTex = () =>
  ctex("locSnowFloor", 1024, 1024, (g, r) => {
    g.fillStyle = "#d7e2f2";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 60; i++) {
      const x = r() * 1024;
      const y = r() * 1024;
      const rx = 60 + r() * 160;
      const c = g.createRadialGradient(x, y, 4, x, y, rx);
      c.addColorStop(0, r() < 0.5 ? "rgba(150,170,205,0.35)" : "rgba(255,255,255,0.55)");
      c.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, rx, rx * 0.35, 0, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`;
      g.fillRect(r() * 1024, r() * 1024, 2, 2);
    }
  });

const heatherTex = () =>
  ctex("locHeather", 1024, 1024, (g, r) => {
    g.fillStyle = "#6f7a3c";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = ["rgba(120,135,60,.45)", "rgba(80,90,40,.4)", "rgba(150,120,70,.35)"][i % 3];
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 40 + r() * 90, 20 + r() * 40, r() * 3, 0, 7);
      g.fill();
    }
    g.lineCap = "round";
    for (let i = 0; i < 3500; i++) {
      const x = r() * 1024;
      const y = r() * 1024;
      g.strokeStyle = ["#5d6a2e", "#8f9a4c", "#a5a255", "#4f5a28"][i % 4];
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 5, y - 6 - r() * 8);
      g.stroke();
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.6 ? "#9a5a9e" : "#c98bc4";
      g.beginPath();
      g.arc(r() * 1024, r() * 1024, 3 + r() * 3, 0, 7);
      g.fill();
    }
  });

const planksTex = (key: string, base: string, w: number) =>
  ctex(key, 1024, 1024, (g, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);
    const n = Math.round(1024 / w);
    for (let i = 0; i < n; i++) {
      const x = i * w;
      const k = 0.82 + r() * 0.3;
      const c = new THREE.Color(base).multiplyScalar(k);
      g.fillStyle = "#" + c.getHexString();
      g.fillRect(x + 3, 0, w - 6, 1024);
      g.strokeStyle = "rgba(30,15,8,0.35)";
      g.lineWidth = 2;
      for (let j = 0; j < 6; j++) {
        const gx = x + 8 + r() * (w - 16);
        g.beginPath();
        g.moveTo(gx, 0);
        g.bezierCurveTo(gx + 6, 300, gx - 6, 700, gx + 3, 1024);
        g.stroke();
      }
      g.fillStyle = "rgba(25,12,6,0.6)";
      g.fillRect(x, 0, 4, 1024);
      for (let j = 0; j < 2; j++) {
        g.beginPath();
        g.arc(x + w / 2, 120 + r() * 800, 5, 0, 7);
        g.fill();
      }
    }
  });

const windowTex = () =>
  ctex("locHutWindow", 512, 512, (g, r) => {
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#0c1430");
    sky.addColorStop(1, "#34406e");
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#fff4d8";
    g.beginPath();
    g.arc(360, 120, 34, 0, 7);
    g.fill();
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(255,255,255,0.8)";
      g.fillRect(r() * 512, r() * 300, 2, 2);
    }
    // the peak of Mount Sulaym outside, with its far red glow
    g.fillStyle = "#1a2142";
    g.beginPath();
    g.moveTo(0, 512);
    g.lineTo(120, 330);
    g.lineTo(200, 380);
    g.lineTo(300, 170);
    g.lineTo(400, 360);
    g.lineTo(512, 300);
    g.lineTo(512, 512);
    g.fill();
    g.fillStyle = "#dfe8fa";
    g.beginPath();
    g.moveTo(300, 170);
    g.lineTo(268, 236);
    g.lineTo(300, 222);
    g.lineTo(330, 240);
    g.fill();
    const h = g.createRadialGradient(300, 168, 2, 300, 168, 40);
    h.addColorStop(0, "rgba(255,70,110,0.9)");
    h.addColorStop(1, "rgba(255,70,110,0)");
    g.fillStyle = h;
    g.fillRect(250, 120, 100, 100);
    g.fillStyle = "#eef3ff";
    g.fillRect(0, 470, 512, 42);
    // frame + cross bars
    g.strokeStyle = "#3a2414";
    g.lineWidth = 46;
    g.strokeRect(0, 0, 512, 512);
    g.lineWidth = 22;
    g.beginPath();
    g.moveTo(256, 0);
    g.lineTo(256, 512);
    g.moveTo(0, 256);
    g.lineTo(512, 256);
    g.stroke();
  });

const flameTex = () =>
  ctex("locFlame", 256, 512, (g) => {
    const layer = (w: number, h: number, c0: string, c1: string) => {
      const gr = g.createRadialGradient(128, 420, 10, 128, 330, h);
      gr.addColorStop(0, c0);
      gr.addColorStop(1, c1);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(128, 470);
      g.bezierCurveTo(128 - w, 440, 128 - w * 0.7, 250, 128, 470 - h);
      g.bezierCurveTo(128 + w * 0.7, 250, 128 + w, 440, 128, 470);
      g.fill();
    };
    layer(110, 420, "rgba(255,120,40,0.95)", "rgba(200,40,20,0.0)");
    layer(70, 300, "rgba(255,200,80,1)", "rgba(255,120,40,0.2)");
    layer(36, 170, "rgba(255,250,210,1)", "rgba(255,210,120,0.4)");
  });

const footprintsTex = () =>
  ctex("locFootprints", 256, 1024, (g, r) => {
    g.clearRect(0, 0, 256, 1024);
    for (let i = 0; i < 18; i++) {
      const y = 1000 - i * 56;
      const x = 128 + Math.sin(i * 0.55) * 46 + (i % 2 ? 22 : -22);
      g.fillStyle = "rgba(70,90,140,0.75)";
      g.beginPath();
      g.ellipse(x, y, 13, 24, (i % 2 ? 0.15 : -0.15) + (r() - 0.5) * 0.1, 0, 7);
      g.fill();
      g.fillStyle = "rgba(40,55,95,0.55)";
      g.beginPath();
      g.ellipse(x, y - 4, 8, 15, 0, 0, 7);
      g.fill();
    }
  });

const runeRingTex = () =>
  ctex("locRuneRing", 1024, 1024, (g) => {
    g.translate(512, 512);
    g.strokeStyle = "rgba(255,80,120,0.95)";
    g.lineWidth = 10;
    for (const rr of [470, 420, 250]) {
      g.beginPath();
      g.arc(0, 0, rr, 0, 7);
      g.stroke();
    }
    g.lineWidth = 6;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const b = ((i + 3) / 7) * Math.PI * 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * 420, Math.sin(a) * 420);
      g.lineTo(Math.cos(b) * 420, Math.sin(b) * 420);
      g.stroke();
    }
    g.font = "bold 46px serif";
    g.fillStyle = "rgba(255,150,170,0.95)";
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate((i / 24) * Math.PI * 2);
      g.fillText("ᚱᛟᚾᛁᛋᚦ"[i % 6], -14, -432);
      g.restore();
    }
  });

const emeraldRuneTex = () =>
  ctex("locRuneRingEmerald", 1024, 1024, (g) => {
    g.translate(512, 512);
    g.strokeStyle = "rgba(80,255,170,0.95)";
    g.lineWidth = 10;
    for (const rr of [470, 420, 250]) {
      g.beginPath();
      g.arc(0, 0, rr, 0, 7);
      g.stroke();
    }
    g.lineWidth = 6;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const b = ((i + 3) / 7) * Math.PI * 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * 420, Math.sin(a) * 420);
      g.lineTo(Math.cos(b) * 420, Math.sin(b) * 420);
      g.stroke();
    }
    g.font = "bold 46px serif";
    g.fillStyle = "rgba(170,255,210,0.95)";
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate((i / 24) * Math.PI * 2);
      g.fillText("ᚱᛟᚾᛁᛋᚦ"[i % 6], -14, -432);
      g.restore();
    }
  });

const dotTex = () =>
  ctex("locSnowDot", 64, 64, (g) => {
    const c = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    c.addColorStop(0, "rgba(255,255,255,1)");
    c.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, 64, 64);
  });

const mistTex = () =>
  ctex("locMist", 1024, 256, (g, r) => {
    for (let i = 0; i < 40; i++) {
      const x = r() * 1024;
      const y = 80 + r() * 100;
      const rad = 60 + r() * 120;
      const c = g.createRadialGradient(x, y, 4, x, y, rad);
      c.addColorStop(0, "rgba(220,228,250,0.35)");
      c.addColorStop(1, "rgba(220,228,250,0)");
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
    }
  });

const stoneWallTex = () =>
  ctex("locStoneWall", 1024, 512, (g, r) => {
    g.fillStyle = "#3b3a44";
    g.fillRect(0, 0, 1024, 512);
    const cols = ["#5a5866", "#4d4b58", "#666373", "#55525e", "#47454f"];
    for (let row = 0; row < 8; row++) {
      let x = -r() * 60;
      const y = row * 64;
      while (x < 1024) {
        const w = 70 + r() * 90;
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.beginPath();
        g.ellipse(x + w / 2, y + 32, w / 2 - 4, 27 + r() * 3, (r() - 0.5) * 0.1, 0, 7);
        g.fill();
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.beginPath();
        g.ellipse(x + w / 2 - 8, y + 24, w / 4, 8, 0, 0, 7);
        g.fill();
        x += w;
      }
    }
    // frost creeping in at the top
    const fr = g.createLinearGradient(0, 0, 0, 120);
    fr.addColorStop(0, "rgba(210,230,255,0.45)");
    fr.addColorStop(1, "rgba(210,230,255,0)");
    g.fillStyle = fr;
    g.fillRect(0, 0, 1024, 120);
  });

const strawFloorTex = () =>
  ctex("locStrawFloor", 512, 512, (g, r) => {
    g.fillStyle = "#4e4436";
    g.fillRect(0, 0, 512, 512);
    g.lineCap = "round";
    for (let i = 0; i < 1600; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const a = r() * Math.PI;
      const l = 10 + r() * 22;
      g.strokeStyle = ["#8a7448", "#a68c55", "#6e5c3a", "#5e5040"][i % 4];
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  });

const roundWindowTex = () =>
  ctex("locRoundWindow", 512, 512, (g, r) => {
    g.save();
    g.beginPath();
    g.arc(256, 256, 240, 0, 7);
    g.clip();
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#0a1236");
    sky.addColorStop(1, "#3a4a80");
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 50; i++) {
      g.fillStyle = "rgba(255,255,255,0.85)";
      g.fillRect(r() * 512, r() * 512, 2, 2);
    }
    g.fillStyle = "#fff4d8";
    g.beginPath();
    g.arc(320, 190, 48, 0, 7);
    g.fill();
    g.fillStyle = "rgba(220,230,250,0.6)";
    g.fillRect(0, 400, 512, 112);
    g.restore();
    g.strokeStyle = "#2c2622";
    g.lineWidth = 34;
    g.beginPath();
    g.arc(256, 256, 236, 0, 7);
    g.stroke();
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(256, 20);
    g.lineTo(256, 492);
    g.moveTo(20, 256);
    g.lineTo(492, 256);
    g.stroke();
  });

const primerTex = () =>
  ctex("locPrimer", 512, 340, (g, r) => {
    g.fillStyle = "#efe2c0";
    g.fillRect(0, 0, 512, 340);
    g.fillStyle = "#6a4a2a";
    g.fillRect(250, 0, 12, 340);
    g.fillStyle = "#1f6b47";
    g.font = "bold 30px serif";
    const glyphs = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";
    for (let row = 0; row < 7; row++) {
      for (let c = 0; c < 6; c++) {
        g.fillText(glyphs[Math.floor(r() * glyphs.length)], 22 + c * 36 + (c > 5 ? 30 : 0), 46 + row * 42);
        g.fillText(glyphs[Math.floor(r() * glyphs.length)], 285 + c * 36, 46 + row * 42);
      }
    }
  });

// ------------------------------------------------------------------ helpers
const toon = (color: string) => twoTone(new THREE.MeshLambertMaterial({ color }));
const toonMap = (map: THREE.Texture, color = "#ffffff") => twoTone(new THREE.MeshLambertMaterial({ map, color }));
const basic = (map: THREE.Texture, opts: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ map, fog: false, ...opts });

function plane(w: number, h: number, mat: THREE.Material, pos: [number, number, number], rotX = 0, noInk = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos);
  m.rotation.x = rotX;
  if (noInk) m.layers.set(NOINK);
  return m;
}

function box(w: number, h: number, d: number, mat: THREE.Material, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

interface Snow {
  pts: THREE.Points;
  base: Float32Array;
  speed: number;
}

interface LocSet {
  group: THREE.Group;
  bg: THREE.Color;
  fog: [string, number, number];
  accent?: { pos: [number, number, number]; col: number; int: number };
  sunK?: number;
  snow?: Snow;
  fires: THREE.Sprite[];
  tick?: (frame: number, s: ShotDef) => void;
}

// ------------------------------------------------------------------ the sets
export class LocationSets {
  root = new THREE.Group();
  private sets = new Map<string, LocSet>();
  private flame = flameTex();
  private glow = hearthGlowTex();

  constructor() {
    this.sets.set("summit_circle", this.buildSummit());
    this.sets.set("cliff_edge", this.buildCliff());
    this.sets.set("valley_snow", this.buildValley());
    this.sets.set("shepherd_hut", this.buildHut());
    this.sets.set("pasture", this.buildPasture());
    this.sets.set("mountain_path", this.buildPath());
    this.sets.set("fall_abyss", this.buildFall());
    this.sets.set("stone_hut", this.buildStoneHut());
    this.sets.set("ice_needle", this.buildIceNeedle());
    this.sets.set("aryan_sanctum", this.buildSanctum());
    this.sets.set("mountain_village", this.buildVillage());
    for (const st of this.sets.values()) {
      st.group.visible = false;
      this.root.add(st.group);
    }
  }

  has(id?: string) {
    return !!id && this.sets.has(id);
  }

  /** shows the shot's location; returns false when the shot has none (legacy worlds take over) */
  update(
    frame: number,
    s: ShotDef,
    scene: THREE.Scene,
    fog: THREE.Fog,
    accent: THREE.PointLight,
    sun: THREE.DirectionalLight
  ): boolean {
    const id = s.location;
    let active: LocSet | undefined;
    for (const [k, st] of this.sets) {
      const on = k === id;
      st.group.visible = on;
      if (on) active = st;
    }
    if (!active) return false;
    active.tick?.(frame, s);
    scene.background = active.bg;
    fog.color.set(active.fog[0]);
    fog.near = active.fog[1];
    fog.far = active.fog[2];
    if (active.accent) {
      accent.position.set(...active.accent.pos);
      accent.color.setHex(active.accent.col);
      accent.intensity = active.accent.int * (1 + 0.12 * Math.sin(frame * 0.33) + 0.06 * Math.sin(frame * 0.91));
      accent.distance = 9;
    }
    sun.intensity = 2.25 * (active.sunK ?? 1);
    for (let i = 0; i < active.fires.length; i++) {
      const sp = active.fires[i];
      const base = sp.userData.base as [number, number];
      const fl = 1 + 0.12 * Math.sin(frame * 0.7 + i * 1.7) + 0.07 * Math.sin(frame * 1.9 + i);
      sp.scale.set(base[0] * (1 + 0.05 * Math.sin(frame * 1.3 + i)), base[1] * fl, 1);
    }
    if (active.snow) this.tickSnow(active.snow, frame);
    return true;
  }

  // ---------------- shared building blocks
  private backdrop(g: THREE.Group, sky: THREE.Texture, far: THREE.Texture, mid: THREE.Texture | null, horizonY = 0) {
    g.add(plane(30, 26, basic(sky), [0, 7, -13], 0, true));
    g.add(plane(34, 17, basic(far, { transparent: true, alphaTest: 0.02 }), [0, 4.2 + horizonY, -11.5], 0, true));
    if (mid) g.add(plane(26, 13, basic(mid, { transparent: true, alphaTest: 0.02 }), [0, 2.4 + horizonY, -8.6], 0, true));
  }

  private floor(g: THREE.Group, tex: THREE.Texture, rep = 5, size = 20, z = -2) {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(rep, rep);
    const f = plane(size, size, toonMap(t), [0, 0, z], -Math.PI / 2);
    f.receiveShadow = true;
    g.add(f);
  }

  private fire(g: THREE.Group, x: number, y: number, z: number, w: number, h: number, glowK = 1) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.center.set(0.5, 0.08);
    sp.position.set(x, y, z);
    sp.scale.set(w, h, 1);
    sp.userData.base = [w, h];
    sp.layers.set(NOINK);
    g.add(sp);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: "#ffb36b", transparent: true, opacity: 0.55 * glowK, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    gl.position.set(x, y + h * 0.35, z + 0.02);
    gl.scale.set(w * 4.5, w * 4.5, 1);
    gl.layers.set(NOINK);
    g.add(gl);
    return sp;
  }

  private makeSnow(g: THREE.Group, n: number, speed: number, size = 0.045): Snow {
    const base = new Float32Array(n * 3);
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < n; i++) {
      base[i * 3] = (rnd() - 0.5) * 9;
      base[i * 3 + 1] = rnd() * 6;
      base[i * 3 + 2] = -5 + rnd() * 8.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(base), 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ map: dotTex(), size, transparent: true, depthWrite: false, opacity: 0.9, sizeAttenuation: true, fog: false })
    );
    pts.layers.set(NOINK);
    pts.frustumCulled = false;
    g.add(pts);
    return { pts, base, speed };
  }

  private tickSnow(sn: Snow, frame: number) {
    const t = frame / 30;
    const pos = sn.pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const n = arr.length / 3;
    for (let i = 0; i < n; i++) {
      const by = sn.base[i * 3 + 1];
      const y = (((by - t * sn.speed * (0.7 + (i % 5) * 0.12)) % 6) + 6) % 6;
      arr[i * 3] = sn.base[i * 3] + Math.sin(t * 0.8 + i) * 0.18;
      arr[i * 3 + 1] = y - 0.3;
      arr[i * 3 + 2] = sn.base[i * 3 + 2];
    }
    pos.needsUpdate = true;
  }

  private pines(g: THREE.Group, spots: [number, number, number][]) {
    const green = toon("#1f3b34");
    const snowMat = toon("#e6eef9");
    const trunk = toon("#3a2a22");
    const cones = new InstancedBatch(new THREE.ConeGeometry(1, 1, 7), green, spots.length * 3);
    const caps = new InstancedBatch(new THREE.ConeGeometry(1, 1, 7), snowMat, spots.length * 3);
    const trunks = new InstancedBatch(new THREE.CylinderGeometry(0.06, 0.08, 1, 6), trunk, spots.length);
    for (const [x, z, s] of spots) {
      trunks.addInstance({ x, y: 0.25 * s, z, scaleX: s, scaleY: 0.5 * s, scaleZ: s });
      for (let k = 0; k < 3; k++) {
        const r = (0.62 - k * 0.16) * s;
        const h = (0.95 - k * 0.15) * s;
        const y = (0.55 + k * 0.55) * s + h / 2;
        cones.addInstance({ x, y, z, scaleX: r, scaleY: h, scaleZ: r, rotY: k + x });
        caps.addInstance({ x, y: y + h * 0.2, z, scaleX: r * 0.72, scaleY: h * 0.62, scaleZ: r * 0.72, rotY: k + x });
      }
    }
    cones.flush();
    caps.flush();
    trunks.flush();
    g.add(trunks.mesh, cones.mesh, caps.mesh);
  }

  private rocks(g: THREE.Group, color: string, spots: [number, number, number, number][], snowCap = true) {
    const rb = new InstancedBatch(new THREE.DodecahedronGeometry(1, 0), toon(color), spots.length);
    const cap = new InstancedBatch(new THREE.DodecahedronGeometry(1, 0), toon("#e8eef8"), spots.length);
    spots.forEach(([x, z, s, sy], i) => {
      rb.addInstance({ x, y: s * sy * 0.55, z, scaleX: s, scaleY: s * sy, scaleZ: s * 0.9, rotY: i * 1.3 });
      if (snowCap) cap.addInstance({ x, y: s * sy * 0.55 + s * sy * 0.55, z, scaleX: s * 0.8, scaleY: s * sy * 0.32, scaleZ: s * 0.75, rotY: i * 1.3 });
    });
    rb.flush();
    cap.flush();
    g.add(rb.mesh);
    if (snowCap) g.add(cap.mesh);
  }

  private mist(g: THREE.Group, y: number, z: number, w: number, op = 0.8) {
    g.add(plane(w, w / 4, basic(mistTex(), { transparent: true, opacity: op, depthWrite: false }), [0, y, z], 0, true));
  }

  // ---------------- Mount Sulaym summit: stone circle where the mages kneel
  private buildSummit(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkySummit", { top: "#05051a", mid: "#1c1540", low: "#4a2140", moon: [700, 330], stars: 420, aurora: "rgba(140,60,170,0.18)" }),
      ridgeTex("locRidgeSummitFar", "#3a3f6a", "#c9d3ee", 3, false),
      null,
      -2.6
    );
    g.add(plane(34, 8.5, basic(cloudsTex(), { transparent: true, opacity: 0.85, depthWrite: false }), [0, -0.2, -10.5], 0, true));
    this.floor(g, snowTex(), 5, 14, -1);
    // standing stones in a ring behind the stage
    const stoneMat = toon("#4a4f66");
    const runeMat = new THREE.MeshBasicMaterial({ color: "#ff4d7a", fog: false });
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.95 + (i / 8) * 1.1);
      const R = 2.5;
      const x = Math.cos(a) * R * 1.05;
      const z = -0.9 + Math.sin(a) * R * 0.75;
      const h = 1.7 + (i % 3) * 0.45;
      const st = box(0.42, h, 0.3, stoneMat, [x, h / 2, z], [0, -a + Math.PI / 2, (i % 2 ? 1 : -1) * 0.05]);
      g.add(st);
      const rune = plane(0.1, 0.5, runeMat, [x, h * 0.6, z + 0.16], 0, true);
      rune.rotation.y = -a + Math.PI / 2;
      g.add(rune);
      g.add(box(0.46, 0.08, 0.34, toon("#e6edf8"), [x, h + 0.02, z], [0, -a + Math.PI / 2, 0]));
    }
    // dais with a glowing rune ring
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.08, 40), toon("#3b3f55"));
    dais.position.set(0, 0.04, -0.55);
    dais.receiveShadow = true;
    g.add(dais);
    const ring = plane(2.5, 2.5, new THREE.MeshBasicMaterial({ map: runeRingTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), [0, 0.09, -0.55], -Math.PI / 2, true);
    g.add(ring);
    // braziers
    const fires: THREE.Sprite[] = [];
    for (const x of [-1.25, 1.25]) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.18, 12), toon("#2b2530"));
      bowl.position.set(x, 0.86, -1.55);
      const leg = box(0.07, 0.8, 0.07, toon("#2b2530"), [x, 0.4, -1.55]);
      g.add(bowl, leg);
      const f = this.fire(g, x, 0.92, -1.55, 0.34, 0.6, 1.2);
      (f.material as THREE.SpriteMaterial).color.set("#ff7a9a");
      fires.push(f);
    }
    this.rocks(g, "#3d4258", [[-2.6, 0.6, 0.5, 0.9], [2.7, 0.4, 0.55, 1], [-3.2, -2.5, 0.9, 1.2], [3.3, -2.8, 1, 1.1]]);
    const throne = new THREE.Group();
    const tstone = toon("#565b72");
    throne.add(box(0.9, 0.35, 0.6, tstone, [0, 0.25, 0]));
    throne.add(box(0.9, 1.3, 0.16, tstone, [0, 0.95, -0.24]));
    throne.add(box(0.14, 0.5, 0.6, tstone, [-0.4, 0.5, 0]));
    throne.add(box(0.14, 0.5, 0.6, tstone, [0.4, 0.5, 0]));
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: "#b8304f", fog: false }));
    crown.position.set(0, 1.66, -0.15);
    crown.layers.set(NOINK);
    throne.add(crown);
    throne.position.set(0, 0.08, -1.0);
    throne.visible = false;
    g.add(throne);
    const snow = this.makeSnow(g, 420, 0.55);
    return {
      group: g,
      bg: new THREE.Color("#0b0820"),
      fog: ["#1b1430", 7, 24],
      accent: { pos: [0, 1.1, -1.1], col: 0xff4d7a, int: 2.1 },
      sunK: 0.75,
      snow,
      fires,
      tick: (frame, s) => {
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.65 + 0.3 * Math.sin(frame * 0.12);
        ring.rotation.z = frame * 0.004;
        throne.visible = (((s as any).props as string[] | undefined) || []).includes("throne");
      },
    };
  }

  // ---------------- cliff edge on the summit: the drop into the valley
  private buildCliff(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkyCliff", { top: "#060718", mid: "#1d1d45", low: "#5a2a48", moon: [300, 360], stars: 380 }),
      ridgeTex("locRidgeCliffFar", "#363c66", "#c4cfec", 11, false),
      null,
      -3.4
    );
    g.add(plane(34, 8.5, basic(cloudsTex(), { transparent: true, opacity: 0.9, depthWrite: false }), [0, -1.4, -9.5], 0, true));
    // the ledge: snowy rock that ends in a jagged lip behind the actors
    const t = snowTex().clone();
    t.needsUpdate = true;
    t.repeat.set(3, 2);
    const ledge = plane(9, 4.6, toonMap(t), [0, 0, 1.4], -Math.PI / 2);
    ledge.receiveShadow = true;
    g.add(ledge);
    const lip: [number, number, number, number][] = [];
    for (let i = 0; i < 13; i++) lip.push([-3.6 + i * 0.6, -0.95 - (i % 3) * 0.12, 0.32 + (i % 4) * 0.08, 0.5]);
    this.rocks(g, "#2f3550", lip);
    // cliff face falling away under the lip
    const wall = plane(9, 8, toonMap(obsidianRuinsTex(), "#4a5a80"), [0, -4.0, -1.05]);
    g.add(wall);
    // tall crags framing left/right
    this.rocks(g, "#262b42", [[-2.4, -0.4, 0.9, 2.2], [2.5, -0.2, 1.0, 2.6], [-3.4, 1.2, 0.8, 1.4], [3.3, 1.5, 0.7, 1.2]]);
    this.mist(g, -1.0, -2.5, 14, 0.9);
    this.mist(g, -2.4, -4.5, 18, 0.8);
    const snow = this.makeSnow(g, 380, 0.9);
    return { group: g, bg: new THREE.Color("#090a1e"), fog: ["#171a33", 8, 26], accent: { pos: [0.4, 1.4, 0.4], col: 0x8fb8ff, int: 1.1 }, sunK: 0.8, snow, fires: [] };
  }

  // ---------------- the valley below: snow, pines, wolves' hunting ground
  private buildValley(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkyValley", { top: "#050a1c", mid: "#14234a", low: "#3a3f6e", moon: [260, 300], stars: 360 }),
      ridgeTex("locRidgeValleyFar", "#3c4a7a", "#d8e2f6", 5, true, "rgba(255,70,110,0.9)"),
      ridgeTex("locRidgeValleyMid", "#1d2747", "#b9c6e4", 9, false)
    );
    this.floor(g, snowTex(), 6, 22, -3);
    this.pines(g, [
      [-1.9, -1.6, 1.1], [-2.6, -0.6, 1.3], [-3.1, -2.8, 1.6], [-1.3, -3.4, 1.2], [-2.2, -4.6, 1.5],
      [1.9, -1.8, 1.2], [2.7, -0.4, 1.4], [3.2, -3.0, 1.6], [1.2, -3.8, 1.3], [2.4, -5.0, 1.5],
      [0.2, -5.6, 1.4], [-0.7, -6.4, 1.6], [3.8, 1.0, 1.3], [-3.9, 1.3, 1.4],
    ]);
    this.rocks(g, "#33405e", [[-1.25, 0.3, 0.28, 0.8], [1.35, 0.5, 0.32, 0.7], [0.6, -2.4, 0.4, 0.8], [-0.9, -2.0, 0.35, 0.9]]);
    this.mist(g, 0.35, -3.0, 12, 0.7);
    this.mist(g, 0.6, -6.0, 18, 0.6);
    const snow = this.makeSnow(g, 450, 0.6);
    return { group: g, bg: new THREE.Color("#07102a"), fog: ["#172447", 6, 22], accent: { pos: [-1.4, 2.6, 1.2], col: 0x9cc4ff, int: 1.0 }, sunK: 0.85, snow, fires: [] };
  }

  // ---------------- Malik's shepherd hut: hearth, bed, window onto the mountain
  private buildHut(): LocSet {
    const g = new THREE.Group();
    const floorT = planksTex("locHutFloor", "#6b4428", 128).clone();
    floorT.needsUpdate = true;
    floorT.repeat.set(3, 3);
    const fl = plane(7, 6, toonMap(floorT), [0, 0, 0.6], -Math.PI / 2);
    fl.receiveShadow = true;
    g.add(fl);
    const wallT = planksTex("locHutWall", "#5a3a22", 96).clone();
    wallT.needsUpdate = true;
    wallT.repeat.set(2.5, 1.2);
    const wallMat = toonMap(wallT);
    const back = plane(6, 3.6, wallMat, [0, 1.8, -2.25]);
    back.receiveShadow = true;
    g.add(back);
    for (const sx of [-1, 1]) {
      const side = plane(6, 3.6, wallMat, [sx * 2.4, 1.8, 0.5]);
      side.rotation.y = -sx * Math.PI / 2;
      g.add(side);
    }
    // ceiling beams
    const beamMat = toon("#3b2416");
    for (let i = 0; i < 4; i++) g.add(box(5.2, 0.16, 0.18, beamMat, [0, 2.9, -1.9 + i * 1.0]));
    for (const x of [-2.25, 2.25]) g.add(box(0.2, 3.4, 0.2, beamMat, [x, 1.7, -2.15]));
    // window looking out at the mountain
    g.add(plane(1.0, 0.9, basic(windowTex()), [0.55, 1.75, -2.23], 0, true));
    g.add(box(1.15, 0.08, 0.16, beamMat, [0.55, 1.28, -2.18]));
    // stone hearth with fire (left)
    const stone = toon("#5b5552");
    g.add(box(1.2, 1.0, 0.55, stone, [-1.45, 0.5, -1.95]));
    g.add(box(0.7, 2.4, 0.45, stone, [-1.45, 2.0, -2.0]));
    g.add(plane(0.62, 0.48, new THREE.MeshBasicMaterial({ color: "#140805" }), [-1.45, 0.34, -1.66], 0, true));
    const fires = [this.fire(g, -1.45, 0.14, -1.6, 0.36, 0.5, 1.6)];
    g.add(box(1.4, 0.1, 0.65, toon("#4a4240"), [-1.45, 1.03, -1.92]));
    // bed with wool blanket (right)
    const wood = toon("#5c3a20");
    g.add(box(1.3, 0.32, 0.85, wood, [1.35, 0.16, -1.45]));
    g.add(box(0.12, 0.7, 0.9, wood, [1.98, 0.35, -1.45]));
    g.add(box(1.18, 0.12, 0.78, toon("#d9cdb4"), [1.33, 0.38, -1.45]));
    const blanket = box(0.8, 0.08, 0.8, toon("#8c3b2c"), [1.15, 0.47, -1.45]);
    g.add(blanket);
    g.add(box(0.32, 0.12, 0.5, toon("#efe6d2"), [1.78, 0.5, -1.45]));
    // table, candle, shelves, jars, crook, sheepskin
    g.add(box(0.75, 0.06, 0.5, wood, [-1.75, 0.72, -0.55]));
    for (const [dx, dz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) g.add(box(0.06, 0.7, 0.06, wood, [-1.75 + dx, 0.35, -0.55 + dz]));
    fires.push(this.fire(g, -1.62, 0.84, -0.55, 0.06, 0.12, 0.6));
    g.add(box(0.06, 0.12, 0.06, toon("#efe6d2"), [-1.62, 0.78, -0.55]));
    g.add(box(1.1, 0.06, 0.28, wood, [-0.2, 2.1, -2.1]));
    const jar = new THREE.CylinderGeometry(0.07, 0.07, 0.18, 10);
    ["#3f6d5a", "#8a5a2c", "#5b4a7a"].forEach((c, i) => {
      const m = new THREE.Mesh(jar, toon(c));
      m.position.set(-0.55 + i * 0.3, 2.22, -2.08);
      g.add(m);
    });
    const crook = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6), toon("#7a5634"));
    crook.position.set(2.1, 0.9, -0.6);
    crook.rotation.z = 0.12;
    g.add(crook);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12, Math.PI), toon("#7a5634"));
    hook.position.set(2.0, 1.82, -0.6);
    g.add(hook);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), toon("#9a7a4e"));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.012, -0.4);
    rug.receiveShadow = true;
    g.add(rug);
    return {
      group: g,
      bg: new THREE.Color("#1a0f0a"),
      fog: ["#2a1810", 6, 16],
      accent: { pos: [-1.3, 0.8, -1.2], col: 0xff9a4a, int: 2.4 },
      sunK: 0.55,
      fires,
      tick: (_f, s) => {
        // the night his bed is empty: blanket thrown back
        blanket.position.x = s.name.includes("empty") ? 1.6 : 1.15;
        blanket.scale.x = s.name.includes("empty") ? 0.45 : 1;
      },
    };
  }

  // ---------------- highland pasture: the flock, five years of work
  private buildPasture(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkyDusk", { top: "#2b2a5e", mid: "#c0607a", low: "#ffb36b", sun: [300, 1180], stars: 40 }),
      ridgeTex("locRidgeDuskFar", "#6a5a8a", "#f3dfe8", 13, true, "rgba(255,90,120,0.5)"),
      ridgeTex("locRidgeDuskMid", "#46406a", "#e8d2dc", 17, false)
    );
    this.floor(g, heatherTex(), 6, 22, -3);
    // dry-stone walls
    const wall = new InstancedBatch(new THREE.DodecahedronGeometry(1, 0), toon("#8a8478"), 60);
    for (let i = 0; i < 30; i++) {
      wall.addInstance({ x: -4 + i * 0.28, y: 0.14, z: -2.6 + Math.sin(i * 0.35) * 0.3, scaleX: 0.2, scaleY: 0.16, scaleZ: 0.18, rotY: i });
      wall.addInstance({ x: -4 + i * 0.28 + 0.14, y: 0.36, z: -2.6 + Math.sin(i * 0.35) * 0.3, scaleX: 0.18, scaleY: 0.12, scaleZ: 0.16, rotY: i * 2 });
    }
    wall.flush();
    g.add(wall.mesh);
    this.rocks(g, "#7a746a", [[-2.3, 0.2, 0.35, 0.8], [2.4, -0.6, 0.45, 0.9], [-1.0, -4.2, 0.6, 1]], false);
    // lone wind-bent tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.6, 6), toon("#3a2a22"));
    trunk.position.set(-1.9, 0.8, -1.3);
    trunk.rotation.z = 0.25;
    g.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), toon("#4c5a2a"));
    crown.position.set(-2.15, 1.7, -1.3);
    crown.scale.set(1.3, 0.8, 1);
    g.add(crown);
    this.mist(g, 0.4, -6, 18, 0.35);
    return { group: g, bg: new THREE.Color("#3a2a4a"), fog: ["#b86a72", 8, 26], accent: { pos: [-2, 1.2, 1.5], col: 0xffa860, int: 1.4 }, sunK: 1.05, fires: [] };
  }

  // ---------------- night path to the summit: his footprints in the snow
  private buildPath(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkyPath", { top: "#04061a", mid: "#161b42", low: "#3c2a52", moon: [780, 260], stars: 400 }),
      ridgeTex("locRidgePathFar", "#3b4778", "#d5def4", 21, true, "rgba(255,60,100,1)"),
      ridgeTex("locRidgePathMid", "#1b2242", "#b2bfe0", 23, false),
      0.6
    );
    this.floor(g, snowTex(), 6, 22, -3);
    const fp = plane(0.9, 7.5, new THREE.MeshLambertMaterial({ map: footprintsTex(), transparent: true, depthWrite: false }), [0.05, 0.01, -2.2], -Math.PI / 2);
    g.add(fp);
    this.rocks(g, "#2c3552", [
      [-0.9, -0.6, 0.3, 0.9], [0.95, -1.2, 0.34, 0.8], [-1.1, -2.8, 0.45, 1.1], [1.2, -3.6, 0.5, 1.2],
      [-1.6, 0.6, 0.4, 1.0], [1.7, 0.4, 0.42, 1.3], [-2.6, -1.6, 0.7, 1.5], [2.7, -2.2, 0.8, 1.6],
    ]);
    this.pines(g, [[-3.0, -0.4, 1.3], [3.2, -0.9, 1.4], [-2.2, -4.4, 1.4], [2.4, -5.2, 1.5]]);
    // lanterns of the mages far up the slope
    const fires = [this.fire(g, 0.25, 0.9, -6.5, 0.12, 0.22, 2), this.fire(g, -0.35, 1.25, -7.4, 0.1, 0.18, 2)];
    fires.forEach((f) => (f.material as THREE.SpriteMaterial).color.set("#ff6688"));
    this.mist(g, 0.4, -4.5, 14, 0.6);
    const snow = this.makeSnow(g, 450, 0.75);
    return { group: g, bg: new THREE.Color("#060a20"), fog: ["#141a3a", 6, 22], accent: { pos: [1.5, 2.5, 1.0], col: 0x9ab8ff, int: 1.0 }, sunK: 0.8, snow, fires };
  }

  // ---------------- Ep 2: the stone hut on the ice needle (interior). props: food, books:<0..1>, primer, candle
  private buildStoneHut(): LocSet {
    const g = new THREE.Group();
    const stoneT = stoneWallTex().clone();
    stoneT.needsUpdate = true;
    stoneT.repeat.set(4, 1.4);
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 3.2, 40, 1, true),
      twoTone(new THREE.MeshLambertMaterial({ map: stoneT, side: THREE.BackSide }))
    );
    wall.position.set(0, 1.6, -0.5);
    wall.receiveShadow = true;
    g.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.4, 40, 1, true), twoTone(new THREE.MeshLambertMaterial({ color: "#3a3036", side: THREE.BackSide })));
    roof.position.set(0, 3.9, -0.5);
    g.add(roof);
    const flT = strawFloorTex().clone();
    flT.needsUpdate = true;
    flT.repeat.set(3, 3);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(2.35, 40), toonMap(flT));
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(0, 0, -0.5);
    fl.receiveShadow = true;
    g.add(fl);
    // round window with the icy moon, frost on the sill
    g.add(plane(0.7, 0.7, basic(roundWindowTex(), { transparent: true, alphaTest: 0.1 }), [0.6, 2.0, -2.72], 0, true));
    // straw pallet + grey blanket
    g.add(box(1.25, 0.18, 0.75, toon("#a88a4e"), [0.95, 0.09, -1.35]));
    g.add(box(0.9, 0.07, 0.7, toon("#5d6070"), [0.8, 0.21, -1.35]));
    g.add(box(0.3, 0.1, 0.45, toon("#d8d0bf"), [1.42, 0.22, -1.35]));
    // niche shelf + candle
    g.add(box(0.7, 0.08, 0.3, toon("#4a3c34"), [-1.25, 1.25, -1.95], [0, 0.5, 0]));
    const fires = [this.fire(g, -1.2, 1.36, -1.9, 0.07, 0.14, 0.8)];
    g.add(box(0.07, 0.12, 0.07, toon("#efe6d2"), [-1.2, 1.3, -1.9]));
    // the food the unseen hand leaves: bread, a water jug, rolled bandages
    const food = new THREE.Group();
    const bread = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), toon("#c98b45"));
    bread.scale.set(1.4, 0.7, 0.9);
    bread.position.set(0.15, 0.09, -0.75);
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.28, 12), toon("#9a5a3a"));
    jug.position.set(0.42, 0.14, -0.85);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), toon("#f2eee4"));
    band.rotation.z = Math.PI / 2;
    band.position.set(-0.08, 0.06, -0.65);
    const cloth = plane(0.7, 0.45, toon("#7a6a58"), [0.18, 0.012, -0.78], -Math.PI / 2);
    food.add(cloth, bread, jug, band);
    food.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    food.position.x = -0.62; // the unseen hand leaves it by the door, across from the pallet
    g.add(food);
    // the hundred tomes: stacks that grow into walls around her
    const colors = ["#7a2836", "#2b5e49", "#47316e", "#8c5925", "#274d73", "#5a4a2a", "#6b2c55"];
    const N = 180;
    const books = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff" })), N);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    let seed = 3;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    // fill order: first a few books by the pallet, then stacks ringing the room, tallest last
    for (let i = 0; i < N; i++) {
      const stack = i % 18;
      const level = Math.floor(i / 18);
      const a = Math.PI * (0.62 + (stack / 17) * 1.76);
      const R = 1.55 + (stack % 3) * 0.18;
      const x = Math.cos(a) * R;
      const z = -0.5 + Math.sin(a) * R * 0.9;
      const h = 0.09;
      q.setFromEuler(new THREE.Euler(0, a + (rnd() - 0.5) * 0.5, 0));
      m4.compose(new THREE.Vector3(x, h / 2 + level * h * 1.02, z), q, new THREE.Vector3(0.34, h, 0.26));
      books.setMatrixAt(i, m4);
      books.setColorAt(i, col.set(colors[Math.floor(rnd() * colors.length)]));
    }
    // the very first book: alone on the floor in front of her, glowing faintly
    const first = new THREE.Group();
    first.add(box(0.34, 0.09, 0.26, toon("#7a2836"), [0, 0.045, 0]));
    first.add(box(0.3, 0.07, 0.24, toon("#efe2c0"), [0.01, 0.05, 0]));
    const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: "#ffe2a0", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    fglow.position.set(0, 0.12, 0.02);
    fglow.scale.set(0.7, 0.7, 1);
    fglow.layers.set(NOINK);
    first.add(fglow);
    first.position.set(-0.05, 0, -0.45);
    first.rotation.y = 0.4;
    g.add(first);
    books.frustumCulled = false; // count starts at 0: a bounding sphere computed then would cull every book forever
    books.castShadow = true;
    books.receiveShadow = true;
    books.count = 0;
    g.add(books);
    // the primer: open book on a stone lectern, glowing letters
    const primer = new THREE.Group();
    primer.add(box(0.3, 0.75, 0.3, toon("#4d4a52"), [0, 0.375, 0]));
    const pages = plane(0.5, 0.34, new THREE.MeshBasicMaterial({ map: primerTex(), fog: false }), [0, 0.8, 0.02], -1.0, true);
    primer.add(pages);
    const pglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: "#7dffb3", transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    pglow.position.set(0, 0.95, 0.05);
    pglow.scale.set(1.0, 1.0, 1);
    pglow.layers.set(NOINK);
    primer.add(pglow);
    primer.position.set(-0.75, 0, -1.1);
    g.add(primer);
    const flags = (s: ShotDef) => (s as any).props as string[] | undefined;
    return {
      group: g,
      bg: new THREE.Color("#0c0d16"),
      fog: ["#151a2a", 6, 16],
      accent: { pos: [-1.1, 1.4, -1.5], col: 0xffb36b, int: 1.4 },
      sunK: 0.6,
      fires,
      tick: (frame, s) => {
        const p = flags(s) || [];
        food.visible = p.includes("food");
        const bk = p.find((x) => x.startsWith("books:"));
        const lvl = bk ? Math.max(0, Math.min(1, parseFloat(bk.slice(6)))) : 0;
        // books keep arriving during the shot (from the previous level up to this one)
        const grow = p.includes("grow") ? 0.6 + 0.4 * Math.min(1, (frame - s.a) / Math.max(1, s.b - s.a)) : 1;
        books.count = Math.round(N * lvl * grow);
        primer.visible = p.includes("primer");
        first.visible = p.includes("first_book") || lvl > 0;
        fglow.material.opacity = p.includes("first_book") ? 0.55 + 0.25 * Math.sin(frame * 0.18) : 0;
        pglow.material.opacity = 0.6 + 0.3 * Math.sin(frame * 0.2);
      },
    };
  }

  // ---------------- Ep 2: the ice needle (exterior). props: fire
  private buildIceNeedle(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkyNeedle", { top: "#03061a", mid: "#152052", low: "#4a3a6e", moon: [740, 380], stars: 460, aurora: "rgba(60,170,160,0.16)" }),
      ridgeTex("locRidgeNeedleFar", "#2e3866", "#c3cdee", 31, false),
      null,
      -6.5
    );
    // sea of clouds far below, other needles poking through
    g.add(plane(60, 30, basic(cloudsTex(), { transparent: true, opacity: 0.95, depthWrite: false }), [0, -5.5, -14], 0, true));
    const sea = plane(80, 80, new THREE.MeshBasicMaterial({ map: cloudsTex(), transparent: true, opacity: 0.8, depthWrite: false, fog: false }), [0, -7, -10], -Math.PI / 2, true);
    g.add(sea);
    const iceMat = twoTone(new THREE.MeshPhongMaterial({ color: "#9cc8ee", specular: "#ffffff", shininess: 60 }));
    const others = new InstancedBatch(new THREE.ConeGeometry(1, 1, 6), iceMat, 8);
    for (const [x, z, r, h] of [[-7, -12, 1.2, 9], [8, -15, 1.6, 12], [-12, -20, 2, 14], [13, -9, 1, 8], [3, -22, 1.8, 13]]) {
      others.addInstance({ x, y: -7 + h / 2 - 0.5, z, scaleX: r, scaleY: h, scaleZ: r, rotX: Math.PI });
      others.addInstance({ x, y: -7 + h - 0.5 + 0.4, z, scaleX: r, scaleY: 0.8, scaleZ: r });
    }
    others.flush();
    g.add(others.mesh);
    // the needle itself: a narrow inverted spire of ice under a small snowy cap
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.75, 16, 7), iceMat);
    spire.rotation.x = Math.PI;
    spire.position.set(0, -8.05, -0.8);
    g.add(spire);
    const capT = snowTex().clone();
    capT.needsUpdate = true;
    capT.repeat.set(2, 2);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.75, 0.12, 28), toonMap(capT));
    cap.position.set(0, -0.06, -0.8);
    cap.receiveShadow = true;
    g.add(cap);
    this.rocks(g, "#5b6c90", [[-1.45, -0.3, 0.22, 0.8], [1.5, -0.6, 0.2, 0.7], [-1.0, -1.9, 0.25, 0.9], [1.2, -1.8, 0.24, 1]]);
    // the stone hut (dome + door) on top
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toonMap(stoneWallTex(), "#c8c0c8"));
    dome.position.set(0, 0, -1.55);
    dome.castShadow = true;
    g.add(dome);
    g.add(box(0.36, 0.62, 0.08, new THREE.MeshBasicMaterial({ color: "#120a06" }), [0, 0.31, -0.72]));
    g.add(box(0.48, 0.08, 0.14, toon("#4a3c34"), [0, 0.66, -0.72]));
    const doorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: "#ffb36b", transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    doorGlow.position.set(0, 0.35, -0.6);
    doorGlow.scale.set(0.9, 0.9, 1);
    doorGlow.layers.set(NOINK);
    g.add(doorGlow);
    // fire (hidden until she sets the hut ablaze)
    const blaze = new THREE.Group();
    const fires: THREE.Sprite[] = [];
    for (const [x, y, z, w, h] of [[0, 0.55, -1.2, 0.9, 1.8], [-0.45, 0.3, -1.35, 0.6, 1.1], [0.5, 0.3, -1.3, 0.6, 1.2], [0, 0.2, -0.75, 0.5, 0.9], [0.15, 0.8, -1.7, 0.7, 1.4]]) {
      fires.push(this.fire(blaze, x, y, z, w, h, 1.4));
    }
    g.add(blaze);
    const snow = this.makeSnow(g, 420, 0.7);
    const flags = (s: ShotDef) => ((s as any).props as string[] | undefined) || [];
    const st: LocSet = {
      group: g,
      bg: new THREE.Color("#050a1e"),
      fog: ["#121a3c", 10, 60],
      accent: { pos: [0.2, 1.0, -0.4], col: 0x9ab8ff, int: 1.1 },
      sunK: 0.85,
      snow,
      fires,
      tick: (frame, s) => {
        const burning = flags(s).includes("fire");
        blaze.visible = burning;
        doorGlow.visible = !burning;
        st.accent = burning ? { pos: [0, 1.0, -0.8], col: 0xff8a3a, int: 3.2 } : { pos: [0.2, 1.0, -0.4], col: 0x9ab8ff, int: 1.1 };
        (sea.material as THREE.MeshBasicMaterial).opacity = 0.75 + 0.05 * Math.sin(frame * 0.02);
      },
    };
    return st;
  }

  // ---------------- Ep 3: the sage's sanctum on Mount Aryan (a crystal cave opening onto the peaks)
  private buildSanctum(): LocSet {
    const g = new THREE.Group();
    // night peaks seen through the cave mouth
    this.backdrop(
      g,
      skyTex("locSkyAryan", { top: "#030818", mid: "#122a4a", low: "#2c4a5e", moon: [520, 420], stars: 420, aurora: "rgba(80,220,160,0.2)" }),
      ridgeTex("locRidgeAryanFar", "#2a4060", "#cfe3f2", 41, true, "rgba(80,255,170,0.7)"),
      null,
      -1.5
    );
    // cave wall: an open cylinder whose gap faces the back, framing the cave mouth
    const rockT = obsidianRuinsTex().clone();
    rockT.needsUpdate = true;
    rockT.repeat.set(5, 1.6);
    const gap = 1.1; // radians of open cave mouth behind the stage
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.7, 3.6, 40, 1, true, Math.PI + gap / 2, Math.PI * 2 - gap),
      twoTone(new THREE.MeshLambertMaterial({ map: rockT, color: "#6a7a8e", side: THREE.BackSide }))
    );
    wall.position.set(0, 1.8, -0.6);
    wall.receiveShadow = true;
    g.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.2, 40, 1, true), twoTone(new THREE.MeshLambertMaterial({ color: "#2a3040", side: THREE.BackSide })));
    roof.position.set(0, 4.1, -0.6);
    g.add(roof);
    const flT = obsidianRuinsTex().clone();
    flT.needsUpdate = true;
    flT.repeat.set(3, 3);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(2.7, 40), toonMap(flT, "#5a6478"));
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(0, 0, -0.6);
    fl.receiveShadow = true;
    g.add(fl);
    // emerald rune circle on the floor
    const ring = plane(2.2, 2.2, new THREE.MeshBasicMaterial({ map: emeraldRuneTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), [0, 0.012, -0.5], -Math.PI / 2, true);
    g.add(ring);
    // emerald crystal clusters with glow
    const crystalMat = new THREE.MeshBasicMaterial({ color: "#3dff9e", fog: false });
    const crystalDark = twoTone(new THREE.MeshPhongMaterial({ color: "#1e8f62", specular: "#d8fff0", shininess: 80 }));
    const glows: THREE.Sprite[] = [];
    for (const [x, z, s] of [[-1.7, -1.4, 1.0], [1.8, -1.2, 0.9], [-2.0, 0.4, 0.7], [2.0, 0.6, 0.8], [-0.9, -2.3, 0.8], [1.0, -2.3, 0.9]]) {
      const cl = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        const h = (0.35 + (k % 3) * 0.22) * s;
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.07 * s, h, 6), k % 2 ? crystalMat : crystalDark);
        c.position.set((k - 2) * 0.07 * s, h / 2, ((k * 7) % 3 - 1) * 0.05);
        c.rotation.z = (k - 2) * 0.22;
        c.layers.set(k % 2 ? NOINK : 0);
        cl.add(c);
      }
      cl.position.set(x, 0, z);
      g.add(cl);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: "#5dffb0", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      gl.position.set(x, 0.35 * s, z + 0.05);
      gl.scale.set(1.1 * s, 1.1 * s, 1);
      gl.layers.set(NOINK);
      g.add(gl);
      glows.push(gl);
    }
    // stone altar with scrolls and candles
    const stone = toon("#4f5566");
    g.add(box(1.0, 0.7, 0.45, stone, [-1.2, 0.35, -1.75], [0, 0.45, 0]));
    const scroll = new THREE.CylinderGeometry(0.04, 0.04, 0.4, 10);
    ["#efe2c0", "#e6d3a8", "#efe2c0"].forEach((c, i) => {
      const m = new THREE.Mesh(scroll, toon(c));
      m.rotation.z = Math.PI / 2;
      m.rotation.y = 0.45;
      m.position.set(-1.35 + i * 0.14, 0.75, -1.7 + i * 0.05);
      g.add(m);
    });
    const fires = [this.fire(g, -0.85, 0.72, -1.95, 0.07, 0.14, 0.8), this.fire(g, -1.55, 0.72, -1.5, 0.07, 0.14, 0.8)];
    // hanging moss / roots at the mouth
    for (let i = 0; i < 7; i++) {
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.6 + (i % 3) * 0.3, 5), toon("#2f5a40"));
      vine.position.set(-0.9 + i * 0.3, 3.1 - (i % 3) * 0.15, -2.95);
      g.add(vine);
    }
    const snow = this.makeSnow(g, 160, 0.3, 0.03);
    return {
      group: g,
      bg: new THREE.Color("#06101c"),
      fog: ["#0f2230", 7, 24],
      accent: { pos: [0, 1.2, -0.4], col: 0x4dffa6, int: 1.7 },
      sunK: 0.65,
      snow,
      fires,
      tick: (frame) => {
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.3 * Math.sin(frame * 0.1);
        ring.rotation.z = -frame * 0.003;
        glows.forEach((gl, i) => (gl.material.opacity = 0.4 + 0.2 * Math.sin(frame * 0.08 + i)));
      },
    };
  }

  // ---------------- Ep 6: the village below the peaks (snowy square at dusk: timber houses, lit windows, a well)
  private buildVillage(): LocSet {
    const g = new THREE.Group();
    this.backdrop(
      g,
      skyTex("locSkyVillage", { top: "#1a1c4a", mid: "#6a4a7a", low: "#f0a070", moon: [760, 300], stars: 160 }),
      ridgeTex("locRidgeVillageFar", "#4a5582", "#e2e8f6", 31, true),
      ridgeTex("locRidgeVillageMid", "#2c3456", "#c9d3ea", 37, false),
      0.2
    );
    this.floor(g, snowTex(), 6, 22, -3);
    const wallCols = ["#8a6a4e", "#7a5c48", "#94755a", "#6e5444"];
    const roofMat = toon("#5a3a30");
    const roofSnow = toon("#eef3fb");
    const trim = toon("#3e2a20");
    const winMat = new THREE.MeshBasicMaterial({ color: "#ffc76a", fog: false });
    const glows: THREE.Sprite[] = [];
    const house = (x: number, z: number, w: number, h: number, d: number, rotY: number, ci: number) => {
      const hg = new THREE.Group();
      hg.add(box(w, h, d, toon(wallCols[ci % wallCols.length]), [0, h / 2, 0]));
      // gabled roof: a triangle extruded along the depth, with a snow cap
      const rh = w * 0.42;
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 - 0.08, 0);
      sh.lineTo(w / 2 + 0.08, 0);
      sh.lineTo(0, rh);
      sh.lineTo(-w / 2 - 0.08, 0);
      const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.16, bevelEnabled: false });
      rg.translate(0, 0, -(d + 0.16) / 2);
      const roof = new THREE.Mesh(rg, roofMat);
      roof.position.set(0, h, 0);
      roof.castShadow = true;
      hg.add(roof);
      const cap = new THREE.Mesh(rg, roofSnow);
      cap.scale.set(0.9, 0.45, 1.01);
      cap.position.set(0, h + rh * 0.58, 0);
      hg.add(cap);
      // door + two lit windows on the front face
      hg.add(box(w * 0.22, h * 0.5, 0.04, trim, [0, h * 0.25, d / 2 + 0.01]));
      for (const wx of [-w * 0.3, w * 0.3]) {
        const win = plane(w * 0.16, h * 0.2, winMat, [wx, h * 0.58, d / 2 + 0.02], 0, true);
        hg.add(win);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: "#ffb060", transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        gl.position.set(wx, h * 0.58, d / 2 + 0.05);
        gl.scale.set(w * 0.7, w * 0.7, 1);
        gl.layers.set(NOINK);
        hg.add(gl);
        glows.push(gl);
      }
      hg.position.set(x, 0, z);
      hg.rotation.y = rotY;
      g.add(hg);
    };
    house(-2.3, -2.2, 1.6, 1.15, 1.2, 0.35, 0);
    house(2.35, -2.5, 1.7, 1.25, 1.2, -0.4, 1);
    house(-0.4, -4.3, 1.9, 1.35, 1.3, 0.05, 2);
    house(-3.6, -4.8, 1.5, 1.1, 1.1, 0.5, 3);
    house(3.5, -5.2, 1.6, 1.2, 1.2, -0.55, 0);
    house(1.6, -6.6, 1.4, 1.05, 1.1, -0.15, 2);
    // the well in the square
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.42, 18), toon("#7d7a74"));
    well.position.set(0.95, 0.21, -1.35);
    g.add(well);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18), new THREE.MeshBasicMaterial({ color: "#0c1222" })));
    (g.children[g.children.length - 1] as THREE.Mesh).position.set(0.95, 0.43, -1.35);
    for (const dx of [-0.3, 0.3]) g.add(box(0.05, 0.75, 0.05, trim, [0.95 + dx, 0.6, -1.35]));
    g.add(box(0.78, 0.06, 0.5, roofMat, [0.95, 1.0, -1.35], [0.0, 0, 0]));
    // lantern posts
    const fires: THREE.Sprite[] = [];
    for (const [x, z] of [[-1.35, -1.0], [1.85, -3.4], [-1.6, -3.6]] as [number, number][]) {
      g.add(box(0.06, 1.0, 0.06, trim, [x, 0.5, z]));
      fires.push(this.fire(g, x, 1.02, z, 0.12, 0.2, 1.4));
    }
    this.pines(g, [[-4.2, -1.6, 1.2], [4.3, -1.4, 1.3], [-2.6, -7.0, 1.5], [3.0, -7.6, 1.6], [0.2, -8.4, 1.7]]);
    this.rocks(g, "#5a5f72", [[-2.9, 0.5, 0.35, 0.8], [2.9, 0.3, 0.4, 0.9]]);
    // a few chimney smoke wisps
    this.mist(g, 2.6, -5.5, 12, 0.35);
    const snow = this.makeSnow(g, 260, 0.35, 0.04);
    return {
      group: g,
      bg: new THREE.Color("#1a1838"),
      fog: ["#5a4a6a", 8, 26],
      accent: { pos: [-1.0, 1.4, 0.8], col: 0xffb060, int: 1.5 },
      sunK: 0.85,
      snow,
      fires,
      tick: (frame) => {
        glows.forEach((gl, i) => ((gl.material as THREE.SpriteMaterial).opacity = 0.34 + 0.08 * Math.sin(frame * 0.21 + i * 1.3)));
      },
    };
  }

  // ---------------- falling down the cliff face
  private buildFall(): LocSet {
    const g = new THREE.Group();
    g.add(plane(30, 26, basic(skyTex("locSkyFall", { top: "#03030c", mid: "#0f1430", low: "#1f2550", stars: 200 })), [0, 4, -13], 0, true));
    const t = obsidianRuinsTex().clone();
    t.needsUpdate = true;
    t.repeat.set(2, 6);
    const wall = plane(7, 30, toonMap(t, "#8a9cc8"), [0, 0, -1.4]);
    g.add(wall);
    const crags = new InstancedBatch(new THREE.DodecahedronGeometry(1, 0), toon("#3a4466"), 24);
    for (let i = 0; i < 24; i++) {
      const sd = i % 2 ? 1 : -1;
      crags.addInstance({ x: sd * (1.1 + (i % 3) * 0.45), y: -14 + i * 1.25, z: -1.0 - (i % 2) * 0.35, scaleX: 0.45, scaleY: 0.7, scaleZ: 0.4, rotZ: sd * 0.3, rotY: i });
    }
    crags.flush();
    const craggy = new THREE.Group();
    craggy.add(wall, crags.mesh);
    g.add(craggy);
    const snow = this.makeSnow(g, 500, -5.5, 0.06);
    return {
      group: g,
      bg: new THREE.Color("#05060f"),
      fog: ["#0d1128", 4, 18],
      accent: { pos: [0, 1.2, 0.6], col: 0x55ffaf, int: 1.6 },
      sunK: 0.6,
      snow,
      fires: [],
      tick: (frame, s) => {
        const u = (frame - s.a) / Math.max(1, s.b - s.a);
        craggy.position.y = 6 + 12 * u; // the wall rushes upward: she is falling
      },
    };
  }
}
