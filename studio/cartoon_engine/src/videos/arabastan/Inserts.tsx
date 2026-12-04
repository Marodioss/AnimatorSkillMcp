import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { INK } from "../../templates/bridge/toon";
import { EpisodeMeta, InsertKind, ShotDef, clamp01, getRuntimeBundle } from "./story";

const springOut = (u: number) => {
  const t = clamp01(u);
  const c4 = (2 * Math.PI) / 3;
  return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
};

function drawPainterlySky(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  topCol: string,
  midCol: string,
  botCol: string,
  glowCol: string,
  glowY = 0.45
) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, topCol);
  bg.addColorStop(0.55, midCol);
  bg.addColorStop(1, botCol);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  const aura = g.createRadialGradient(w * 0.5, h * glowY, 20, w * 0.5, h * glowY, w * 0.85);
  aura.addColorStop(0, glowCol);
  aura.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = aura;
  g.fillRect(0, 0, w, h);
}

function drawVignetteAndParticles(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  lf: number,
  col: string,
  count = 28
) {
  for (let i = 0; i < count; i++) {
    const px = ((i * 197 + Math.sin(lf * 0.03 + i) * 32) % w + w) % w;
    const py = ((h - ((lf * (1.8 + (i % 4) * 0.55) + i * 131) % h)) + h) % h;
    const r = 2 + (i % 4) * 1.4;
    const a = 0.28 + 0.45 * (0.5 + 0.5 * Math.sin(lf * 0.1 + i * 1.7));
    const gr = g.createRadialGradient(px, py, 0, px, py, r * 3.2);
    gr.addColorStop(0, col.replace("ALPHA", a.toFixed(2)));
    gr.addColorStop(1, col.replace("ALPHA", "0"));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(px, py, r * 3.2, 0, Math.PI * 2);
    g.fill();
  }

  // Deep atmospheric cinema vignette
  const vig = g.createRadialGradient(w * 0.5, h * 0.48, w * 0.25, w * 0.5, h * 0.5, h * 0.68);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,3,9,0.78)");
  g.fillStyle = vig;
  g.fillRect(0, 0, w, h);
}

function drawSerifTitle(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  px: number,
  color: string,
  maxW = 860,
  letterSpace = false
) {
  let size = px;
  while (size > 18) {
    g.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
    if (g.measureText(text).width <= maxW) break;
    size -= 2;
  }
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  if ("letterSpacing" in g && letterSpace) {
    (g as unknown as { letterSpacing: string }).letterSpacing = "3px";
  }
  g.shadowColor = "rgba(0, 0, 0, 0.95)";
  g.shadowBlur = 18;
  g.shadowOffsetY = 3;
  g.fillStyle = color;
  g.fillText(text, x, y);
  g.restore();
}

function drawGoldRule(g: CanvasRenderingContext2D, cx: number, y: number, halfW: number, col = "#d9b971") {
  const gr = g.createLinearGradient(cx - halfW, y, cx + halfW, y);
  gr.addColorStop(0, "rgba(217,185,113,0)");
  gr.addColorStop(0.5, col);
  gr.addColorStop(1, "rgba(217,185,113,0)");
  g.strokeStyle = gr;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - halfW, y);
  g.lineTo(cx + halfW, y);
  g.stroke();
}

