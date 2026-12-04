// Custom Kounkan+ Dark-Fantasy Character Rig & Prop Library for "Tales of the Nine Rings"
// Expressive silent acting, 3/4 silhouette perspective, cloth wind motion, and strict Stop-5 planted feet.
import {
  Pen,
  INK,
  mul,
  shade,
  mix,
  blobPts,
  headBlob,
  thickAngle,
  Blob,
} from "../../templates/bridge/toon";

export { Pen, INK, mul, shade, mix };

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const MOUTH_BG = "#4a1723";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.94, 0.84, 0.80];
const SH_CLOTH: C3 = [0.66, 0.66, 0.74];

const rad = (d: number) => (d * Math.PI) / 180;

const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = 1 - t;
    out.push([
      s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
      s * s * a[1] + 2 * s * t * c[1] + t * t * b[1],
    ]);
  }
  return out;
};

const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  p.poly(
    [
      [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2],
      [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2],
      [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2],
      [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2],
    ],
    col,
    0
  );
  p.dot(a[0], a[1], wa / 2, col);
  p.dot(b[0], b[1], wb / 2, col);
};

export type CharacterId =
  | "zayna"
  | "taranom"
  | "shabnam"
  | "rasha"
  | "shiraz"
  | "mayar"
  | "qamara"
  | "sada"
  | "khitam"
  | "mirzam"
  | "ghazala"
  | "nayla"
  | "samawi"
  | "malik";

export type Viseme = "rest" | "mbp" | "fv" | "o" | "u" | "wq" | "e" | "ai";
export type CharacterExpr =
  | "fierce"
  | "calm"
  | "gentle"
  | "smirk"
  | "shock"
  | "stern"
  | "sorrow"
  | "resolve"
  | "mystic"
  | "serene"
  | "ominous";

export type CharacterPose =
  | "stand_cloak"
  | "stand_ring"
  | "stand_beads"
  | "stand_command"
  | "stand_staff"
  | "stand_flute"
  | "stand_shock"
  | "walk_stride"
  | "kneel_chains"
  | "cast_hearth"
  | "warm_gaze"
  | "stand_shepherd"
  | "betray_shed"
  | "betray_lunge"
  | "cliff_stumble"
  | "cliff_fall"
  | "kneel_snow"
  | "chest_magic"
  | "raise_emerald_ring"
  | "ember_wrath"
  | "throne_calm"
  | "duel_cast_emerald"
  | "duel_cast_crimson"
  | "shield_parry"
  | "kneel_defeated"
  | "cliff_overlook_back";

export interface DrawCharOpts {
  id: CharacterId;
  expr: CharacterExpr;
  pose: CharacterPose;
  viseme?: Viseme;
  speaking?: boolean;
  look?: number;
  blink?: number;
  facing?: -1 | 0 | 1;
  light?: number;
  headTilt?: number;
  gesturePhase?: number;
  ringColor?: string;
  wishesLeft?: number;
  backView?: boolean;
  rivalStyle?: "emerald_foe" | "obsidian_foe";
}

export interface CharPalette {
  skin: string;
  cloak: string;
  accent: string;
  hair: string;
  iris: string;
  boots: string;
  seed: number;
  hooded?: boolean;
  veilLower?: boolean;
  joinedBrow?: boolean;
  whiteLock?: boolean;
  eyePatch?: boolean;
  horns?: boolean;
  barefoot?: boolean;
  glyphHalo?: boolean;
  starBrand?: boolean;
  crimsonHair?: boolean;
  stout?: boolean;
}

export const CHAR_PALETTES: Record<CharacterId, CharPalette> = {
  zayna: {
    skin: "#e8be9e", cloak: "#4b3b75", accent: "#d9c382", hair: "#1f1b24", iris: "#2fc973",
    boots: "#281c2e", seed: 11, hooded: true,
  },
  taranom: {
    skin: "#f0c8a8", cloak: "#2f6f75", accent: "#9e2f3d", hair: "#251c1a", iris: "#4a3222",
    boots: "#332220", seed: 17, joinedBrow: true,
  },
  shabnam: {
    skin: "#e5ba96", cloak: "#2b7a4b", accent: "#a8e6b8", hair: "#1b1a20", iris: "#2f4f3e",
    boots: "#e5ba96", seed: 23, barefoot: true,
  },
  rasha: {
    skin: "#dba982", cloak: "#3b2535", accent: "#c98a32", hair: "#20171e", iris: "#5e3d24",
    boots: "#2d1d24", seed: 29,
  },
  shiraz: {
    skin: "#f2d2bc", cloak: "#4b644a", accent: "#eef2f7", hair: "#1b1d26", iris: "#7aa8c7",
    boots: "#293329", seed: 31, whiteLock: true,
  },
  mayar: {
    skin: "#dfb28b", cloak: "#262a3d", accent: "#e8b84b", hair: "#1b1d26", iris: "#805a28",
    boots: "#222434", seed: 37, glyphHalo: true,
  },
  qamara: {
    skin: "#d6a47e", cloak: "#16151c", accent: "#d4af37", hair: "#9aa0ab", iris: "#c42b3c",
    boots: "#16151c", seed: 41, hooded: true,
  },
  sada: {
    skin: "#e8c09c", cloak: "#513b6e", accent: "#d8dde6", hair: "#211c28", iris: "#644496",
    boots: "#2a2038", seed: 47, veilLower: true,
  },
  khitam: {
    skin: "#dec0a6", cloak: "#6c707a", accent: "#7af0ff", hair: "#2a2b32", iris: "#5cd4e6",
    boots: "#383b42", seed: 53, eyePatch: true,
  },
  mirzam: {
    skin: "#e3b490", cloak: "#61212a", accent: "#b83232", hair: "#b83232", iris: "#a83a3a",
    boots: "#38181d", seed: 59, crimsonHair: true,
  },
  ghazala: {
    skin: "#ebd1b7", cloak: "#ebe3d2", accent: "#c98842", hair: "#5c422c", iris: "#c98842",
    boots: "#4a3420", seed: 61, stout: true, starBrand: true,
  },
  nayla: {
    skin: "#f0cba8", cloak: "#b5723c", accent: "#386fa4", hair: "#36251c", iris: "#386fa4",
    boots: "#473022", seed: 67,
  },
  samawi: {
    skin: "#2868c7", cloak: "#1c386e", accent: "#7ab8ff", hair: "#162447", iris: "#b8f2ff",
    boots: "#162447", seed: 71, stout: true, horns: true,
  },
  malik: {
    skin: "#cfa88a", cloak: "#362d47", accent: "#c93e52", hair: "#3a3842", iris: "#e0485a",
    boots: "#1c1a20", seed: 79, hooded: true, stout: true,
  },
};

