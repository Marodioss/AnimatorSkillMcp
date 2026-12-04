// Hand-painted cel-shaded Canvas2D textures for Tales of the Nine Rings (4 modular realms)
import * as THREE from "three";
import { ctex, jit } from "../../templates/bridge/paint";

const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

export const dunesSandTex = () =>
  ctex("arabastanDunesSand", 1024, 1024, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, "#a86b3e");
    grad.addColorStop(0.5, "#8f552d");
    grad.addColorStop(1, "#6b3c1e");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 42; i++) {
      const y = r() * 1024;
      g.strokeStyle = r() > 0.5 ? "rgba(255, 212, 165, 0.20)" : "rgba(55, 22, 10, 0.22)";
      g.lineWidth = 3 + r() * 6;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(320, y + (r() - 0.5) * 45, 680, y + (r() - 0.5) * 45, 1024, y);
      g.stroke();
    }
  });

export const frostStoneTex = () =>
  ctex("arabastanFrostStoneV2", 1024, 1024, (g, r) => {
    const base = g.createLinearGradient(0, 0, 0, 1024);
    base.addColorStop(0, "#41526b");
    base.addColorStop(0.5, "#36465c");
    base.addColorStop(1, "#29364a");
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);

    // Subtle weathered flagstones + snow drifts
    const cols = ["#4b5e7a", "#3f516b", "#556c8a", "#334359"];
    for (let row = 0; row < 10; row++) {
      const y = row * 102;
      for (let col = 0; col < 7; col++) {
        const x = col * 146 + (row % 2) * 58;
        g.fillStyle = jit(r, pick(r, cols), 0.08, 4, 0.06);
        g.fillRect(x + 4, y + 4, 138, 94);
      }
    }

    // Soft windswept snow patches
    for (let i = 0; i < 36; i++) {
      const sx = r() * 1024;
      const sy = r() * 1024;
      const rx = 55 + r() * 110;
      const ry = 18 + r() * 34;
      const sn = g.createRadialGradient(sx, sy, 4, sx, sy, rx);
      sn.addColorStop(0, "rgba(218, 232, 248, 0.42)");
      sn.addColorStop(0.6, "rgba(182, 204, 230, 0.16)");
      sn.addColorStop(1, "rgba(182, 204, 230, 0)");
      g.fillStyle = sn;
      g.beginPath();
      g.ellipse(sx, sy, rx, ry, (r() - 0.5) * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  });

export const obsidianRuinsTex = () =>
  ctex("arabastanObsidianRuins", 1024, 1024, (g, r) => {
    g.fillStyle = "#221c2e";
    g.fillRect(0, 0, 1024, 1024);
    const cols = ["#2f2740", "#272036", "#382f4a", "#1e1829"];
    const bh = 96;
    const bw = 160;
    for (let row = 0; row < 11; row++) {
      const y = row * bh;
      const off = (row % 2) * 80;
      for (let i = -1; i < 8; i++) {
        const x = i * bw + off;
        g.fillStyle = jit(r, pick(r, cols), 0.1, 4, 0.08);
        g.fillRect(x + 4, y + 4, bw - 8, bh - 8);
        g.strokeStyle = "rgba(232, 184, 75, 0.20)";
        g.lineWidth = 2;
        g.strokeRect(x + 12, y + 12, bw - 24, bh - 24);
      }
    }
  });

export const starlitSkyTex = () =>
  ctex("arabastanNightSkyV2", 1024, 1024, (g, r) => {
    const sky = g.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, "#080814");
    sky.addColorStop(0.45, "#151630");
    sky.addColorStop(0.78, "#292242");
    sky.addColorStop(1, "#3b2434");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 1024);

    // Subtle atmospheric aurora/nebula band
    const neb = g.createRadialGradient(420, 320, 40, 460, 340, 420);
    neb.addColorStop(0, "rgba(75, 120, 175, 0.22)");
    neb.addColorStop(0.6, "rgba(85, 58, 120, 0.10)");
    neb.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = neb;
    g.fillRect(0, 0, 1024, 1024);

    // Luminous moon & mist halo
    const moon = g.createRadialGradient(730, 225, 16, 730, 225, 220);
    moon.addColorStop(0, "rgba(255, 248, 226, 0.96)");
    moon.addColorStop(0.18, "rgba(235, 215, 178, 0.42)");
    moon.addColorStop(0.55, "rgba(155, 180, 220, 0.14)");
    moon.addColorStop(1, "rgba(155, 180, 220, 0)");
    g.fillStyle = moon;
    g.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(255, 248, 232, ${(0.3 + r() * 0.68).toFixed(2)})`;
      g.beginPath();
      g.arc(r() * 1024, r() * 640, 0.9 + r() * 2.0, 0, Math.PI * 2);
      g.fill();
    }

    // Layered snow-capped mountain ridges along horizon
    g.fillStyle = "#161a2e";
    g.beginPath();
    g.moveTo(0, 820);
    g.lineTo(140, 620);
    g.lineTo(290, 710);
    g.lineTo(480, 560);
    g.lineTo(660, 690);
    g.lineTo(840, 580);
    g.lineTo(1024, 700);
    g.lineTo(1024, 1024);
    g.lineTo(0, 1024);
    g.closePath();
    g.fill();

    // Closer mountain range
    g.fillStyle = "#0e1120";
    g.beginPath();
    g.moveTo(0, 880);
    g.lineTo(220, 720);
    g.lineTo(420, 815);
    g.lineTo(640, 700);
    g.lineTo(880, 810);
    g.lineTo(1024, 740);
    g.lineTo(1024, 1024);
    g.lineTo(0, 1024);
    g.closePath();
    g.fill();
  });

export const mysticBeamTex = () =>
  ctex("arabastanMysticBeam", 256, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "rgba(110, 255, 190, 0.36)");
    gr.addColorStop(0.55, "rgba(85, 220, 165, 0.14)");
    gr.addColorStop(1, "rgba(85, 220, 165, 0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);

    g.globalCompositeOperation = "destination-in";
    const hMask = g.createLinearGradient(0, 0, 256, 0);
    hMask.addColorStop(0, "rgba(0,0,0,0)");
    hMask.addColorStop(0.3, "rgba(0,0,0,0.9)");
    hMask.addColorStop(0.5, "rgba(0,0,0,1)");
    hMask.addColorStop(0.7, "rgba(0,0,0,0.9)");
    hMask.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hMask;
    g.fillRect(0, 0, 256, 512);
    g.globalCompositeOperation = "source-over";
  });

export const hearthGlowTex = () =>
  ctex("arabastanHearthRadial", 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 165, 8, 128, 140, 122);
    gr.addColorStop(0, "rgba(255, 214, 120, 0.85)");
    gr.addColorStop(0.35, "rgba(255, 145, 55, 0.45)");
    gr.addColorStop(0.75, "rgba(195, 75, 25, 0.14)");
    gr.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });

export const driftSmokeTex = () =>
  ctex("arabastanSmokeCloud", 256, 256, (g, r) => {
    for (let i = 0; i < 14; i++) {
      const cx = 64 + r() * 128;
      const cy = 72 + r() * 112;
      const radR = 45 + r() * 68;
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, radR);
      gr.addColorStop(0, "rgba(182, 232, 212, 0.24)");
      gr.addColorStop(0.55, "rgba(130, 168, 198, 0.12)");
      gr.addColorStop(1, "rgba(20, 30, 48, 0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(cx, cy, radR, 0, Math.PI * 2);
      g.fill();
    }
  });

export const distantDunesHorizonTex = () =>
  ctex("arabastanDunesHorizonV2", 1024, 512, (g, r) => {
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0.0, "rgba(10, 12, 28, 0)");
    sky.addColorStop(0.28, "rgba(22, 18, 42, 0.25)");
    sky.addColorStop(0.55, "rgba(74, 42, 46, 0.78)");
    sky.addColorStop(0.80, "rgba(138, 72, 46, 0.94)");
    sky.addColorStop(1.0, "#241219");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 512);

    // Distant twilight desert dunes bathed in subtle amber starlight
    const duneCols = ["#4a2a28", "#6d3b2b", "#8a4d30"];
    for (let layer = 0; layer < 3; layer++) {
      const baseY = 265 + layer * 62;
      g.fillStyle = duneCols[layer];
      g.beginPath();
      g.moveTo(0, baseY);
      for (let x = 0; x <= 1024; x += 64) {
        const y = baseY + Math.sin(x * 0.008 + layer * 1.6) * (24 - layer * 5) + (r() - 0.5) * 5;
        g.lineTo(x, y);
      }
      g.lineTo(1024, 512);
      g.lineTo(0, 512);
      g.closePath();
      g.fill();
    }

    // Distant warm oasis/coven camp ember glints far below the mountain horizon
    for (let i = 0; i < 11; i++) {
      const ex = 90 + i * 86 + r() * 35;
      const ey = 375 + (i % 3) * 26;
      const gl = g.createRadialGradient(ex, ey, 1, ex, ey, 24);
      gl.addColorStop(0, "rgba(255, 198, 110, 0.80)");
      gl.addColorStop(1, "rgba(255, 120, 60, 0)");
      g.fillStyle = gl;
      g.beginPath();
      g.arc(ex, ey, 24, 0, Math.PI * 2);
      g.fill();
    }
  });