function drawBurnedGrimoireInsert(g: CanvasRenderingContext2D, f: number, f0: number, title?: string, sub?: string) {
  const lf = f - f0;
  const zoom = 1.0 + 0.045 * clamp01(lf / 75);
  const flicker = 0.42 + 0.10 * Math.sin(lf * 0.24) + 0.05 * Math.cos(lf * 0.57);

  drawPainterlySky(
    g,
    1080,
    1920,
    "#0a0e1c",
    "#141c30",
    "#090b12",
    `rgba(232, 184, 75, ${flicker.toFixed(2)})`,
    0.50
  );

  g.save();
  g.translate(540, 900);
  g.scale(zoom, zoom);

  // Snow-covered stone cabin threshold & snow drifts
  g.fillStyle = "#141b2c";
  g.beginPath();
  g.moveTo(-600, 110);
  g.quadraticCurveTo(-220, 35, 0, 75);
  g.quadraticCurveTo(280, 115, 600, 45);
  g.lineTo(600, 680);
  g.lineTo(-600, 680);
  g.closePath();
  g.fill();

  // Frosty stone porch step under chest
  const stepGr = g.createLinearGradient(-340, 130, 340, 290);
  stepGr.addColorStop(0, "#384663");
  stepGr.addColorStop(0.55, "#232d42");
  stepGr.addColorStop(1, "#121724");
  g.fillStyle = stepGr;
  g.beginPath();
  g.roundRect(-340, 175, 680, 120, 18);
  g.fill();
  g.strokeStyle = "#5b7096";
  g.lineWidth = 3;
  g.stroke();

  // Snow blanket around chest
  const snowGr = g.createLinearGradient(0, 90, 0, 440);
  snowGr.addColorStop(0, "#758db5");
  snowGr.addColorStop(0.45, "#2f3d59");
  snowGr.addColorStop(1, "#0b0e18");
  g.fillStyle = snowGr;
  g.beginPath();
  g.ellipse(0, 245, 480, 130, 0, 0, Math.PI * 2);
  g.fill();

  // Volumetric golden-emerald spellbook glow rising from cracked chest lid
  const beam = g.createLinearGradient(0, 60, 0, -390);
  beam.addColorStop(0, `rgba(255, 214, 118, ${(0.66 + 0.14 * Math.sin(lf * 0.2)).toFixed(2)})`);
  beam.addColorStop(0.42, "rgba(78, 224, 154, 0.30)");
  beam.addColorStop(1, "rgba(78, 224, 154, 0)");
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(-225, 20);
  g.lineTo(-370, -390);
  g.lineTo(370, -390);
  g.lineTo(225, 20);
  g.closePath();
  g.fill();

  // Ironbound cedar chest body with woodgrain & bevel highlights
  const woodGr = g.createLinearGradient(-250, 0, 250, 215);
  woodGr.addColorStop(0, "#593420");
  woodGr.addColorStop(0.55, "#381f13");
  woodGr.addColorStop(1, "#1c0e08");
  g.fillStyle = woodGr;
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(-250, 8, 500, 206, 16);
  g.fill();
  g.stroke();

  g.strokeStyle = "rgba(18, 8, 4, 0.45)";
  g.lineWidth = 3;
  for (const py of [58, 108, 158]) {
    g.beginPath();
    g.moveTo(-244, py);
    g.lineTo(244, py);
    g.stroke();
  }

  // Hammered iron straps, rivets & glowing emerald-sealed brass lock plate
  g.fillStyle = "#262c3b";
  g.strokeStyle = INK;
  g.lineWidth = 5;
  for (const bx of [-185, 145]) {
    g.fillRect(bx, 8, 40, 206);
    g.strokeRect(bx, 8, 40, 206);
    for (const ry of [32, 92, 152, 192]) {
      g.fillStyle = "#8a95ab";
      g.beginPath();
      g.arc(bx + 20, ry, 4.5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#262c3b";
  }
  g.fillStyle = "#d4a64a";
  g.beginPath();
  g.roundRect(-38, 34, 76, 66, 10);
  g.fill();
  g.stroke();
  // Glowing emerald wax seal inside clasp
  g.fillStyle = "#3ef08e";
  g.beginPath();
  g.arc(0, 67, 13, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Dense multi-layered rows of weathered leather & gilt spellbook spines (100 tomes look!)
  const bookCols = ["#752432", "#235442", "#432e63", "#825222", "#204466", "#662c3e", "#354d2b"];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 8; i++) {
      const bx = -220 + i * 55 + row * 12;
      const by = (row === 0 ? -56 : -30) + (i % 2) * 8;
      g.fillStyle = bookCols[(i + row * 3) % bookCols.length];
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(bx, by, 50, 68, 5);
      g.fill();
      g.stroke();
      g.strokeStyle = "#f0cb6e";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(bx + 7, by + 16);
      g.lineTo(bx + 43, by + 16);
      g.moveTo(bx + 7, by + 40);
      g.lineTo(bx + 43, by + 40);
      g.stroke();
    }
  }

  // Cracked-open heavy curved chest lid tilted back
  g.save();
  g.translate(0, 5);
  g.rotate(-0.18 + Math.sin(lf * 0.05) * 0.015);
  const lidGr = g.createLinearGradient(0, -135, 0, 0);
  lidGr.addColorStop(0, "#5e3824");
  lidGr.addColorStop(1, "#2a170e");
  g.fillStyle = lidGr;
  g.beginPath();
  g.moveTo(-250, 0);
  g.quadraticCurveTo(-240, -110, 0, -118);
  g.quadraticCurveTo(240, -110, 250, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = "#262b38";
  g.lineWidth = 14;
  for (const sx of [-165, 165]) {
    g.beginPath();
    g.moveTo(sx, -2);
    g.lineTo(sx * 0.92, -96);
    g.stroke();
  }
  g.restore();

  // Floating snow + golden runes rising from the open chest
  for (let k = 0; k < 9; k++) {
    const ry = -60 - ((lf * 2.2 + k * 42) % 240);
    const rx = Math.sin(k * 2.1 + lf * 0.05) * 140;
    const ra = clamp01(1 - Math.abs(ry + 180) / 140);
    g.fillStyle = `rgba(255, 224, 130, ${(0.75 * ra).toFixed(2)})`;
    g.beginPath();
    g.arc(rx, ry, 4 + (k % 3), 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(210, 232, 255, ALPHA)", 30);

  // Subtle integrated serif lore title (top safe zone)
  const topTitle = title || "ONE HUNDRED SEALED SPELLBOOKS";
  const botSub = sub || "LEFT OUTSIDE HER SNOWBOUND DOOR";
  drawSerifTitle(g, topTitle, 540, 385, 40, "#f7ebd0", 880, true);
  drawGoldRule(g, 540, 426, 180);
  drawSerifTitle(g, botSub, 540, 464, 25, "#d2dff0", 860, true);
}

function drawEmeraldRingInsert(g: CanvasRenderingContext2D, f: number, f0: number, title?: string, sub?: string) {
  const lf = f - f0;
  const glowPulse = 0.44 + 0.14 * Math.sin(lf * 0.14);
  drawPainterlySky(
    g,
    1080,
    1920,
    "#061012",
    "#0d2420",
    "#05080d",
    `rgba(47, 201, 115, ${glowPulse.toFixed(2)})`,
    0.44
  );

  const pop = springOut(lf / 16);
  const floatY = Math.sin(lf * 0.09) * 9;

  g.save();
  g.translate(540, 845 + floatY);
  g.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop);

  // Soft outer arcane halo rings
  for (let rIdx = 0; rIdx < 2; rIdx++) {
    g.save();
    g.rotate(lf * (rIdx === 0 ? 0.01 : -0.015));
    g.strokeStyle = rIdx === 0 ? "rgba(217, 185, 113, 0.28)" : "rgba(74, 235, 148, 0.22)";
    g.lineWidth = 2.5;
    g.setLineDash([14, 18]);
    g.beginPath();
    g.arc(0, 0, 260 + rIdx * 48, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // Sculpted Gold Filigree Band
  g.save();
  g.rotate(Math.sin(lf * 0.06) * 0.06);
  const goldGr = g.createLinearGradient(-170, -170, 170, 170);
  goldGr.addColorStop(0, "#fff0b5");
  goldGr.addColorStop(0.35, "#e0ae46");
  goldGr.addColorStop(0.75, "#9c6c1e");
  goldGr.addColorStop(1, "#f5d47a");
  g.beginPath();
  g.arc(0, 10, 158, 0, Math.PI * 2);
  g.strokeStyle = INK;
  g.lineWidth = 48;
  g.stroke();
  g.strokeStyle = goldGr;
  g.lineWidth = 34;
  g.stroke();

  // Inner dark metallic rim
  g.beginPath();
  g.arc(0, 10, 141, 0, Math.PI * 2);
  g.strokeStyle = "#3a250a";
  g.lineWidth = 4;
  g.stroke();

  // Gold bezel prongs & faceted blazing emerald gem
  const gemY = -152;
  const gemGlow = g.createRadialGradient(0, gemY, 6, 0, gemY, 130);
  gemGlow.addColorStop(0, "rgba(180, 255, 215, 0.95)");
  gemGlow.addColorStop(0.35, "rgba(47, 201, 115, 0.55)");
  gemGlow.addColorStop(1, "rgba(47, 201, 115, 0)");
  g.fillStyle = gemGlow;
  g.beginPath();
  g.arc(0, gemY, 130, 0, Math.PI * 2);
  g.fill();

  const emGr = g.createLinearGradient(-46, gemY - 60, 46, gemY + 60);
  emGr.addColorStop(0, "#a8ffcf");
  emGr.addColorStop(0.45, "#2fc973");
  emGr.addColorStop(1, "#0d5932");
  g.beginPath();
  g.moveTo(0, gemY - 62);
  g.lineTo(54, gemY - 12);
  g.lineTo(36, gemY + 52);
  g.lineTo(-36, gemY + 52);
  g.lineTo(-54, gemY - 12);
  g.closePath();
  g.fillStyle = emGr;
  g.fill();
  g.strokeStyle = "#e8c468";
  g.lineWidth = 7;
  g.stroke();

  // Facet cut highlights inside emerald
  g.strokeStyle = "rgba(220, 255, 236, 0.55)";
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(0, gemY - 60);
  g.lineTo(0, gemY + 50);
  g.moveTo(-52, gemY - 12);
  g.lineTo(52, gemY - 12);
  g.stroke();
  g.restore();

  // Three orbiting emerald wish orbs (visualizing 3 forbidden wishes)
  for (let i = 0; i < 3; i++) {
    const ang = -Math.PI / 2 + ((i - 1) * Math.PI * 2) / 3 + lf * 0.025;
    const ox = Math.cos(ang) * 265;
    const oy = Math.sin(ang) * 230 + 10;
    const orbGr = g.createRadialGradient(ox, oy, 2, ox, oy, 46);
    orbGr.addColorStop(0, "#ffffff");
    orbGr.addColorStop(0.32, "#46f092");
    orbGr.addColorStop(1, "rgba(47, 201, 115, 0)");
    g.fillStyle = orbGr;
    g.beginPath();
    g.arc(ox, oy, 46, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#d9ffea";
    g.beginPath();
    g.arc(ox, oy, 11, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(110, 255, 178, ALPHA)", 32);

  const topTitle = title || "THE EMERALD PACT RING";
  const botSub = sub || "THREE FORBIDDEN WISHES  •  EACH DEMANDS A PRICE";
  drawSerifTitle(g, topTitle, 540, 382, 42, "#9ff7c4", 880, true);
  drawGoldRule(g, 540, 424, 185, "#4ee391");
  drawSerifTitle(g, botSub, 540, 1265, 26, "#eee2c8", 900, true);
}

function drawObsidianBladeInsert(g: CanvasRenderingContext2D, f: number, f0: number, title?: string, sub?: string) {
  const lf = f - f0;
  const glow = 0.42 + 0.12 * Math.sin(lf * 0.15);
  drawPainterlySky(
    g,
    1080,
    1920,
    "#14070e",
    "#290d1b",
    "#0a050b",
    `rgba(255, 74, 110, ${glow.toFixed(2)})`,
    0.45
  );
  const shake = lf < 14 ? Math.sin(lf * 1.9) * 8 : 0;
  const floatY = Math.sin(lf * 0.1) * 6;

  g.save();
  g.translate(540 + shake, 840 + floatY);
  g.rotate(-0.18 + Math.sin(lf * 0.06) * 0.04);

  const bladeGr = g.createLinearGradient(-35, -240, 35, 120);
  bladeGr.addColorStop(0, "#948ca8");
  bladeGr.addColorStop(0.5, "#31293d");
  bladeGr.addColorStop(1, "#181322");
  g.fillStyle = bladeGr;
  g.strokeStyle = INK;
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(0, -250);
  g.lineTo(36, 95);
  g.lineTo(-36, 95);
  g.closePath();
  g.fill();
  g.stroke();

  g.fillStyle = "#d4af37";
  g.beginPath();
  g.roundRect(-115, 92, 230, 30, 10);
  g.fill();
  g.stroke();
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(255, 96, 130, ALPHA)", 26);
  drawSerifTitle(g, title || "OBSIDIAN BETRAYAL", 540, 390, 38, "#ff9bb3", 860, true);
  drawGoldRule(g, 540, 428, 160, "#ff5c84");
  drawSerifTitle(g, sub || "A BROKEN OATH ON FROZEN STONE", 540, 1245, 22, "#f0dce4", 860, true);
}

function drawSigilWheelInsert(g: CanvasRenderingContext2D, f: number, f0: number, spent = 1, title?: string, sub?: string) {
  const lf = f - f0;
  const glow = 0.34 + 0.12 * Math.sin(lf * 0.14);
  drawPainterlySky(
    g,
    1080,
    1920,
    "#0c1020",
    "#18223d",
    "#090b14",
    `rgba(122, 240, 255, ${glow.toFixed(2)})`,
    0.44
  );

  g.save();
  g.translate(540, 835 + Math.sin(lf * 0.1) * 5);
  g.rotate(lf * 0.02);
  g.beginPath();
  g.arc(0, 0, 185, 0, Math.PI * 2);
  g.strokeStyle = "rgba(232, 184, 75, 0.72)";
  g.lineWidth = 6;
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    g.beginPath();
    g.arc(Math.cos(a) * 185, Math.sin(a) * 185, 21, 0, Math.PI * 2);
    g.fillStyle = i < spent ? "#ff5c84" : "#2fc973";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
  }
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(122, 240, 255, ALPHA)", 24);
  if (title) drawSerifTitle(g, title, 540, 390, 36, "#9aefff", 860, true);
  drawSerifTitle(g, sub || `${spent} / 3 WISHES EXPENDED`, 540, 1245, 26, "#ffffff", 860, true);
}

function drawNineRingsCodexInsert(g: CanvasRenderingContext2D, f: number, f0: number, title?: string, sub?: string) {
  const lf = f - f0;
  drawPainterlySky(g, 1080, 1920, "#0d0918", "#1f1636", "#08060f", "rgba(212, 175, 55, 0.36)", 0.44);
  const ringCols = ["#f4f6fc", "#f5c542", "#8b93a8", "#2fc973", "#3c8ce7", "#ff6b6b", "#c084fc", "#f59e0b", "#7af0ff"];
  g.save();
  g.translate(540, 835 + Math.sin(lf * 0.1) * 5);
  g.rotate(lf * 0.018);
  g.beginPath();
  g.arc(0, 0, 190, 0, Math.PI * 2);
  g.strokeStyle = "rgba(232, 184, 75, 0.5)";
  g.lineWidth = 5;
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    g.beginPath();
    g.arc(Math.cos(a) * 190, Math.sin(a) * 190, 24, 0, Math.PI * 2);
    g.fillStyle = ringCols[i];
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
  }
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(232, 184, 75, ALPHA)", 24);
  drawSerifTitle(g, title || "CODEX OF THE NINE RINGS", 540, 390, 36, "#ffdd78", 860, true);
  drawSerifTitle(g, sub || "NINE BANDS  •  TWO WARRING COVENS", 540, 1245, 24, "#f4ead2", 860, true);
}

function drawCagedSovereignInsert(g: CanvasRenderingContext2D, f: number, f0: number, title?: string, sub?: string) {
  const lf = f - f0;
  drawPainterlySky(g, 1080, 1920, "#0b1122", "#1c284a", "#090d1a", "rgba(244, 246, 252, 0.36)", 0.44);
  g.save();
  g.translate(540, 830 + Math.sin(lf * 0.1) * 6);
  g.rotate(Math.sin(lf * 0.06) * 0.06);
  g.beginPath();
  g.arc(0, 0, 145, 0, Math.PI * 2);
  g.strokeStyle = "#e2e8f0";
  g.lineWidth = 30;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.stroke();
  g.beginPath();
  g.moveTo(0, -195);
  g.lineTo(44, -145);
  g.lineTo(0, -95);
  g.lineTo(-44, -145);
  g.closePath();
  g.fillStyle = "#ffffff";
  g.fill();
  g.stroke();
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(235, 245, 255, ALPHA)", 26);
  drawSerifTitle(g, title || "RING OF THE CAGED SOVEREIGN", 540, 390, 34, "#f4f6fc", 860, true);
  drawSerifTitle(g, sub || "WHITE SANCTUARY & HEALING WARD", 540, 1245, 24, "#dce5f2", 860, true);
}

function drawCtaEndcard(g: CanvasRenderingContext2D, f: number, f0: number, meta: EpisodeMeta) {
  const lf = f - f0;
  const fade = clamp01(lf / 10);
  const pulse = 0.38 + 0.12 * Math.sin(lf * 0.14);

  drawPainterlySky(
    g,
    1080,
    1920,
    "#080914",
    "#17182c",
    "#07050c",
    `rgba(47, 201, 115, ${pulse.toFixed(2)})`,
    0.58
  );

  // Crescent moon & distant dark mountain ridge or Arbastan desert horizon
  g.save();
  const moonGr = g.createRadialGradient(780, 440, 12, 780, 440, 190);
  moonGr.addColorStop(0, "rgba(255, 242, 210, 0.90)");
  moonGr.addColorStop(0.24, "rgba(220, 190, 150, 0.28)");
  moonGr.addColorStop(1, "rgba(220, 190, 150, 0)");
  g.fillStyle = moonGr;
  g.fillRect(460, 180, 620, 520);

  if (meta.episode_num === 2) {
    // Sweeping desert dunes horizon beneath starlit Mt. Sulaym cliff silhouettes
    g.fillStyle = "#1c1218";
    g.beginPath();
    g.moveTo(0, 860);
    g.quadraticCurveTo(260, 740, 540, 800);
    g.quadraticCurveTo(820, 860, 1080, 760);
    g.lineTo(1080, 1920);
    g.lineTo(0, 1920);
    g.closePath();
    g.fill();

    // Distant warm desert coven beacon glow
    const desertGlow = g.createRadialGradient(540, 790, 15, 540, 790, 320);
    desertGlow.addColorStop(0, "rgba(255, 145, 78, 0.36)");
    desertGlow.addColorStop(0.5, "rgba(217, 130, 65, 0.14)");
    desertGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = desertGlow;
    g.fillRect(160, 520, 760, 480);

    g.fillStyle = "#0e0e18";
    g.beginPath();
    g.moveTo(0, 960);
    g.lineTo(200, 830);
    g.lineTo(420, 910);
    g.lineTo(680, 825);
    g.lineTo(900, 900);
    g.lineTo(1080, 845);
    g.lineTo(1080, 1920);
    g.lineTo(0, 1920);
    g.closePath();
    g.fill();
  } else {
    // Jagged mountain skyline & obsidian spire (Episode 1+)
    g.fillStyle = "#10101c";
    g.beginPath();
    g.moveTo(0, 960);
    g.lineTo(180, 770);
    g.lineTo(360, 845);
    g.lineTo(540, 695);
    g.lineTo(558, 560); // Malik's distant obsidian spire
    g.lineTo(576, 695);
    g.lineTo(790, 825);
    g.lineTo(1080, 735);
    g.lineTo(1080, 1920);
    g.lineTo(0, 1920);
    g.closePath();
    g.fill();

    // Crimson-amber beacon atop Malik's distant stronghold
    const beaconGr = g.createRadialGradient(558, 575, 2, 558, 575, 65);
    beaconGr.addColorStop(0, "rgba(255, 92, 120, 0.92)");
    beaconGr.addColorStop(1, "rgba(255, 92, 120, 0)");
    g.fillStyle = beaconGr;
    g.beginPath();
    g.arc(558, 575, 65, 0, Math.PI * 2);
    g.fill();
  }

  // Foreground Emerald Ring emblem: 1 spent ash flame + 2 blazing emerald wish flames
  g.save();
  g.translate(540, 1005 + Math.sin(lf * 0.08) * 5);
  g.beginPath();
  g.arc(0, 0, 82, 0, Math.PI * 2);
  g.strokeStyle = "#d9b259";
  g.lineWidth = 18;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.stroke();

  // Faceted emerald gem setting at 12 o'clock on the band
  const cGemY = -82;
  g.beginPath();
  g.moveTo(0, cGemY - 26);
  g.lineTo(24, cGemY - 4);
  g.lineTo(15, cGemY + 22);
  g.lineTo(-15, cGemY + 22);
  g.lineTo(-24, cGemY - 4);
  g.closePath();
  g.fillStyle = "#3ef08e";
  g.fill();
  g.strokeStyle = "#f0c96e";
  g.lineWidth = 4;
  g.stroke();

  const orbOffsets: Array<[number, number, boolean]> = [
    [-165, 5, false], // Wish 1 spent (dimmed ash)
    [0, -148, true], // Wish 2 remains
    [165, 5, true], // Wish 3 remains
  ];
  for (const [ox, oy, active] of orbOffsets) {
    if (active) {
      const og = g.createRadialGradient(ox, oy, 2, ox, oy, 50);
      og.addColorStop(0, "#ffffff");
      og.addColorStop(0.35, "#3ef08e");
      og.addColorStop(1, "rgba(47, 201, 115, 0)");
      g.fillStyle = og;
      g.beginPath();
      g.arc(ox, oy, 50, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#d4ffea";
      g.beginPath();
      g.arc(ox, oy, 12, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = "rgba(155, 130, 145, 0.55)";
      g.beginPath();
      g.arc(ox, oy, 10, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(255, 110, 120, 0.45)";
      g.lineWidth = 2.5;
      g.stroke();
    }
  }
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(95, 255, 170, ALPHA)", 28);

  g.globalAlpha = fade;
  drawSerifTitle(g, meta.cta_headline, 540, 1215, 52, "#f7efe0", 900, true);
  drawGoldRule(g, 540, 1268, 210, "#d9b971");
  drawSerifTitle(g, meta.cta_subline, 540, 1318, 38, "#ff997a", 880, true);
  drawSerifTitle(
    g,
    `EPISODE ${String(meta.episode_num).padStart(2, "0")}  •  TALES OF THE NINE RINGS`,
    540,
    1395,
    24,
    "#d4c196",
    860,
    true
  );
  g.restore();
}

function drawMacroRingRestraintInsert(g: CanvasRenderingContext2D, f: number, f0: number) {
  const lf = f - f0;
  const pulse = 0.48 + 0.16 * Math.sin(lf * 0.22);
  drawPainterlySky(
    g,
    1080,
    1920,
    "#061013",
    "#0d2621",
    "#060910",
    `rgba(47, 201, 115, ${pulse.toFixed(2)})`,
    0.46
  );

  const zoom = 1.0 + 0.06 * clamp01(lf / 75);
  const tremor = lf % 12 < 3 ? Math.sin(lf * 1.9) * 3.5 : 0;

  g.save();
  g.translate(540 + tremor, 865);
  g.scale(zoom, zoom);

  // Dark indigo cloak sleeve cuff entering from bottom-left
  g.fillStyle = "#3a2c5e";
  g.strokeStyle = INK;
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(-420, 480);
  g.lineTo(-140, 180);
  g.lineTo(130, 320);
  g.lineTo(-120, 620);
  g.closePath();
  g.fill();
  g.stroke();

  // Gold embroidered cuff rim
  g.strokeStyle = "#d9c382";
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(-140, 180);
  g.lineTo(130, 320);
  g.stroke();

  // Stylized curled hand & ring finger restraining the ring's surge
  const palmGr = g.createLinearGradient(-120, -40, 160, 260);
  palmGr.addColorStop(0, "#f0cbb0");
  palmGr.addColorStop(1, "#c9987a");
  g.fillStyle = palmGr;
  g.strokeStyle = INK;
  g.lineWidth = 8;
  g.beginPath();
  g.ellipse(18, 130, 142, 118, -0.25, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Four gracefully curled fingers across top of hand
  const fingerOffsets: Array<[number, number, number, number]> = [
    [-95, -5, -0.18, 128],
    [-25, -45, -0.05, 148],
    [52, -32, 0.08, 142],
    [118, 16, 0.22, 118],
  ];
  for (const [fx, fy, rot, len] of fingerOffsets) {
    g.save();
    g.translate(fx, fy);
    g.rotate(rot);
    g.fillStyle = palmGr;
    g.beginPath();
    g.roundRect(-26, -len * 0.55, 52, len, 26);
    g.fill();
    g.stroke();
    g.restore();
  }

  // Sculpted Gold Filigree Ring worn prominently on raised finger
  g.save();
  g.translate(48, -14);
  g.rotate(0.08);
  g.fillStyle = "#e0ae46";
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(-40, -18, 80, 36, 12);
  g.fill();
  g.stroke();

  // Faceted Emerald Gem blazing intensely
  const gemHalo = g.createRadialGradient(0, -10, 6, 0, -10, 175);
  gemHalo.addColorStop(0, "rgba(215, 255, 232, 0.98)");
  gemHalo.addColorStop(0.32, "rgba(47, 201, 115, 0.68)");
  gemHalo.addColorStop(1, "rgba(47, 201, 115, 0)");
  g.fillStyle = gemHalo;
  g.beginPath();
  g.arc(0, -10, 175, 0, Math.PI * 2);
  g.fill();

  g.beginPath();
  g.moveTo(0, -56);
  g.lineTo(40, -12);
  g.lineTo(24, 24);
  g.lineTo(-24, 24);
  g.lineTo(-40, -12);
  g.closePath();
  g.fillStyle = "#3ef08e";
  g.fill();
  g.strokeStyle = "#f5d47a";
  g.lineWidth = 6;
  g.stroke();

  // Orbiting 2 active wish orbs + 1 spent ash slot
  const wishStates: Array<[number, boolean]> = [
    [-2.1, false],
    [0.0, true],
    [2.1, true],
  ];
  for (const [baseAng, active] of wishStates) {
    const ang = baseAng - Math.PI / 2 + lf * 0.032;
    const ox = Math.cos(ang) * 195;
    const oy = Math.sin(ang) * 155 - 24;
    if (active) {
      const og = g.createRadialGradient(ox, oy, 2, ox, oy, 48);
      og.addColorStop(0, "#ffffff");
      og.addColorStop(0.35, "#46f092");
      og.addColorStop(1, "rgba(47, 201, 115, 0)");
      g.fillStyle = og;
      g.beginPath();
      g.arc(ox, oy, 48, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#e3ffef";
      g.beginPath();
      g.arc(ox, oy, 12, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = "rgba(155, 130, 145, 0.45)";
      g.beginPath();
      g.arc(ox, oy, 9, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(255, 92, 120, 0.55)";
      g.lineWidth = 2.5;
      g.stroke();
    }
  }

  // Crackling emerald restraint arcs around knuckles
  for (let aIdx = 0; aIdx < 5; aIdx++) {
    const ang = aIdx * 1.25 + lf * 0.14;
    const r0 = 70;
    const r1 = 225 + 25 * Math.sin(lf * 0.3 + aIdx);
    g.strokeStyle = aIdx % 2 === 0 ? "#8effbf" : "#f5d47a";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    g.lineTo(Math.cos(ang + 0.18) * ((r0 + r1) * 0.5), Math.sin(ang + 0.18) * ((r0 + r1) * 0.5));
    g.lineTo(Math.cos(ang - 0.08) * r1, Math.sin(ang - 0.08) * r1);
    g.stroke();
  }
  g.restore();
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(110, 255, 180, ALPHA)", 34);
}

function drawMacroSpellMandalaInsert(g: CanvasRenderingContext2D, f: number, f0: number) {
  const lf = f - f0;
  const pop = springOut(lf / 12);
  drawPainterlySky(
    g,
    1080,
    1920,
    "#061216",
    "#0d2926",
    "#070a14",
    `rgba(56, 232, 148, ${(0.45 + 0.15 * Math.sin(lf * 0.18)).toFixed(2)})`,
    0.46
  );

  g.save();
  g.translate(540, 880);
  g.scale(0.84 + 0.22 * pop, 0.84 + 0.22 * pop);

  // Outer celestial rune ring (clockwise spin)
  g.save();
  g.rotate(lf * 0.028);
  g.strokeStyle = "rgba(245, 212, 122, 0.85)";
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, 390, 0, Math.PI * 2);
  g.stroke();

  g.setLineDash([24, 18]);
  g.strokeStyle = "rgba(120, 255, 190, 0.65)";
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, 0, 352, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const rx = Math.cos(a) * 390;
    const ry = Math.sin(a) * 390;
    g.save();
    g.translate(rx, ry);
    g.rotate(a + Math.PI / 2);
    g.fillStyle = i % 2 === 0 ? "#8effbf" : "#f5d47a";
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -24);
    g.lineTo(14, 0);
    g.lineTo(0, 24);
    g.lineTo(-14, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  g.restore();

  // Counter-rotating 8-point Golden-Emerald Geometric Frost Star
  g.save();
  g.rotate(-lf * 0.042);
  for (let sq = 0; sq < 2; sq++) {
    g.save();
    g.rotate((sq * Math.PI) / 4);
    g.strokeStyle = sq === 0 ? "#46f092" : "#f5d47a";
    g.lineWidth = 8;
    g.strokeRect(-205, -205, 410, 410);
    g.restore();
  }
  g.strokeStyle = "rgba(195, 244, 255, 0.82)";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 0, 210, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // Inner rapid frost crystal core
  g.save();
  g.rotate(lf * 0.065);
  const coreGlow = g.createRadialGradient(0, 0, 8, 0, 0, 210);
  coreGlow.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  coreGlow.addColorStop(0.28, "rgba(110, 255, 195, 0.78)");
  coreGlow.addColorStop(0.68, "rgba(245, 212, 122, 0.28)");
  coreGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = coreGlow;
  g.beginPath();
  g.arc(0, 0, 210, 0, Math.PI * 2);
  g.fill();

  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    g.strokeStyle = "#e6fff2";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
    g.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
    g.stroke();
  }
  g.restore();
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(130, 255, 200, ALPHA)", 36);
}

// Ep 5: Malik's obsidian staff cracks, snaps in two, and its crimson power drains away like smoke
function drawStaffSnapInsert(g: CanvasRenderingContext2D, f: number, f0: number) {
  const lf = f - f0;
  const crack = Math.max(0, Math.min(1, (lf - 8) / 10)); // crack glows in
  const snap = Math.max(0, Math.min(1, (lf - 20) / 14)); // halves fly apart
  const snapE = 1 - Math.pow(1 - snap, 3);
  const shake = lf >= 18 && lf < 30 ? Math.sin(lf * 3.1) * 16 * (1 - (lf - 18) / 12) : 0;
  drawPainterlySky(g, 1080, 1920, "#2a0c1c", "#2c2446", "#0c0a18", "rgba(255, 90, 120, 0.55)", 0.5);
  g.save();
  g.translate(540 + shake, 960);
  const orbLife = 1 - 0.85 * snapE;
  // crimson power smoke draining down out of the break
  for (let i = 0; i < 26; i++) {
    const t = ((lf * 0.9 + i * 7.3) % 60) / 60;
    if (snap <= 0 && i > 6) continue;
    const x = Math.sin(i * 12.9 + lf * 0.05) * (40 + 160 * t);
    const y = 40 + t * 620;
    const r = 30 + 70 * t;
    const al = (1 - t) * (0.18 + 0.32 * snapE);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255, 70, 110, ${al})`);
    gr.addColorStop(1, "rgba(60, 10, 30, 0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const half = (dir: number) => {
    g.save();
    g.translate(dir * snapE * 70, snapE * (dir < 0 ? -30 : 60));
    g.rotate(-0.45 + dir * snapE * 0.45);
    // staff shaft (obsidian with a highlight edge)
    const len = 400;
    const y0 = dir < 0 ? -len : 0;
    g.fillStyle = "#1a1424";
    g.fillRect(-42, y0, 84, len);
    g.fillStyle = "rgba(200, 180, 235, 0.55)";
    g.fillRect(-30, y0, 12, len);
    g.strokeStyle = "#2a2234";
    g.lineWidth = 6;
    g.strokeStyle = "#ff6a8e";
    g.strokeRect(-42, y0, 84, len);
    // rune bands
    for (let k = 1; k < 4; k++) {
      const yy = y0 + (len / 4) * k;
      g.fillStyle = `rgba(255, 70, 110, ${0.55 * orbLife})`;
      g.fillRect(-46, yy - 8, 92, 16);
    }
    if (dir < 0) {
      // crimson orb on the head of the staff
      const oy = -len - 90;
      const glow = g.createRadialGradient(0, oy, 4, 0, oy, 260);
      glow.addColorStop(0, `rgba(255, 220, 230, ${0.95 * orbLife})`);
      glow.addColorStop(0.3, `rgba(255, 60, 100, ${0.8 * orbLife})`);
      glow.addColorStop(1, "rgba(80, 0, 20, 0)");
      g.fillStyle = glow;
      g.beginPath();
      g.arc(0, oy, 260, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = snapE > 0.6 ? "#2a1820" : "#c22a4e";
      g.beginPath();
      g.arc(0, oy, 88, 0, Math.PI * 2);
      g.fill();
    }
    // jagged broken end
    if (snap > 0) {
      g.fillStyle = "#1a1424";
      g.beginPath();
      const ey = 0;
      g.moveTo(-42, ey);
      for (let j = 0; j <= 6; j++) g.lineTo(-42 + (84 * j) / 6, ey + (j % 2 ? -dir * 34 : dir * 8));
      g.lineTo(42, ey);
      g.fill();
    }
    g.restore();
  };
  half(-1);
  half(1);
  // the crack: glows white-hot, then bursts
  if (crack > 0 && snap < 1) {
    g.save();
    g.rotate(-0.45);
    g.strokeStyle = `rgba(255, 235, 240, ${crack * (1 - snap)})`;
    g.lineWidth = 10;
    g.shadowColor = "#ff3b6b";
    g.shadowBlur = 30;
    g.beginPath();
    g.moveTo(-48, -14);
    g.lineTo(-14, 10);
    g.lineTo(12, -12);
    g.lineTo(48, 12);
    g.stroke();
    g.restore();
  }
  if (lf >= 19 && lf < 34) {
    const k = (lf - 19) / 15;
    const fl = g.createRadialGradient(0, 0, 10, 0, 0, 120 + 520 * k);
    fl.addColorStop(0, `rgba(255, 250, 250, ${0.9 * (1 - k)})`);
    fl.addColorStop(0.4, `rgba(255, 80, 120, ${0.5 * (1 - k)})`);
    fl.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = fl;
    g.beginPath();
    g.arc(0, 0, 120 + 520 * k, 0, Math.PI * 2);
    g.fill();
    // splinters
    for (let i = 0; i < 14; i++) {
      const ang = i * 2.39 + 0.3;
      const d = 40 + 460 * k;
      g.fillStyle = `rgba(30, 20, 40, ${1 - k})`;
      g.save();
      g.translate(Math.cos(ang) * d, Math.sin(ang) * d);
      g.rotate(ang + lf * 0.3);
      g.fillRect(-24, -7, 48, 14);
      g.restore();
    }
  }
  g.restore();
  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(255, 120, 150, ALPHA)", 30);
}

function drawMacroClashImpactInsert(g: CanvasRenderingContext2D, f: number, f0: number) {
  const lf = f - f0;
  const shakeX = Math.sin(lf * 2.5) * 14 * Math.exp(-lf * 0.05);
  const shakeY = Math.cos(lf * 2.1) * 12 * Math.exp(-lf * 0.05);
  const shockR = 120 + lf * 9.5;

  drawPainterlySky(
    g,
    1080,
    1920,
    "#180812",
    "#161c2e",
    "#070910",
    "rgba(255, 110, 130, 0.45)",
    0.46
  );

  g.save();
  g.translate(540 + shakeX, 880 + shakeY);

  // Emerald Mandala Shield Arc on left-center defending
  g.save();
  g.translate(-90, 35);
  g.rotate(lf * 0.035);
  g.strokeStyle = "#3ef08e";
  g.lineWidth = 14;
  g.beginPath();
  g.arc(0, 0, 290, -1.1, 1.1);
  g.stroke();
  g.strokeStyle = "#f5d47a";
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, 0, 255, -1.25, 1.25);
  g.stroke();
  g.restore();

  // Jagged Crimson Obsidian Lightning bolts slamming from top-right into barrier center!
  for (let b = 0; b < 4; b++) {
    const jitter = Math.sin(lf * 1.9 + b * 2.3) * 28;
    const pts: Array<[number, number]> = [
      [540, -680 + b * 110],
      [340 + jitter * 0.6, -420 + b * 85],
      [210 - jitter, -190 + b * 45],
      [110 + jitter * 0.5, -55 + b * 20],
      [15, 0],
    ];
    g.strokeStyle = "#1c0510";
    g.lineWidth = 34;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.stroke();

    g.strokeStyle = "#ff3b6b";
    g.lineWidth = 17;
    g.stroke();

    g.strokeStyle = "#ffe6ee";
    g.lineWidth = 6;
    g.stroke();
  }

  // Blinding collision starburst & expanding shockwave rings
  const flash = g.createRadialGradient(15, 0, 10, 15, 0, 280);
  flash.addColorStop(0, "rgba(255, 255, 245, 0.98)");
  flash.addColorStop(0.26, "rgba(130, 255, 195, 0.85)");
  flash.addColorStop(0.55, "rgba(255, 85, 125, 0.45)");
  flash.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = flash;
  g.beginPath();
  g.arc(15, 0, 280, 0, Math.PI * 2);
  g.fill();

  for (let rIdx = 0; rIdx < 2; rIdx++) {
    const rr = ((shockR + rIdx * 160) % 520) + 60;
    const ra = clamp01(1 - rr / 580) * 0.85;
    g.strokeStyle = rIdx === 0 ? `rgba(142, 255, 191, ${ra.toFixed(2)})` : `rgba(255, 110, 145, ${ra.toFixed(2)})`;
    g.lineWidth = 8;
    g.beginPath();
    g.arc(15, 0, rr, 0, Math.PI * 2);
    g.stroke();
  }

  // Shattering crimson/gold shard fragments flying outward
  for (let sIdx = 0; sIdx < 14; sIdx++) {
    const ang = (sIdx * Math.PI * 2) / 14 + 0.25;
    const dist = 70 + ((lf * 13 + sIdx * 38) % 440);
    const sx = 15 + Math.cos(ang) * dist;
    const sy = Math.sin(ang) * dist;
    g.save();
    g.translate(sx, sy);
    g.rotate(ang + lf * 0.12);
    g.fillStyle = sIdx % 3 === 0 ? "#8effbf" : sIdx % 3 === 1 ? "#ff4a6e" : "#f5d47a";
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(12, 6);
    g.lineTo(-10, 12);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  g.restore();

  drawVignetteAndParticles(g, 1080, 1920, lf, "rgba(255, 180, 130, ALPHA)", 32);
}

export const InsertOverlay: React.FC<{ shot: ShotDef }> = ({ shot }) => {
  const f = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const kind: InsertKind = shot.insert;
  const meta = getRuntimeBundle().meta;

  useLayoutEffect(() => {
    if (!kind) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, 1080, 1920);

    const insTitle = meta.episode_num === 1 ? undefined : shot.insertTitle;
    const insSub = meta.episode_num === 1 ? undefined : shot.insertSub;

    switch (kind) {
      case "emerald_ring":
        drawEmeraldRingInsert(g, f, shot.a, insTitle, insSub);
        break;
      case "obsidian_blade":
        drawObsidianBladeInsert(g, f, shot.a, insTitle, insSub);
        break;
      case "burned_grimoire":
        drawBurnedGrimoireInsert(g, f, shot.a, insTitle, insSub);
        break;
      case "sigil_wheel":
        drawSigilWheelInsert(g, f, shot.a, 1, insTitle, insSub);
        break;
      case "nine_rings_codex":
        drawNineRingsCodexInsert(g, f, shot.a, insTitle, insSub);
        break;
      case "caged_sovereign":
        drawCagedSovereignInsert(g, f, shot.a, insTitle, insSub);
        break;
      case "macro_ring_restraint":
        drawMacroRingRestraintInsert(g, f, shot.a);
        break;
      case "macro_spell_mandala":
        drawMacroSpellMandalaInsert(g, f, shot.a);
        break;
      case "macro_clash_impact":
        drawMacroClashImpactInsert(g, f, shot.a);
        break;
      case "staff_snap":
        drawStaffSnapInsert(g, f, shot.a);
        break;
      case "cta_endcard":
        drawCtaEndcard(g, f, shot.a, meta);
        break;
    }
  }, [f, kind, shot.a, shot.insertTitle, shot.insertSub, meta]);

  if (!kind) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{ width: 1080, height: 1920 }} />
    </AbsoluteFill>
  );
};