function drawEye(
  p: Pen,
  mode: "normal" | "squint" | "shock" | "blink" | "half" | "glow" | "sorrow" | "gentle",
  cx: number,
  cy: number,
  u: number,
  side: number,
  look: number,
  irisCol: string,
  skin: string,
  scaleX = 1.0
) {
  const lx = cx + look * 3.0 * u;
  const lw = 3.6 * u;

  if (mode === "blink") {
    p.arc(cx, cy + 2 * u, 9.5 * u * scaleX, 4 * u, 195, 345, lw);
    return;
  }
  if (mode === "shock") {
    p.ell(cx, cy, 12.8 * u * scaleX, 14 * u, WHITE, 3.0 * u);
    p.ell(lx, cy + 0.5 * u, 5.4 * u * scaleX, 6 * u, irisCol, 0);
    p.dot(lx - side * 0.6 * u, cy + 0.5 * u, 2.9 * u, INK);
    p.dot(lx - 2 * u, cy - 2.4 * u, 1.8 * u, WHITE);
    return;
  }

  const rx = 10.2 * u * scaleX;
  const ry = mode === "squint" ? 8.2 * u : mode === "gentle" ? 10.2 * u : 11.2 * u;
  p.ell(cx, cy, rx, ry, mode === "glow" ? "#d9f4ff" : WHITE, 2.6 * u);
  p.ell(lx, cy + 0.6 * u, 6.0 * u * scaleX, 6.7 * u, irisCol, 0);
  p.dot(lx, cy + 0.8 * u, 3.1 * u, INK);
  p.dot(lx - 2.0 * u, cy - 2.0 * u, 2.0 * u, WHITE);

  if (mode === "half" || mode === "squint" || mode === "sorrow" || mode === "gentle") {
    const lidY = mode === "half" || mode === "sorrow" ? cy - 0.5 * u : mode === "gentle" ? cy - 3.0 * u : cy - 2.5 * u;
    p.clip(
      [
        [cx - rx - 3 * u, cy - ry - 4 * u],
        [cx + rx + 3 * u, cy - ry - 4 * u],
        [cx + rx + 3 * u, lidY],
        [cx - rx - 3 * u, lidY],
      ],
      () => p.ell(cx, cy, rx + 2 * u, ry + 2 * u, skin, 0)
    );
    p.stroke([[cx - rx - 1 * u, lidY], [cx + rx + 1 * u, lidY]], 2.9 * u);
  }
  p.arc(cx, cy, rx, ry, 195, 345, 3.3 * u);

  // Sorrowful tear glistening at lower lid
  if (mode === "sorrow") {
    p.ell(cx + side * 4.5 * u, cy + ry + 3.5 * u, 2.6 * u, 3.8 * u, "#bfe6ff", 1.4 * u);
    p.dot(cx + side * 4.2 * u, cy + ry + 2.5 * u, 1.1 * u, WHITE);
  }
}

function drawMouth(
  p: Pen,
  expr: CharacterExpr,
  viseme: Viseme,
  speaking: boolean,
  mx: number,
  my: number,
  u: number
) {
  const lw = 3.6 * u;
  if (speaking && viseme !== "rest") {
    switch (viseme) {
      case "mbp":
        p.stroke([[mx - 9 * u, my], [mx + 9 * u, my]], 4.2 * u);
        return;
      case "fv":
        p.poly(
          [
            [mx - 8 * u, my - 3 * u],
            [mx + 8 * u, my - 3 * u],
            [mx + 7 * u, my + 3 * u],
            [mx - 7 * u, my + 3 * u],
          ],
          WHITE,
          2.6 * u
        );
        p.arc(mx, my + 3.5 * u, 8.5 * u, 3 * u, 10, 170, 3.2 * u);
        return;
      case "o":
        p.ell(mx, my + 1 * u, 6.8 * u, 9.5 * u, MOUTH_BG, 3.2 * u);
        p.ell(mx, my + 5 * u, 3.5 * u, 2.5 * u, TONGUE, 0);
        return;
      case "u":
      case "wq":
        p.ell(mx, my + 1 * u, 4.8 * u, 5.8 * u, MOUTH_BG, 3.2 * u);
        return;
      case "e":
        p.poly(
          [
            [mx - 11.5 * u, my - 3.5 * u],
            [mx + 11.5 * u, my - 3.5 * u],
            [mx + 10 * u, my + 3.8 * u],
            [mx - 10 * u, my + 3.8 * u],
          ],
          WHITE,
          2.8 * u
        );
        return;
      case "ai":
      default:
        p.ell(mx, my - 1 * u, 12.2 * u, 9.0 * u, MOUTH_BG, 0, 0, 180);
        p.clip(
          [
            [mx - 13 * u, my - 1 * u],
            [mx + 13 * u, my - 1 * u],
            [mx + 13 * u, my + 3.2 * u],
            [mx - 13 * u, my + 3.2 * u],
          ],
          () => p.ell(mx, my - 1 * u, 12.2 * u, 9.0 * u, WHITE, 0, 0, 180)
        );
        p.ell(mx, my + 4.5 * u, 5.5 * u, 3 * u, TONGUE, 0);
        p.ell(mx, my - 1 * u, 12.2 * u, 9.0 * u, null, 3.0 * u, 0, 180);
        return;
    }
  }

  switch (expr) {
    case "gentle":
      p.arc(mx, my - 2.5 * u, 9.0 * u, 4.5 * u, 20, 160, lw);
      break;
    case "smirk":
      p.arc(mx + 2 * u, my - 2.5 * u, 10 * u, 4.8 * u, 10, 155, lw);
      break;
    case "shock":
      p.ell(mx, my + 2.5 * u, 7.2 * u, 8.6 * u, MOUTH_BG, 3.0 * u);
      break;
    case "fierce":
    case "stern":
      p.stroke([[mx - 8.5 * u, my + 1.5 * u], [mx, my - 0.8 * u], [mx + 8.5 * u, my + 1.5 * u]], lw);
      break;
    case "sorrow":
      p.arc(mx, my + 5.0 * u, 8.5 * u, 4.2 * u, 200, 340, lw);
      break;
    case "resolve":
      p.stroke([[mx - 8.0 * u, my + 0.4 * u], [mx + 8.0 * u, my - 0.6 * u]], lw);
      break;
    case "mystic":
      p.ell(mx, my + 1.0 * u, 4.6 * u, 3.2 * u, MOUTH_BG, 2.3 * u);
      break;
    case "serene":
      p.arc(mx, my - 1.2 * u, 7.2 * u, 2.2 * u, 15, 165, lw * 0.9);
      break;
    case "ominous":
      p.stroke(
        [
          [mx - 8.5 * u, my + 2.0 * u],
          [mx - 1.0 * u, my - 0.2 * u],
          [mx + 8.5 * u, my - 2.4 * u],
        ],
        lw * 0.95
      );
      break;
    default:
      p.arc(mx, my - 1.5 * u, 7.5 * u, 2.5 * u, 15, 165, lw * 0.92);
      break;
  }
}

function drawRingAura(
  p: Pen,
  cx: number,
  cy: number,
  u: number,
  col: string,
  phase: number,
  wishesLeft = 3
) {
  const r = (22 + Math.sin(phase * Math.PI * 2) * 3.5) * u;
  const g = p.g;
  const gr = g.createRadialGradient(cx, cy, 2 * u, cx, cy, r * 1.6);
  gr.addColorStop(0, "#ffffff");
  gr.addColorStop(0.32, col);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(cx, cy, r * 1.6, 0, Math.PI * 2);
  g.fill();
  p.ell(cx, cy, 8.2 * u, 8.2 * u, col, 2.8 * u);
  p.dot(cx - 2 * u, cy - 2 * u, 2.4 * u, WHITE);

  // Orbiting wish orbs (showing remaining wishes clearly!)
  for (let i = 0; i < 3; i++) {
    const ang = phase * Math.PI * 2 + (i * Math.PI * 2) / 3;
    const ox = cx + Math.cos(ang) * 18 * u;
    const oy = cy + Math.sin(ang) * 15 * u;
    if (i < wishesLeft) {
      p.dot(ox, oy, 4.2 * u, "#8effbf");
      p.dot(ox, oy, 2.1 * u, WHITE);
    } else {
      p.dot(ox, oy, 2.8 * u, "rgba(130, 125, 140, 0.55)");
    }
  }
}

function drawHearthOrb(p: Pen, cx: number, cy: number, u: number, phase: number) {
  const r = (20 + Math.sin(phase * Math.PI * 2) * 3) * u;
  const g = p.g;
  const gr = g.createRadialGradient(cx, cy, 2 * u, cx, cy, r * 1.5);
  gr.addColorStop(0, "#fff5cc");
  gr.addColorStop(0.35, "#ffba4d");
  gr.addColorStop(0.7, "#8264d4");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
  g.fill();
  for (let k = 0; k < 4; k++) {
    const a = phase * Math.PI * 2 + (k * Math.PI) / 2;
    p.dot(cx + Math.cos(a) * 13 * u, cy + Math.sin(a) * 10 * u, 3.0 * u, "#ffdf85");
  }
}

function drawPrayerBeads(p: Pen, cx: number, cy: number, u: number) {
  for (let i = 0; i < 7; i++) {
    const a = rad(-40 + i * 32);
    const bx = cx + Math.cos(a) * 14 * u;
    const by = cy + 12 * u + Math.sin(a) * 14 * u;
    p.dot(bx, by, 4.4 * u, INK);
    p.dot(bx, by, 3.1 * u, "#8f5932");
  }
}

export function drawCharacter(p: Pen, opts: DrawCharOpts) {
  const {
    id,
    expr,
    pose,
    viseme = "rest",
    speaking = false,
    look = 0,
    blink = 0,
    facing = 0,
    light = rad(-120),
    headTilt = 0,
    gesturePhase = 0,
    ringColor = "#2fc973",
    wishesLeft = 3,
    backView = false,
    rivalStyle,
  } = opts;

  const basePal = CHAR_PALETTES[id];
  // Shepherd disguise override for Malik in Act I / pre-betrayal ridge, or anonymous mountain rival mages in Act V
  const isShepherdDisguise = id === "malik" && pose === "stand_shepherd";
  const isShedding = id === "malik" && pose === "betray_shed";
  const pal: CharPalette = rivalStyle
    ? {
        ...basePal,
        skin: rivalStyle === "emerald_foe" ? "#dcb796" : "#caa283",
        cloak: rivalStyle === "emerald_foe" ? "#263d4a" : "#3a2433",
        accent: rivalStyle === "emerald_foe" ? "#7ea4b8" : "#b87a4a",
        hair: rivalStyle === "emerald_foe" ? "#4b4d57" : "#241d26",
        iris: rivalStyle === "emerald_foe" ? "#8cb4c9" : "#a85c42",
        hooded: true,
        seed: rivalStyle === "emerald_foe" ? 91 : 97,
      }
    : isShepherdDisguise
    ? {
        ...basePal,
        cloak: "#73563e",
        accent: "#b59a74",
        iris: "#4d3e32",
        boots: "#3d2a1c",
        hooded: false,
      }
    : basePal;

  const isKneeling =
    pose === "kneel_chains" ||
    pose === "kneel_snow" ||
    pose === "chest_magic" ||
    pose === "kneel_defeated";
  const isSeated = pose === "throne_calm";
  const isFalling = pose === "cliff_fall";
  const headA = pal.stout ? 116 : 112;
  const H: Blob = {
    ...headBlob(pal.seed, headA, facing),
    rot: rad(headTilt),
    noise: 0.006,
  };
  const W = 2 * H.a;
  const HH = 2 * H.b;
  const u = W / 100;
  const thick = thickAngle(light);
  const ow = 5.4 * u;

  const sole = 975;
  const torsoH = 1.15 * HH;
  const torsoBot =
    pose === "kneel_defeated"
      ? 796
      : pose === "kneel_snow"
      ? 782
      : pose === "chest_magic"
      ? 752
      : isSeated
      ? 726
      : isKneeling
      ? 730
      : isFalling
      ? 610
      : 650;
  const hipY = torsoBot - 0.12 * HH;
  const chin = torsoBot - torsoH;
  const hc = chin - H.b;

  // Dynamic body lean for expressive silent acting (rotates upper body about hipY)
  const dirSign = facing === 0 ? 1 : facing;
  const bodyLeanDeg =
    pose === "betray_lunge"
      ? 12 * dirSign
      : pose === "duel_cast_crimson"
      ? 12 * dirSign
      : pose === "duel_cast_emerald"
      ? 9 * dirSign
      : pose === "shield_parry"
      ? -6 * dirSign
      : pose === "kneel_defeated"
      ? 11 * dirSign
      : pose === "cliff_stumble"
      ? -13 * dirSign
      : pose === "kneel_snow"
      ? 9 * dirSign
      : pose === "chest_magic"
      ? 7 * dirSign
      : pose === "cliff_fall"
      ? -18
      : pose === "ember_wrath"
      ? -4 * dirSign
      : 0;

  // ---- 1. Legs & Footwear (STRICT Stop 5: ZERO movement in stand/kneel modes!) ----
  p.rot = null;
  const legCol = mix(pal.cloak, INK, 0.48);
  const legW = (pal.stout ? 6.6 : 5.8) * u;
  const footW = 8.0 * u;

  if (isFalling) {
    // Airborne dynamic tumbling pose (bent knees + billowing limbs, not a rigid board)
    const kick = Math.sin(gesturePhase * Math.PI * 3) * 14 * u;
    const legs: [P2, P2, P2][] = [
      [[300 - 14 * u, hipY], [300 - 46 * u, hipY + 26 * u + kick * 0.5], [300 - 68 * u, hipY + 52 * u + kick]],
      [[300 + 14 * u, hipY], [300 + 44 * u, hipY + 34 * u - kick * 0.5], [300 + 58 * u, hipY + 14 * u - kick]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      p.stroke([f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 6) * u]], footW, pal.boots);
    });
  } else if (pose === "kneel_snow") {
    // Grounded snow-draped kneel: folded cloak drapes onto snow drift with zero stubby sticking-out boots
    p.poly(
      [
        [300 - 52 * u, sole - 2 * u],
        [300 - 34 * u, sole - 20 * u],
        [300 + 36 * u, sole - 20 * u],
        [300 + 54 * u, sole - 2 * u],
      ],
      "#8ca6c9",
      ow * 0.6
    );
  } else if (isSeated) {
    // Regal seated throne legs: bent knees descending cleanly onto stone dais step
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 14 * u, hipY + 8 * u];
      const k: P2 = [300 + side * 22 * u, sole - 52 * u];
      const f: P2 = [300 + side * 20 * u, sole - 6 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      p.stroke([[f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1]]], footW + 3, INK);
      p.stroke([[f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1]]], footW, pal.boots);
    }
  } else if (isKneeling) {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 16 * u, hipY];
      const k: P2 = [300 + side * 24 * u, sole - 24 * u];
      const f: P2 = [300 + side * 34 * u, sole - 6 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      p.stroke([[f[0], f[1]], [f[0] + side * 12 * u, f[1]]], footW + 3, INK);
      p.stroke([[f[0], f[1]], [f[0] + side * 12 * u, f[1]]], footW, pal.boots);
    }
  } else {
    const walkSwing = pose === "walk_stride" ? Math.sin(gesturePhase * Math.PI * 2) * 20 * u : 0;
    const stanceSpread = pose === "ember_wrath" || pose === "betray_lunge" ? 21 : 17;
    for (const [side, dir] of [[-1, 1], [1, -1]] as const) {
      const hx = 300 + side * 15 * u;
      const fx = 300 + side * stanceSpread * u + dir * walkSwing;
      const fy =
        pose === "walk_stride"
          ? sole - 6 * u - Math.max(0, dir * Math.sin(gesturePhase * Math.PI * 2)) * 12 * u
          : sole - 6 * u;
      p.stroke([[hx, hipY], [(hx + fx) / 2, (hipY + fy) / 2], [fx, fy]], legW, legCol);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy]], footW + 3, INK);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy]], footW, pal.boots);
    }
  }

  // ---- 2. Flowing Robe / Cloak Torso (animated wind sway!) ----
  p.rot = bodyLeanDeg ? [rad(bodyLeanDeg), 300, hipY] : null;
  const tcx = 300 + 3.5 * u * facing;
  const tw = (pal.stout ? 0.92 : 0.78) * W * 0.5;
  const T: Blob = {
    a: tw,
    b: 0.5 * (torsoBot - (chin - 0.16 * HH)),
    nTop: 2.0,
    nBot: 2.8,
    egg: 0.22,
    asym: 0.05 * facing,
    rot: 0,
    noise: 0.005,
    seed: pal.seed + 5,
  };
  const tcy = torsoBot - T.b;
  const tp = blobPts(tcx, tcy, T);

  const windWave =
    (pose === "ember_wrath" ||
    pose === "cliff_stumble" ||
    pose === "cliff_fall" ||
    pose === "betray_lunge" ||
    pose === "betray_shed" ||
    pose === "duel_cast_emerald" ||
    pose === "duel_cast_crimson" ||
    pose === "cliff_overlook_back"
      ? 16
      : 6) *
    u *
    Math.sin(gesturePhase * Math.PI * 2);

  // Back cloak cape silhouette with wind flutter
  const capeBot =
    pose === "kneel_snow" || pose === "kneel_defeated"
      ? sole - 12 * u
      : sole - (isKneeling || isSeated ? 24 : 36) * u;
  const capePts: P2[] = [
    [tcx - tw * 0.95, chin + 0.05 * HH],
    [tcx + tw * 0.95, chin + 0.05 * HH],
    [tcx + tw * (1.42 + (pose === "ember_wrath" || isFalling ? 0.34 : 0.0)) + windWave, capeBot],
    [tcx - tw * (1.42 + (pose === "ember_wrath" || isFalling ? 0.34 : 0.0)) + windWave * 0.7, capeBot],
  ];
  p.poly(capePts, shade(pal.cloak, 0.74), ow * 0.85);

  // Shedding humble brown shepherd mantle flying away dynamically behind his shoulder
  if (isShedding) {
    const flyOff = Math.sin(gesturePhase * Math.PI) * 28 * u;
    p.poly(
      curve(
        [tcx + tw * 0.65, chin + 0.14 * HH],
        [tcx + tw * 1.35 + flyOff * 0.4, chin + 0.06 * HH],
        [tcx + tw * 1.95 + flyOff, capeBot * 0.68 + windWave]
      ).concat([
        [tcx + tw * 1.48 + flyOff * 0.6, capeBot * 0.86],
        [tcx + tw * 0.75, chin + 0.56 * HH],
      ]),
      "#7d5b3e",
      ow * 0.80
    );
  }

  // Arms
  const armCol = mix(pal.cloak, INK, 0.28);
  const sh = (s: number): P2 => [tcx + s * 0.86 * T.a, chin + 0.14 * HH];
  type ArmDef = {
    pts: [P2, P2, P2];
    front: boolean;
    prop?: "ring" | "beads" | "staff" | "crook" | "flute" | "blade" | "hearth" | "wishes";
  };
  const arms: ArmDef[] = [];

  if (pose === "cast_hearth") {
    const bob = Math.sin(gesturePhase * Math.PI * 2) * 4 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.15 * T.a, chin + 0.38 * HH], [tcx - 18 * u, chin + 0.36 * HH + bob]], front: true });
    arms.push({
      pts: [sh(1), [tcx + 1.15 * T.a, chin + 0.38 * HH], [tcx + 18 * u, chin + 0.36 * HH - bob]],
      front: true,
      prop: "hearth",
    });
  } else if (pose === "warm_gaze") {
    arms.push({ pts: [sh(-1), [tcx - 1.05 * T.a, chin + 0.52 * HH], [tcx - 10 * u, chin + 0.48 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.08 * T.a, chin + 0.54 * HH], [tcx + 0.96 * T.a, chin + 0.84 * HH]], front: false });
  } else if (pose === "stand_shepherd") {
    arms.push({ pts: [sh(-1), [tcx - 1.08 * T.a, chin + 0.52 * HH], [tcx - 0.9 * T.a, chin + 0.84 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.16 * T.a, chin + 0.46 * HH], [tcx + 1.14 * T.a, chin + 0.28 * HH]], front: true, prop: "crook" });
  } else if (pose === "betray_shed") {
    arms.push({ pts: [sh(-1), [tcx - 1.24 * T.a, chin + 0.28 * HH], [tcx - 1.42 * T.a, chin + 0.44 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.22 * T.a, chin + 0.18 * HH], [tcx + 1.18 * T.a, chin - 0.02 * HH]], front: true, prop: "blade" });
  } else if (pose === "betray_lunge") {
    const fDir = dirSign;
    const thrust = Math.sin(gesturePhase * Math.PI) * 14 * u;
    arms.push({ pts: [sh(-fDir), [tcx - fDir * 1.25 * T.a, chin + 0.35 * HH], [tcx - fDir * 1.38 * T.a, chin + 0.58 * HH]], front: false });
    arms.push({ pts: [sh(fDir), [tcx + fDir * 1.35 * T.a, chin + 0.24 * HH], [tcx + fDir * 1.68 * T.a + fDir * thrust, chin + 0.12 * HH]], front: true, prop: "blade" });
  } else if (pose === "cliff_stumble" || pose === "cliff_fall") {
    const upLift = pose === "cliff_fall" ? -0.35 : -0.10;
    arms.push({ pts: [sh(-1), [tcx - 1.30 * T.a, chin + (0.18 + upLift) * HH], [tcx - 1.48 * T.a, chin + (0.04 + upLift) * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.30 * T.a, chin + (0.18 + upLift) * HH], [tcx + 1.48 * T.a, chin + (0.04 + upLift) * HH]], front: true });
  } else if (pose === "kneel_snow") {
    const shiver = Math.sin(gesturePhase * Math.PI * 6) * 2.5 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.05 * T.a, chin + 0.46 * HH], [tcx - 8 * u + shiver, chin + 0.42 * HH]], front: true, prop: "beads" });
    arms.push({ pts: [sh(1), [tcx + 1.12 * T.a, chin + 0.62 * HH], [tcx + 0.95 * T.a, torsoBot + 8 * u]], front: true });
  } else if (pose === "chest_magic") {
    arms.push({ pts: [sh(-1), [tcx - 1.10 * T.a, chin + 0.48 * HH], [tcx - 24 * u, torsoBot - 10 * u]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.10 * T.a, chin + 0.48 * HH], [tcx + 24 * u, torsoBot - 10 * u]], front: true });
  } else if (pose === "throne_calm") {
    const bob = Math.sin(gesturePhase * Math.PI * 2) * 2.5 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.15 * T.a, chin + 0.42 * HH], [tcx - 1.24 * T.a, chin + 0.66 * HH]], front: true });
    arms.push({
      pts: [sh(1), [tcx + 1.18 * T.a, chin + 0.34 * HH], [tcx + 1.32 * T.a, chin + 0.14 * HH + bob]],
      front: true,
      prop: "wishes",
    });
  } else if (pose === "duel_cast_emerald") {
    const fDir = dirSign;
    const pulse = Math.sin(gesturePhase * Math.PI * 2) * 4 * u;
    arms.push({ pts: [sh(-fDir), [tcx - fDir * 1.15 * T.a, chin + 0.44 * HH], [tcx - fDir * 1.34 * T.a, chin + 0.66 * HH]], front: false });
    arms.push({
      pts: [sh(fDir), [tcx + fDir * 1.26 * T.a, chin + 0.24 * HH], [tcx + fDir * 1.62 * T.a + fDir * pulse, chin + 0.16 * HH]],
      front: true,
      prop: "wishes",
    });
  } else if (pose === "duel_cast_crimson") {
    const fDir = dirSign;
    const thrust = Math.sin(gesturePhase * Math.PI * 2) * 5 * u;
    arms.push({ pts: [sh(-fDir), [tcx - fDir * 1.18 * T.a, chin + 0.36 * HH], [tcx - fDir * 1.38 * T.a, chin + 0.56 * HH]], front: false });
    arms.push({
      pts: [sh(fDir), [tcx + fDir * 1.28 * T.a, chin + 0.24 * HH], [tcx + fDir * 1.54 * T.a + fDir * thrust, chin + 0.12 * HH]],
      front: true,
      prop: "staff",
    });
  } else if (pose === "shield_parry") {
    const brace = Math.sin(gesturePhase * Math.PI * 2) * 3 * u;
    arms.push({ pts: [sh(-1), [tcx - 0.96 * T.a, chin + 0.32 * HH], [tcx - 14 * u, chin + 0.22 * HH + brace]], front: true });
    arms.push({
      pts: [sh(1), [tcx + 1.12 * T.a, chin + 0.28 * HH], [tcx + 18 * u, chin + 0.18 * HH - brace]],
      front: true,
      prop: "wishes",
    });
  } else if (pose === "kneel_defeated") {
    arms.push({ pts: [sh(-1), [tcx - 1.10 * T.a, chin + 0.56 * HH], [tcx - 0.85 * T.a, torsoBot + 16 * u]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.10 * T.a, chin + 0.58 * HH], [tcx + 0.85 * T.a, torsoBot + 16 * u]], front: true });
  } else if (pose === "cliff_overlook_back") {
    const lift = Math.sin(gesturePhase * Math.PI * 2) * 3 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.06 * T.a, chin + 0.54 * HH], [tcx - 0.90 * T.a, chin + 0.84 * HH]], front: false });
    arms.push({
      pts: [sh(1), [tcx + 1.24 * T.a, chin + 0.30 * HH], [tcx + 1.38 * T.a, chin + 0.10 * HH + lift]],
      front: true,
      prop: "wishes",
    });
  } else if (pose === "raise_emerald_ring") {
    const pulse = Math.sin(gesturePhase * Math.PI * 2) * 3.5 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.08 * T.a, chin + 0.54 * HH], [tcx - 0.92 * T.a, chin + 0.86 * HH]], front: false });
    arms.push({
      pts: [sh(1), [tcx + 1.32 * T.a, chin + 0.24 * HH], [tcx + 1.38 * T.a + pulse, chin + 0.02 * HH]],
      front: true,
      prop: "wishes",
    });
  } else if (pose === "ember_wrath") {
    const pulse = Math.sin(gesturePhase * Math.PI * 2) * 5 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.28 * T.a, chin + 0.24 * HH], [tcx - 1.52 * T.a - pulse, chin + 0.12 * HH]], front: true, prop: "ring" });
    arms.push({ pts: [sh(1), [tcx + 1.28 * T.a, chin + 0.24 * HH], [tcx + 1.52 * T.a + pulse, chin + 0.12 * HH]], front: true, prop: "ring" });
  } else if (pose === "stand_ring" || pose === "stand_command") {
    const pulse = Math.sin(gesturePhase * Math.PI * 2) * 6 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.08 * T.a, chin + 0.54 * HH], [tcx - 0.92 * T.a, chin + 0.86 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.18 * T.a, chin + 0.34 * HH], [tcx + 1.24 * T.a + pulse, chin + 0.08 * HH]], front: true, prop: "ring" });
  } else if (pose === "stand_beads") {
    arms.push({ pts: [sh(-1), [tcx - 1.05 * T.a, chin + 0.48 * HH], [tcx - 12 * u, chin + 0.50 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.05 * T.a, chin + 0.48 * HH], [tcx + 14 * u, chin + 0.48 * HH]], front: true, prop: "beads" });
  } else if (pose === "stand_staff") {
    arms.push({ pts: [sh(-1), [tcx - 1.08 * T.a, chin + 0.52 * HH], [tcx - 0.9 * T.a, chin + 0.84 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.16 * T.a, chin + 0.46 * HH], [tcx + 1.14 * T.a, chin + 0.28 * HH]], front: true, prop: "staff" });
  } else if (pose === "stand_flute") {
    arms.push({ pts: [sh(-1), [tcx - 1.02 * T.a, chin + 0.38 * HH], [tcx + 6 * u, hc + 20 * u]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.12 * T.a, chin + 0.34 * HH], [tcx + 26 * u, hc + 22 * u]], front: true, prop: "flute" });
  } else if (pose === "stand_shock" || pose === "kneel_chains") {
    arms.push({ pts: [sh(-1), [tcx - 1.20 * T.a, chin + 0.32 * HH], [tcx - 0.95 * T.a, chin + 0.65 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.20 * T.a, chin + 0.32 * HH], [tcx + 0.95 * T.a, chin + 0.65 * HH]], front: true });
  } else {
    const sw = pose === "walk_stride" ? Math.sin(gesturePhase * Math.PI * 2) * 14 * u : 0;
    arms.push({ pts: [sh(-1), [tcx - 1.08 * T.a, chin + 0.54 * HH], [tcx - 0.92 * T.a - sw, chin + 0.86 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.08 * T.a, chin + 0.54 * HH], [tcx + 0.92 * T.a + sw, chin + 0.86 * HH]], front: false });
  }

  const drawArm = (a: ArmDef) => {
    const pts = curve(a.pts[0], a.pts[1], a.pts[2]);
    p.stroke(pts, 6.2 * u + ow * 1.2, INK);
    p.stroke(pts, 6.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 6.4 * u + ow * 0.35, INK);
    p.dot(hx, hy, 6.0 * u, pal.skin);
  };

  for (const a of arms) if (!a.front) drawArm(a);

  // Main Tunic / Cloak Body + Embroidered Trim
  p.gradFill(tp, pal.cloak, mul(pal.cloak, SH_CLOTH), light);
  p.clip(tp, () => {
    if (backView) {
      // Back-of-cloak view: subtle vertical cloak seam + gold hem border (no front chest ornament on back!)
      p.band([[tcx, chin + 0.10 * HH], [tcx, torsoBot + 10 * u]], shade(pal.cloak, 0.62), 3.2 * u, 0);
      p.band([[tcx - tw * 1.1, torsoBot - 0.28 * HH], [tcx + tw * 1.1, torsoBot - 0.28 * HH]], pal.accent, 6.5 * u, 1.8 * u);
    } else {
      p.band([[tcx - 5 * u, chin], [tcx - 5 * u, torsoBot + 10 * u]], pal.accent, 5.5 * u, 2.0 * u);
      p.band([[tcx - tw * 1.1, torsoBot - 0.30 * HH], [tcx + tw * 1.1, torsoBot - 0.30 * HH]], pal.accent, 8.5 * u, 2.2 * u);
      if (pal.starBrand) {
        p.dot(tcx + 18 * u, chin + 0.38 * HH, 7 * u, pal.accent);
      }
    }
  });
  p.inkRing(tp, ow, thick);

  // Draped shoulder shawl / collar scarf (clean rounded cowl in backView)
  if (backView) {
    p.poly(
      [
        [tcx - tw * 0.90, chin + 2 * u],
        [tcx + tw * 0.90, chin + 2 * u],
        [tcx + tw * 0.72, chin + 0.20 * HH],
        [tcx, chin + 0.23 * HH],
        [tcx - tw * 0.72, chin + 0.20 * HH],
      ],
      shade(pal.cloak, 0.80),
      ow * 0.72
    );
  } else {
    p.poly(
      [
        [tcx - tw * 0.92, chin + 2 * u],
        [tcx + tw * 0.92, chin + 2 * u],
        [tcx + tw * 0.65, chin + 0.24 * HH],
        [tcx, chin + 0.30 * HH],
        [tcx - tw * 0.65, chin + 0.24 * HH],
      ],
      shade(pal.cloak, 0.85),
      ow * 0.72
    );
  }

  // Glowing golden rune chains if kneeling captive (Ep 2–58)
  if (pose === "kneel_chains") {
    p.band([[tcx - 42 * u, chin + 0.45 * HH], [tcx + 42 * u, chin + 0.55 * HH]], "#f6c945", 5.5 * u, 2.0 * u);
    p.band([[tcx - 36 * u, chin + 0.72 * HH], [tcx + 38 * u, chin + 0.62 * HH]], "#f6c945", 5.5 * u, 2.0 * u);
  }

  // Front arms & props (raised wish-ring hand is deferred past head/hood so hood never occludes the ring)
  for (const a of arms) {
    if (!a.front || a.prop === "wishes") continue;
    const [hx, hy] = a.pts[2];
    if (a.prop === "staff") {
      p.band([[hx + 4 * u, chin - 48 * u], [hx + 4 * u, sole - 8 * u]], "#5a3b22", 6.5 * u, 2.2 * u, "round");
      p.ell(hx + 4 * u, chin - 54 * u, 11 * u, 13 * u, pal.accent, 3.0 * u);
    } else if (a.prop === "crook") {
      // Humble wooden shepherd crook
      p.band([[hx + 4 * u, chin - 28 * u], [hx + 4 * u, sole - 8 * u]], "#6b4728", 6.2 * u, 2.0 * u, "round");
      p.arc(hx + 16 * u, chin - 28 * u, 12 * u, 14 * u, 180, 380, 5.8 * u, "#6b4728");
    } else if (a.prop === "blade") {
      // Bold curved dark obsidian betrayal blade with glowing crimson runes
      const bDir = pose === "betray_shed" ? 1 : dirSign;
      const tipX = hx + bDir * 52 * u;
      const tipY = pose === "betray_shed" ? hy - 34 * u : hy + 22 * u;
      p.band([[hx - bDir * 7 * u, hy - 5 * u], [hx + bDir * 8 * u, hy + 7 * u]], "#d4af37", 5.5 * u, 2.0 * u, "round");
      p.poly(
        [
          [hx + bDir * 5 * u, hy - 6 * u],
          [hx + bDir * 28 * u, (hy + tipY) * 0.5 - 6 * u],
          [tipX, tipY],
          [hx - bDir * 2 * u, hy + 8 * u],
        ],
        "#2f2240",
        3.2 * u
      );
      p.stroke([[hx + bDir * 5 * u, hy], [hx + bDir * 28 * u, (hy + tipY) * 0.5 - 4 * u], [tipX, tipY]], 2.6 * u, "#ff4a6e");
    }
    drawArm(a);
    if (a.prop === "ring") drawRingAura(p, hx, hy - 14 * u, u, ringColor, gesturePhase, wishesLeft);
    if (a.prop === "hearth") drawHearthOrb(p, tcx, chin + 0.34 * HH, u, gesturePhase);
    if (a.prop === "beads") drawPrayerBeads(p, hx, hy, u);
    if (a.prop === "flute") {
      p.band([[hx - 34 * u, hy - 2 * u], [hx + 18 * u, hy + 2 * u]], "#8f5932", 4.6 * u, 1.8 * u, "round");
      p.stroke([[hx + 12 * u, hy + 2 * u], [hx + 22 * u, hy + 18 * u]], 4.0 * u, "#d13f42");
    }
  }

  // ---- 3. Head, Hood, Hair, Horns, Face (with 3/4 rotation & perspective) ----
  const chinPivot = (() => {
    if (!bodyLeanDeg) return [300, chin] as P2;
    const a = rad(bodyLeanDeg);
    return [
      300 + (300 - 300) * Math.cos(a) - (chin - hipY) * Math.sin(a),
      hipY + (300 - 300) * Math.sin(a) + (chin - hipY) * Math.cos(a),
    ] as P2;
  })();
  const totalHeadRot = bodyLeanDeg + headTilt;
  p.rot = totalHeadRot ? [rad(totalHeadRot), 300, chin, chinPivot[0] - 300, chinPivot[1] - chin] : null;
  const cx = 300;
  const hp = blobPts(cx, hc, H);

  if (pal.hooded) {
    const hoodB = blobPts(cx - 4 * u * facing, hc - 4 * u, { ...H, a: H.a * 1.24, b: H.b * 1.22, seed: pal.seed + 9 });
    p.gradFill(hoodB, shade(pal.cloak, 0.85), shade(pal.cloak, 0.55), light);
    p.inkRing(hoodB, ow, thick);
    p.arc(cx - 2 * u * facing, hc, H.a * 1.16, H.b * 1.14, 195, 345, 4.2 * u, pal.accent);
  } else if (!pal.crimsonHair) {
    p.ell(cx - 4 * u * facing, hc + 24 * u, H.a * 1.06, H.b * 0.95, pal.hair, ow * 0.85);
  }

  if (pal.horns) {
    for (const side of [-1, 1]) {
      const hPts: P2[] = [
        [cx + side * 22 * u, hc - 40 * u],
        [cx + side * 46 * u, hc - 56 * u],
        [cx + side * 52 * u, hc - 86 * u],
        [cx + side * 34 * u, hc - 70 * u],
        [cx + side * 24 * u, hc - 56 * u],
        [cx + side * 12 * u, hc - 48 * u],
      ];
      p.poly(hPts, "#f6efe0", ow * 0.75);
    }
  }

  if (pal.glyphHalo) {
    p.arc(cx, hc - 8 * u, H.a * 1.38, H.b * 1.38, 165, 375, 4.2 * u, "#e8b84b");
    for (let k = 0; k < 5; k++) {
      const a = rad(195 + k * 38 + Math.sin(gesturePhase * Math.PI * 2) * 8);
      p.dot(cx + Math.cos(a) * H.a * 1.38, hc - 8 * u + Math.sin(a) * H.b * 1.38, 4.5 * u, "#fff3b0");
    }
  }

  // Back-of-head OTS silhouette mode (for clean Over-The-Shoulder foreground framing without clipped eyes!)
  if (backView) {
    if (pal.hooded) {
      const hoodFull = blobPts(cx, hc - 3 * u, { ...H, a: H.a * 1.24, b: H.b * 1.22, seed: pal.seed + 9 });
      p.gradFill(hoodFull, shade(pal.cloak, 0.78), shade(pal.cloak, 0.45), light);
      p.inkRing(hoodFull, ow, thick);
      p.arc(cx, hc, H.a * 1.12, H.b * 1.10, 200, 340, 3.6 * u, pal.accent);
    } else {
      p.shadedFill(hp, pal.hair, shade(pal.hair, 0.65), light, H.a);
      p.inkRing(hp, ow, thick);
    }
    if (pose === "cliff_overlook_back") {
      p.rot = bodyLeanDeg ? [rad(bodyLeanDeg), 300, hipY] : null;
      for (const a of arms) {
        if (!a.front || a.prop !== "wishes") continue;
        const [hx, hy] = a.pts[2];
        drawArm(a);
        drawRingAura(p, hx, hy - 18 * u, u, ringColor, gesturePhase, wishesLeft);
      }
    }
    p.rot = null;
    return;
  }

  // Face skin
  p.shadedFill(hp, pal.skin, mul(pal.skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  const fx = cx + 9.5 * u * facing;

  p.clip(hp, () => {
    p.poly(
      [
        [cx - 58 * u, hc - 58 * u],
        [cx + 58 * u, hc - 58 * u],
        [cx + 58 * u, hc - 14 * u],
        [cx + 14 * u, hc - 26 * u],
        [cx - 10 * u, hc - 16 * u],
        [cx - 58 * u, hc - 18 * u],
      ],
      pal.hair,
      0
    );
    if (pal.whiteLock) {
      p.poly(
        [
          [cx - 18 * u, hc - 52 * u],
          [cx + 4 * u, hc - 52 * u],
          [cx - 6 * u, hc - 14 * u],
          [cx - 22 * u, hc - 18 * u],
        ],
        "#eef2f7",
        2.0 * u
      );
    }
  });
  p.arc(cx, hc, H.a * 0.99, H.b * 0.99, 195, 345, ow * 0.8);

  // Eyes & Eyebrows (with 3/4 perspective scale on far vs near eye)
  const ey = hc - 2 * u;
  const exOff = facing === 0 ? 17.5 * u : 16.0 * u;
  const isBlinking = blink >= 0.7 && expr !== "shock";
  const isHalfBlink = blink >= 0.3 && blink < 0.7 && expr !== "shock";

  for (const side of [-1, 1]) {
    const isNear = facing === 0 || side === facing;
    const scaleX = facing === 0 ? 1.0 : isNear ? 1.02 : 0.84;
    const ex = fx + side * exOff * (isNear ? 1.0 : 0.92);
    if (pal.eyePatch && side > 0) {
      p.stroke([[cx - 42 * u, ey - 14 * u], [cx + 42 * u, ey + 10 * u]], 4.2 * u, INK);
      p.ell(ex, ey, 12 * u, 11 * u, "#2e2428", 3.0 * u);
    } else {
      let eyeMode: "normal" | "squint" | "shock" | "blink" | "half" | "glow" | "sorrow" | "gentle" = "normal";
      if (isBlinking) eyeMode = "blink";
      else if (isHalfBlink) eyeMode = "half";
      else if (expr === "shock") eyeMode = "shock";
      else if (expr === "sorrow") eyeMode = "sorrow";
      else if (expr === "gentle" || expr === "serene") eyeMode = "gentle";
      else if (expr === "mystic") eyeMode = "glow";
      else if (expr === "smirk" && side > 0) eyeMode = "half";
      else if (expr === "fierce" || expr === "stern" || expr === "ominous") eyeMode = "squint";
      drawEye(p, eyeMode, ex, ey, u, side, look, pal.iris, pal.skin, scaleX);
    }

    const by = ey - 16 * u;
    const bw = 4.9 * u;
    if (expr === "shock") {
      p.arc(ex, by - 4 * u, 10 * u * scaleX, 3.8 * u, 195, 345, bw * 0.8, pal.hair);
    } else if (expr === "sorrow") {
      // Inner brows lifted in anguish
      taper(p, [ex - side * 9 * u, by - 3.5 * u], [ex + side * 9 * u, by + 2.5 * u], bw * 0.95, bw * 0.55, pal.hair);
    } else if (expr === "fierce" || expr === "stern" || expr === "resolve" || expr === "ominous") {
      taper(p, [ex - side * 10 * u, by + 3.8 * u], [ex + side * 10 * u, by - 2.6 * u], bw, bw * 0.55, pal.hair);
    } else {
      taper(p, [ex - side * 10 * u, by - 1 * u], [ex + side * 10 * u, by - 3 * u], bw, bw * 0.55, pal.hair);
    }
  }

  if (pal.joinedBrow) {
    p.stroke([[fx - 12 * u, ey - 14 * u], [fx, ey - 12 * u], [fx + 12 * u, ey - 14 * u]], 4.4 * u, pal.hair);
  }

  // Subtle nose silhouette shifted toward facing direction
  const nx = fx + 3.5 * u * facing;
  p.stroke(
    [
      [nx - 1 * u * facing, hc + 2 * u],
      [nx + 3.2 * u * facing, hc + 9 * u],
      [nx, hc + 11.5 * u],
    ],
    2.4 * u,
    shade(pal.skin, 0.72)
  );

  // Mouth / Lip-sync or Lower Veil (Sada)
  drawMouth(p, expr, viseme, speaking, cx + 9 * u * facing, hc + 24 * u, u);
  if (pal.veilLower && !speaking) {
    p.poly(
      [
        [cx - 38 * u, hc + 10 * u],
        [cx + 38 * u, hc + 10 * u],
        [cx + 28 * u, chin + 4 * u],
        [cx - 28 * u, chin + 4 * u],
      ],
      pal.cloak,
      ow * 0.75
    );
  }

  p.rot = bodyLeanDeg ? [rad(bodyLeanDeg), 300, hipY] : null;
  for (const a of arms) {
    if (!a.front || a.prop !== "wishes") continue;
    const [hx, hy] = a.pts[2];
    drawArm(a);
    drawRingAura(p, hx, hy - 18 * u, u, ringColor, gesturePhase, wishesLeft);
  }
  p.rot = null;
}

// ---------------- 2D FX Cards ----------------

export function fxEmberSpark(p: Pen, t: number, col = "#2fc973", count = 8, rInner = 120, rOuter = 210) {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  const c = 250;
  const e = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2.2);
  const alpha = t < 0.72 ? 1.0 : Math.max(0, 1 - (t - 0.72) / 0.28);
  if (alpha <= 0.02) return;
  g.save();
  g.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const a = rad((i * 360) / count + 14 * (i % 2));
    const r = rInner + (rOuter - rInner) * e;
    const sx = c + Math.cos(a) * r;
    const sy = c + Math.sin(a) * r;
    const sr = (16 + (i % 2) * 8) * (1 - 0.35 * t);
    const pts: P2[] = [];
    for (let k = 0; k < 8; k++) {
      const ka = a + (k * Math.PI) / 4;
      const kr = k % 2 === 0 ? sr : sr * 0.32;
      pts.push([sx + Math.cos(ka) * kr, sy + Math.sin(ka) * kr]);
    }
    p.poly(pts, i % 2 === 0 ? col : "#ffffff", 3.2);
  }
  g.restore();
}

export function fxObsidianSlash(p: Pen, t: number) {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  const alpha = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
  if (alpha <= 0.02) return;
  g.save();
  g.globalAlpha = alpha;
  p.stroke([[70, 410], [190, 270], [280, 220], [430, 85]], 26, "#1f0915");
  p.stroke([[75, 405], [192, 268], [280, 220], [426, 88]], 13, "#ff4a6e");
  p.stroke([[85, 395], [194, 266], [280, 220], [418, 96]], 5, "#ffe4ec");
  g.restore();
}

export function fxEmeraldVortex(p: Pen, t: number) {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  g.save();
  for (let arm = 0; arm < 3; arm++) {
    const pts: P2[] = [];
    for (let s = 0; s <= 18; s++) {
      const u = s / 18;
      const ang = t * Math.PI * 2 + arm * ((Math.PI * 2) / 3) + u * 3.8;
      const radR = 45 + u * 185;
      pts.push([250 + Math.cos(ang) * radR, 250 + Math.sin(ang) * radR * 0.72]);
    }
    p.stroke(pts, 14, "rgba(47, 201, 115, 0.55)");
    p.stroke(pts, 5, "rgba(215, 255, 232, 0.85)");
  }
  g.restore();
}

export function fxMote(p: Pen, alpha: number, col = "rgba(85, 255, 175, ") {
  const g = p.g;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  gr.addColorStop(0, `${col}${(0.88 * alpha).toFixed(3)})`);
  gr.addColorStop(0.5, `${col}${(0.32 * alpha).toFixed(3)})`);
  gr.addColorStop(1, `${col}0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
}

export function fxRuneMandala(p: Pen, t: number, colPrimary = "#2fc973", colGold = "#f5d47a") {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  const c = 250;
  g.save();
  g.translate(c, c);

  // Soft outer aura
  const halo = g.createRadialGradient(0, 0, 12, 0, 0, 225);
  halo.addColorStop(0, "rgba(215, 255, 232, 0.55)");
  halo.addColorStop(0.42, "rgba(47, 201, 115, 0.25)");
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(0, 0, 225, 0, Math.PI * 2);
  g.fill();

  // Outer rotating dashed rune ring
  g.save();
  g.rotate(t * Math.PI * 2);
  g.strokeStyle = colGold;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, 0, 195, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([16, 14]);
  g.strokeStyle = colPrimary;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 0, 168, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const dx = Math.cos(a) * 195;
    const dy = Math.sin(a) * 195;
    p.poly(
      [
        [dx, dy - 10],
        [dx + 8, dy],
        [dx, dy + 10],
        [dx - 8, dy],
      ],
      i % 2 === 0 ? "#b8ffdf" : colGold,
      2.5
    );
  }
  g.restore();

  // Counter-rotating dual square geometric star
  g.save();
  g.rotate(-t * Math.PI * 2 * 1.4);
  for (let k = 0; k < 2; k++) {
    g.save();
    g.rotate((k * Math.PI) / 4);
    g.strokeStyle = k === 0 ? "#8effbf" : colGold;
    g.lineWidth = 5;
    g.strokeRect(-105, -105, 210, 210);
    g.restore();
  }
  g.restore();

  p.dot(0, 0, 22, "#e3ffef");
  g.restore();
}

export function fxDarkLightning(p: Pen, t: number, colCore = "#ffe8ef", colBolt = "#ff3b6b", flipX = false) {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  const alpha = 0.65 + 0.35 * Math.abs(Math.sin(t * Math.PI * 3));
  g.save();
  if (flipX) {
    g.translate(500, 0);
    g.scale(-1, 1);
  }
  g.globalAlpha = alpha;
  const jitter = Math.sin(t * Math.PI * 6) * 18;
  const pts: P2[] = [
    [435, 80],
    [325 + jitter * 0.6, 155],
    [255 - jitter, 225],
    [165 + jitter * 0.5, 295],
    [68, 395],
  ];
  p.stroke(pts, 28, "#260814");
  p.stroke(pts, 14, colBolt);
  p.stroke(pts, 5, colCore);
  // Secondary fork
  const fork: P2[] = [
    pts[1],
    [275 + jitter * 0.4, 295],
    [220 - jitter * 0.5, 410],
  ];
  p.stroke(fork, 16, "#260814");
  p.stroke(fork, 8, colBolt);
  p.stroke(fork, 3, colCore);
  g.restore();
}

export function fxShockwave(p: Pen, t: number, col = "#7effbf") {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  const u = Math.min(1, Math.max(0, t));
  const alpha = Math.max(0, 1 - u * 0.85);
  if (alpha <= 0.02) return;
  g.save();
  g.globalAlpha = alpha;
  const r1 = 55 + u * 185;
  const r2 = 30 + u * 145;
  g.strokeStyle = col;
  g.lineWidth = 14 * (1 - u * 0.5);
  g.beginPath();
  g.arc(250, 250, r1, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = "#fff4d6";
  g.lineWidth = 6 * (1 - u * 0.4);
  g.beginPath();
  g.arc(250, 250, r2, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

export function fxStaffShatter(p: Pen, t: number) {
  const g = p.g;
  g.clearRect(0, 0, 500, 500);
  const u = Math.min(1, Math.max(0, t));
  const snapStart = 0.24;
  const k = u > snapStart ? Math.min(1, (u - snapStart) / (1 - snapStart)) : 0;
  const easeOut = 1 - Math.pow(1 - k, 2.2);

  // Upper half of Malik's dark staff with crimson focus orb (kicks up-left into open center gap, clear of Malik's face)
  g.save();
  g.translate(244 - easeOut * 54, 246 - easeOut * 48);
  g.rotate(-0.14 - easeOut * 0.66);
  p.band([[0, 0], [0, -138]], "#4a2c20", 19, 6, "round");
  // Cracked crimson focus crystal + obsidian bezel
  const orbPulse = 1 - 0.55 * easeOut;
  const orbGr = g.createRadialGradient(0, -152, 2, 0, -152, 38 * orbPulse + 10);
  orbGr.addColorStop(0, "rgba(255, 195, 210, 0.95)");
  orbGr.addColorStop(0.45, "rgba(255, 59, 107, 0.65)");
  orbGr.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = orbGr;
  g.beginPath();
  g.arc(0, -152, 48, 0, Math.PI * 2);
  g.fill();
  p.ell(0, -152, 16, 20, k > 0.1 ? "#7a2438" : "#ff4a6e", 5);
  g.restore();

  // Lower half of dark staff (kicks down-right toward floor)
  g.save();
  g.translate(254 + easeOut * 28, 258 + easeOut * 66);
  g.rotate(-0.14 + easeOut * 0.62);
  p.band([[0, 0], [4, 146]], "#3b2319", 19, 6, "round");
  g.restore();

  // Sharp emerald strike slash cutting across the middle of the staff
  const slashAlpha = u < 0.14 ? u / 0.14 : Math.max(0, 1 - (u - 0.14) / 0.55);
  if (slashAlpha > 0.02) {
    g.save();
    g.globalAlpha = slashAlpha;
    p.stroke([[75, 310], [210, 260], [295, 240], [425, 185]], 26, "#0b2e1e");
    p.stroke([[80, 308], [210, 260], [295, 240], [420, 188]], 13, "#3ef08e");
    p.stroke([[88, 305], [210, 260], [295, 240], [412, 192]], 5, "#e6fff2");
    g.restore();
  }

  // Bursting emerald & gold splinters/sparks at the break point
  if (k > 0) {
    const spAlpha = Math.max(0, 1 - k * 0.85);
    g.save();
    g.globalAlpha = spAlpha;
    const flash = g.createRadialGradient(250, 252, 4, 250, 252, 95 * (0.4 + 0.6 * easeOut));
    flash.addColorStop(0, "rgba(255, 255, 240, 0.95)");
    flash.addColorStop(0.35, "rgba(62, 240, 142, 0.65)");
    flash.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = flash;
    g.beginPath();
    g.arc(250, 252, 110, 0, Math.PI * 2);
    g.fill();

    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10 + 0.3;
      const dist = 24 + easeOut * 145;
      const sx = 250 + Math.cos(a) * dist;
      const sy = 252 + Math.sin(a) * dist;
      p.poly(
        [
          [sx, sy - 9],
          [sx + 7, sy + 2],
          [sx - 6, sy + 7],
        ],
        i % 2 === 0 ? "#8effbf" : "#f5d47a",
        3
      );
    }
    g.restore();
  }
}
