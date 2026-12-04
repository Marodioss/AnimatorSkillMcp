// Jointed cut-out character rig for "Tales of the Nine Rings" (v2 character art).
// - Bone hierarchy (pelvis > spine > chest > neck > head, FK arms, IK legs with planted feet)
// - Poses are joint-angle keyframes; frames between keys are eased (anticipation / overshoot easings)
// - Stateless secondary motion (cloak + hair follow-through springs, breathing, sway, blinks) so
//   Remotion can render any frame in any order on any worker.
// - Expressions blend continuously (brows, lids, mouth) instead of switching.
// Design space matches drawCharacter(): 600 x 1000 canvas units, soles at y = 975.
import { Pen, INK, mix, shade } from "../../templates/bridge/toon";
import { CHAR_PALETTES, CharacterId } from "./toon";

type P2 = [number, number];

// ---------------------------------------------------------------- types
export type HandShape = "relaxed" | "open" | "fist" | "point" | "grip";
export type Ease = "linear" | "inout" | "out" | "in" | "back" | "anticip" | "snap";

export interface PoseKey {
  px: number; // pelvis offset (local units, + = toward facing)
  py: number; // pelvis drop (+ = lower / crouch)
  spine: number; // deg lean, + = toward facing
  chest: number;
  neck: number;
  head: number;
  turn: number; // 0 = frontal, 1 = full three-quarter
  fSh: number; // near arm: shoulder angle from hanging-down, + = swings forward/up
  fEl: number; // near elbow bend, + = forearm folds forward/up
  bSh: number; // far arm
  bEl: number;
  fFoot: P2; // near ankle target [x forward, y height above floor]
  bFoot: P2;
  squash: number; // -1 stretch .. +1 squash
  fHand: HandShape;
  bHand: HandShape;
  glow: number; // magic glow on near hand 0..1
  bGlow: number; // magic glow on far hand 0..1
}

export interface FaceKey {
  browY: number; // + raised
  browA: number; // deg, + = inner ends raised (worry/shock), - = angry
  lid: number; // upper lid closure 0..1
  squint: number; // lower lid 0..1
  open: number; // mouth open 0..1
  smile: number; // -1 frown .. 1 smile
  mouthW: number; // width scale
  pupil: number; // pupil size scale
  lookX: number; // -1..1 (+ = toward facing)
  lookY: number; // -1..1 (+ = down)
}

export interface RigKey {
  f: number;
  pose?: string | Partial<PoseKey>;
  face?: string | Partial<FaceKey>;
  ease?: Ease;
}

export type RigCharId = CharacterId;

export interface RigActor {
  id: RigCharId;
  facing: 1 | -1;
  seed: number;
  keys: RigKey[];
  ringColor?: string;
  /** costume variant: "shepherd" (Malik's wool disguise), "wedding" */
  costume?: string;
}

// ---------------------------------------------------------------- libraries
const REST: PoseKey = {
  px: 0, py: 0, spine: 2, chest: 0, neck: 0, head: 0, turn: 0.6,
  fSh: -6, fEl: 14, bSh: 8, bEl: 12, fFoot: [-36, 0], bFoot: [34, 0], squash: 0,
  fHand: "relaxed", bHand: "relaxed", glow: 0, bGlow: 0,
};

export const POSES: Record<string, Partial<PoseKey>> = {
  rest: {},
  power_stance: {
    px: 0, py: 10, spine: -4, chest: -5, neck: -2, head: -5, turn: 0.5,
    fSh: -16, fEl: 18, bSh: 24, bEl: 78, fFoot: [-86, 0], bFoot: [82, 0],
    fHand: "fist", bHand: "fist", squash: 0, glow: 0.25,
  },
  spell_windup: {
    px: -26, py: 30, spine: -15, chest: -12, neck: 4, head: 8, turn: 0.85,
    fSh: -62, fEl: 104, bSh: 46, bEl: 64, fFoot: [-96, 0], bFoot: [74, 0],
    fHand: "grip", bHand: "open", squash: 0.35, glow: 0.65,
  },
  spell_release: {
    px: 40, py: 6, spine: 17, chest: 11, neck: -4, head: -8, turn: 0.72,
    fSh: 96, fEl: 4, bSh: -44, bEl: 28, fFoot: [-118, 0], bFoot: [98, 0],
    fHand: "open", bHand: "open", squash: -0.25, glow: 1,
  },
  cloak_swirl_turn: {
    px: 8, py: 12, spine: 6, chest: 8, head: -2, turn: 0.15,
    fSh: 28, fEl: 40, bSh: -30, bEl: 30, fFoot: [-60, 0], bFoot: [60, 6],
    fHand: "open", bHand: "open", squash: 0.1,
  },
  defiant_point: {
    px: 10, py: 4, spine: -3, chest: -2, neck: -3, head: -7, turn: 0.6,
    fSh: 84, fEl: 2, bSh: 14, bEl: 70, fFoot: [-70, 0], bFoot: [64, 0],
    fHand: "point", bHand: "fist", glow: 0.2,
  },
  stagger_back: {
    px: -34, py: 14, spine: -20, chest: -12, neck: -6, head: -12, turn: 0.55,
    fSh: 34, fEl: 64, bSh: -50, bEl: 30, fFoot: [-78, 0], bFoot: [26, 10],
    fHand: "open", bHand: "open", squash: -0.1,
  },
  reach_for_ring: {
    px: 8, py: 8, spine: 9, chest: 6, neck: 6, head: 14, turn: 0.7,
    fSh: 58, fEl: 56, bSh: 18, bEl: 92, fFoot: [-52, 0], bFoot: [54, 0],
    fHand: "open", bHand: "grip", glow: 0.5,
  },
  whisper_lean: {
    px: 14, py: 6, spine: 13, chest: 8, neck: 6, head: 10, turn: 0.75,
    fSh: 24, fEl: 22, bSh: 66, bEl: 122, fFoot: [-44, 0], bFoot: [44, 0],
    fHand: "relaxed", bHand: "open",
  },
  hero_landing: {
    px: 0, py: 120, spine: 26, chest: 14, neck: -12, head: -14, turn: 0.6,
    fSh: -30, fEl: 30, bSh: 70, bEl: 20, fFoot: [-110, 0], bFoot: [92, 0],
    fHand: "open", bHand: "fist", squash: 0.6, glow: 0.4,
  },
  shield_raise: {
    px: -6, py: 18, spine: -6, chest: -4, head: 4, turn: 0.7,
    fSh: 112, fEl: 48, bSh: 60, bEl: 70, fFoot: [-90, 0], bFoot: [76, 0],
    fHand: "open", bHand: "open", glow: 0.9, bGlow: 0.5,
  },
  kneel: {
    px: -10, py: 205, spine: 12, chest: 6, neck: 4, head: 8, turn: 0.65,
    fSh: 12, fEl: 40, bSh: 30, bEl: 50, fFoot: [-150, 0], bFoot: [80, 0],
    fHand: "relaxed", bHand: "open", squash: 0.1,
  },
  kneel_grief: {
    px: -6, py: 215, spine: 26, chest: 14, neck: 10, head: 18, turn: 0.55,
    fSh: 70, fEl: 118, bSh: 60, bEl: 120, fFoot: [-150, 0], bFoot: [74, 0],
    fHand: "open", bHand: "open", squash: 0.15,
  },
  throne_seat: {
    px: -40, py: 150, spine: -10, chest: -4, neck: -2, head: -4, turn: 0.5,
    fSh: 40, fEl: 40, bSh: 30, bEl: 70, fFoot: [70, 0], bFoot: [110, 0],
    fHand: "relaxed", bHand: "fist", glow: 0.3,
  },
  talk_gesture: {
    px: 4, py: 4, spine: 5, chest: 3, head: 2, turn: 0.65,
    fSh: 34, fEl: 62, bSh: 10, bEl: 30, fFoot: [-46, 0], bFoot: [44, 0],
    fHand: "open", bHand: "relaxed",
  },
  arms_wide_summon: {
    px: 0, py: 4, spine: -6, chest: -8, neck: -6, head: -10, turn: 0.3,
    fSh: 132, fEl: 10, bSh: 132, bEl: 10, fFoot: [-64, 0], bFoot: [64, 0],
    fHand: "open", bHand: "open", squash: -0.2, glow: 1, bGlow: 1,
  },
};

const FACE_REST: FaceKey = {
  browY: 0, browA: 0, lid: 0.15, squint: 0, open: 0, smile: 0.1, mouthW: 1, pupil: 1, lookX: 0.3, lookY: 0,
};

export const FACES: Record<string, Partial<FaceKey>> = {
  calm: {},
  fierce: { browY: -0.25, browA: -20, lid: 0.28, squint: 0.35, open: 0, smile: -0.35, mouthW: 1.05 },
  shout: { browY: -0.1, browA: -24, lid: 0.08, squint: 0.2, open: 0.35, smile: -0.2, mouthW: 1.1 },
  shock: { browY: 1, browA: 12, lid: 0, squint: 0, open: 0.22, smile: -0.2, mouthW: 0.7, pupil: 0.7 },
  sorrow: { browY: 0.4, browA: 20, lid: 0.42, open: 0, smile: -0.55, lookY: 0.6 },
  smirk: { browY: 0.15, browA: -8, lid: 0.38, smile: 0.55 },
  resolve: { browY: -0.1, browA: -10, lid: 0.25, smile: -0.05 },
  stern: { browY: -0.2, browA: -15, lid: 0.32, smile: -0.25 },
  mystic: { browY: 0.25, browA: 4, lid: 0.48, smile: 0.15, open: 0, lookY: -0.3 },
  serene: { lid: 0.55, smile: 0.3 },
  ominous: { browY: -0.3, browA: -22, lid: 0.45, squint: 0.42, smile: 0.25 },
  gentle: { browY: 0.2, browA: 6, lid: 0.25, smile: 0.45 },
  focus: { browY: -0.15, browA: -12, lid: 0.3, squint: 0.25, open: 0, smile: -0.1, lookX: 0.8 },
};

// ---------------------------------------------------------------- palettes
interface RigPalette {
  skin: string; cloak: string; robe: string; accent: string; hair: string; iris: string; boots: string;
  lining: string; stout: number; brow?: number;
}
const PAL_CUSTOM: Partial<Record<RigCharId, RigPalette>> = {
  zayna: {
    skin: "#e8be9e", cloak: "#4b3b75", robe: "#2e2650", accent: "#d9c382", hair: "#1f1b24",
    iris: "#2fc973", boots: "#281c2e", lining: "#7d5fb0", stout: 0,
  },
  malik: {
    skin: "#cfa88a", cloak: "#362d47", robe: "#1f1a29", accent: "#c93e52", hair: "#3a3842",
    iris: "#e0485a", boots: "#1c1a20", lining: "#6b2335", stout: 1,
  },
};

const palCache = new Map<RigCharId, RigPalette>();
const costumeCache = new Map<string, RigPalette>();
const COSTUMES: Record<string, Partial<RigPalette>> = {
  // Malik before the reveal: undyed wool and leather, warm brown eyes (no tell-tale crimson)
  shepherd: { cloak: "#7a5a3c", robe: "#a08462", accent: "#d8c39a", lining: "#5e4430", iris: "#6b4a32", boots: "#3d2a1c" },
  // Zayna as his wife: warm madder-red shawl over her indigo
  wife: { cloak: "#8c3b3f", lining: "#c98a6a", accent: "#e8cf8f" },
  // Ep 6: the rich cattle merchant's son (drawn on the malik rig; saffron silk, brown eyes, nothing like the Archmage)
  merchant: { cloak: "#c98a2b", robe: "#5a3418", accent: "#f2d27a", lining: "#e8b860", iris: "#5a3b22", boots: "#3a2414",
              hair: "#2a1d14", skin: "#d9ab86", stout: 0.6 },
  // Ep 6: the old village woman who takes Zayna in (taranom rig): grey hair, faded brown wool
  granny: { cloak: "#6e5a4a", robe: "#3e3229", accent: "#c9b48a", lining: "#8d7764", hair: "#c9c4bd", skin: "#d6a98a", brow: 0,
            stout: 0.4 },
};

function palFor(id: RigCharId, costume?: string): RigPalette {
  if (costume && COSTUMES[costume]) {
    const key = `${id}|${costume}`;
    const hitC = costumeCache.get(key);
    if (hitC) return hitC;
    const pc = { ...palFor(id), ...COSTUMES[costume] } as RigPalette;
    costumeCache.set(key, pc);
    return pc;
  }
  const c = PAL_CUSTOM[id];
  if (c) return c;
  const hit = palCache.get(id);
  if (hit) return hit;
  const b = CHAR_PALETTES[id];
  const p: RigPalette = {
    skin: b.skin, cloak: b.cloak, robe: mix(b.cloak, "#120d18", 0.38), accent: b.accent, hair: b.hair,
    iris: b.iris, boots: b.boots, lining: mix(b.cloak, b.accent, 0.35), stout: b.stout ? 1 : 0,
    brow: (b as any).joinedBrow ? 1 : 0,
  };
  palCache.set(id, p);
  return p;
}

// ---------------------------------------------------------------- math
const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const scl = (a: P2, k: number): P2 => [a[0] * k, a[1] * k];
const up = (deg: number): P2 => [Math.sin(rad(deg)), -Math.cos(rad(deg))]; // lean + = toward +x
const down = (deg: number): P2 => [Math.sin(rad(deg)), Math.cos(rad(deg))]; // limb angle from hanging
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const EASE: Record<Ease, (t: number) => number> = {
  linear: (t) => t,
  inout: (t) => t * t * t * (t * (6 * t - 15) + 10),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  back: (t) => {
    const c = 1.9;
    const u = t - 1;
    return 1 + (c + 1) * u * u * u + c * u * u;
  },
  anticip: (t) => {
    const c = 1.7 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2;
  },
  snap: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
};

// ---------------------------------------------------------------- timeline evaluation
interface Resolved {
  f: number;
  pose: PoseKey;
  face: FaceKey;
  ease: Ease;
}
const resolvedCache = new WeakMap<RigKey[], Resolved[]>();

function resolveKeys(keys: RigKey[]): Resolved[] {
  const hit = resolvedCache.get(keys);
  if (hit) return hit;
  let pose: PoseKey = { ...REST };
  let face: FaceKey = { ...FACE_REST };
  const out: Resolved[] = [];
  const sorted = [...keys].sort((a, b) => a.f - b.f);
  for (const k of sorted) {
    if (k.pose !== undefined) {
      const p = typeof k.pose === "string" ? POSES[k.pose] ?? {} : k.pose;
      // named poses start from REST so they are absolute; partial objects layer on the previous pose
      pose = typeof k.pose === "string" ? { ...REST, ...p } : { ...pose, ...p };
    }
    if (k.face !== undefined) {
      const fc = typeof k.face === "string" ? FACES[k.face] ?? {} : k.face;
      face = typeof k.face === "string" ? { ...FACE_REST, ...fc } : { ...face, ...fc };
    }
    out.push({ f: k.f, pose, face, ease: k.ease ?? "inout" });
  }
  if (out.length === 0) out.push({ f: 0, pose, face, ease: "inout" });
  resolvedCache.set(keys, out);
  return out;
}

function lerpPose(a: PoseKey, b: PoseKey, t: number): PoseKey {
  const o = { ...a };
  (Object.keys(a) as (keyof PoseKey)[]).forEach((k) => {
    const va = a[k];
    const vb = b[k];
    if (typeof va === "number" && typeof vb === "number") (o as any)[k] = lerp(va, vb, t);
    else if (Array.isArray(va) && Array.isArray(vb)) (o as any)[k] = [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)];
    else (o as any)[k] = t < 0.5 ? va : vb;
  });
  return o;
}

function lerpFace(a: FaceKey, b: FaceKey, t: number): FaceKey {
  const o = { ...a };
  (Object.keys(a) as (keyof FaceKey)[]).forEach((k) => {
    o[k] = lerp(a[k], b[k], t);
  });
  return o;
}

/** Pose + face at frame f. Keys are "arrive" keys: the pose of key i is reached exactly at key.f. */
export function sampleRig(keys: RigKey[], f: number): { pose: PoseKey; face: FaceKey } {
  const rs = resolveKeys(keys);
  if (f <= rs[0].f) return { pose: rs[0].pose, face: rs[0].face };
  const last = rs[rs.length - 1];
  if (f >= last.f) return { pose: last.pose, face: last.face };
  let i = 0;
  while (i < rs.length - 1 && rs[i + 1].f <= f) i++;
  const a = rs[i];
  const b = rs[i + 1];
  const span = Math.max(1, b.f - a.f);
  const t = EASE[b.ease](clamp((f - a.f) / span, 0, 1));
  // expressions arrive over the final ~8 frames of the segment (quick but never a hard switch)
  const fspan = Math.min(8, span);
  const ft = EASE.inout(clamp((f - (b.f - fspan)) / fspan, 0, 1));
  return { pose: lerpPose(a.pose, b.pose, t), face: lerpFace(a.face, b.face, ft) };
}

// ---------------------------------------------------------------- skeleton
const LEN = {
  thigh: 196, shin: 192, ankle: 24, spine: 118, chest: 106, neck: 22,
  upper: 142, fore: 128, hand: 28, headRx: 70, headRy: 78, hipW: 92, shW: 146,
};
const RIG_SCALE = 0.86;

interface Skel {
  pel: P2; c1: P2; c2: P2; nk: P2; head: P2;
  leanTorso: number; leanHead: number; turn: number;
  fShP: P2; fElP: P2; fWr: P2; fHandC: P2; fForeA: number; fArmA: number;
  bShP: P2; bElP: P2; bWr: P2; bHandC: P2; bForeA: number; bArmA: number;
  fHip: P2; fKnee: P2; fAnk: P2;
  bHip: P2; bKnee: P2; bAnk: P2;
}

function ik(h: P2, t: P2, l1: number, l2: number): { knee: P2; ank: P2 } {
  const dx = t[0] - h[0];
  const dy = t[1] - h[1];
  const dist = Math.hypot(dx, dy);
  const d = clamp(dist, 1, l1 + l2 - 0.5);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const knee: P2 = [h[0] + l1 * Math.cos(base - a), h[1] + l1 * Math.sin(base - a)];
  const ank: P2 = [h[0] + d * Math.cos(base), h[1] + d * Math.sin(base)];
  return { knee, ank };
}

function idle(seed: number, f: number) {
  return {
    sway: Math.sin(f * 0.045 + seed) * 1.4 + Math.sin(f * 0.017 + seed * 3) * 0.9,
    breath: Math.sin(f * 0.075 + seed * 1.7),
    tilt: Math.sin(f * 0.031 + seed * 2.3) * 0.9 + Math.sin(f * 0.083 + seed) * 0.3,
    arm: Math.sin(f * 0.052 + seed * 0.7) * 1.2,
  };
}

function buildSkel(p: PoseKey, f: number, seed: number, stout: number): Skel {
  const id = idle(seed, f);
  const restPelY = -(LEN.ankle + (LEN.thigh + LEN.shin) * 0.97);
  const pel: P2 = [p.px + id.sway, restPelY + p.py + id.breath * 1.2];
  const L1 = p.spine;
  const L2 = p.chest + id.breath * 0.9;
  const leanTorso = L1 + L2;
  const c1 = add(pel, scl(up(L1), LEN.spine));
  const c2 = add(c1, scl(up(leanTorso), LEN.chest));
  const leanNeck = leanTorso + p.neck;
  const nk = add(c2, scl(up(leanNeck), LEN.neck));
  const leanHead = leanNeck + p.head + id.tilt;
  const head = add(nk, scl(up(leanHead), LEN.headRy * 0.9));
  const turn = clamp(p.turn, 0, 1);

  const side: P2 = [Math.cos(rad(leanTorso)), Math.sin(rad(leanTorso))];
  const shW = LEN.shW * (1 + stout * 0.12);
  const fShP = add(add(c2, scl(side, (-shW / 2) * (1 - 0.32 * turn))), [0, 10]);
  const bShP = add(add(c2, scl(side, (shW / 2) * (1 - 0.72 * turn))), [0, 14]);

  const arm = (sh: P2, shA: number, elA: number) => {
    const armA = shA - leanTorso;
    const el = add(sh, scl(down(armA), LEN.upper));
    const foreA = armA + elA;
    const wr = add(el, scl(down(foreA), LEN.fore));
    const hc = add(wr, scl(down(foreA), LEN.hand * 0.55));
    return { armA, el, foreA, wr, hc };
  };
  const fa = arm(fShP, p.fSh + id.arm, p.fEl);
  const ba = arm(bShP, p.bSh - id.arm * 0.7, p.bEl);

  const side1: P2 = [Math.cos(rad(L1)), Math.sin(rad(L1))];
  const hipW = LEN.hipW * (1 + stout * 0.15);
  const fHip = add(pel, scl(side1, (-hipW / 2) * (1 - 0.3 * turn)));
  const bHip = add(pel, scl(side1, (hipW / 2) * (1 - 0.6 * turn)));
  const fl = ik(fHip, [p.fFoot[0], -LEN.ankle - p.fFoot[1]], LEN.thigh, LEN.shin);
  const bl = ik(bHip, [p.bFoot[0], -LEN.ankle - p.bFoot[1]], LEN.thigh, LEN.shin);

  return {
    pel, c1, c2, nk, head, leanTorso, leanHead, turn,
    fShP, fElP: fa.el, fWr: fa.wr, fHandC: fa.hc, fForeA: fa.foreA, fArmA: fa.armA,
    bShP, bElP: ba.el, bWr: ba.wr, bHandC: ba.hc, bForeA: ba.foreA, bArmA: ba.armA,
    fHip, fKnee: fl.knee, fAnk: fl.ank, bHip, bKnee: bl.knee, bAnk: bl.ank,
  };
}

/** body x used to drive follow-through springs */
const bodyX = (p: PoseKey) =>
  p.px + Math.sin(rad(p.spine)) * LEN.spine + Math.sin(rad(p.spine + p.chest)) * LEN.chest;

/** stateless damped spring: how far the body has moved away from where it recently was (with overshoot) */
function followThrough(keys: RigKey[], f: number): number {
  const x0 = bodyX(sampleRig(keys, f).pose);
  let acc = 0;
  let norm = 0;
  for (let i = 1; i <= 14; i++) {
    const w = Math.exp(-i / 5);
    acc += w * Math.cos(i * 0.4) * (bodyX(sampleRig(keys, f - i).pose) - x0);
    norm += w;
  }
  return acc / norm;
}

function blinkAt(seed: number, f: number): number {
  const period = 96;
  const blk = Math.floor((f + seed * 37) / period);
  const start = blk * period - seed * 37 + 18 + hash(blk + seed) * 52;
  const d = Math.abs(f - start);
  const one = d < 3.5 ? 1 - d / 3.5 : 0;
  // occasional double blink
  const s2 = start + 9;
  const d2 = Math.abs(f - s2);
  const two = hash(blk * 3 + seed) > 0.7 && d2 < 3 ? 1 - d2 / 3 : 0;
  return Math.max(one, two);
}

// ---------------------------------------------------------------- drawing helpers (local coords)
type G = CanvasRenderingContext2D;
const OL = 5.5;

function smoothPath(g: G, pts: P2[], close = true) {
  const n = pts.length;
  const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath();
  if (close) {
    const m0 = mid(pts[n - 1], pts[0]);
    g.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    g.closePath();
  } else {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(pts[i], pts[i + 1]);
      g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    g.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}

function blob(g: G, pts: P2[], fill: string | CanvasGradient, ol = OL) {
  smoothPath(g, pts, true);
  g.fillStyle = fill;
  g.fill();
  if (ol > 0) {
    g.lineWidth = ol * 2;
    g.strokeStyle = INK;
    g.lineJoin = "round";
    g.stroke();
    // re-fill to keep outline outside only
    smoothPath(g, pts, true);
    g.fillStyle = fill;
    g.fill();
  }
}

function capsule(g: G, pts: P2[], w: number, col: string, ol = OL) {
  g.lineCap = "round";
  g.lineJoin = "round";
  const path = () => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  };
  if (ol > 0) {
    path();
    g.strokeStyle = INK;
    g.lineWidth = w + ol * 2;
    g.stroke();
  }
  path();
  g.strokeStyle = col;
  g.lineWidth = w;
  g.stroke();
}

function ell(g: G, cx: number, cy: number, rx: number, ry: number, fill: string, ol = 0, rot = 0) {
  g.beginPath();
  g.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (ol > 0) {
    g.lineWidth = ol;
    g.strokeStyle = INK;
    g.stroke();
  }
}

function linGrad(g: G, a: P2, b: P2, c0: string, c1: string) {
  const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
  gr.addColorStop(0, c0);
  gr.addColorStop(1, c1);
  return gr;
}

function perp(a: P2, b: P2, w: number): [P2, P2] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w;
  const ny = (dx / l) * w;
  return [[nx, ny], [-nx, -ny]];
}

// ---------------------------------------------------------------- body parts
function drawCloak(g: G, s: Skel, pal: RigPalette, spring: number, f: number, seed: number, lightX: number) {
  const segs = 5;
  const segL = 118;
  const wind = (i: number) => Math.sin(f * 0.07 + seed + i * 0.8) * (2 + i * 1.2) + Math.sin(f * 0.13 + i) * 1.2;
  // back edge (trailing) and inner edge (hidden behind body)
  const back: P2[] = [];
  const inner: P2[] = [];
  let pb: P2 = add(s.c2, [-LEN.shW * 0.42, 6]);
  let pi: P2 = add(s.c2, [LEN.shW * 0.2, 12]);
  back.push(pb);
  inner.push(pi);
  for (let i = 0; i < segs; i++) {
    const k = (i + 1) / segs;
    const ang = clamp(-8 - s.leanTorso * 0.35 + spring * 0.5 * (0.4 + k) + wind(i) - k * 6, -85, 30);
    pb = add(pb, scl(down(ang - 6 * k), segL));
    pi = add(pi, scl(down(ang * 0.55 + 2), segL * 0.98));
    back.push(pb);
    inner.push(pi);
  }
  const hemMid: P2 = [(pb[0] + pi[0]) / 2, Math.max(pb[1], pi[1]) + 18 + Math.sin(f * 0.11 + seed) * 6];
  const pts: P2[] = [...inner, hemMid, ...back.slice().reverse()];
  const gr = linGrad(g, [s.c2[0] - 160 * lightX, s.c2[1]], [s.c2[0] + 160 * lightX, s.c2[1] + 300], shade(pal.cloak, 0.78), shade(pal.cloak, 0.52));
  blob(g, pts, gr);
  // lining glimpse on the trailing edge
  g.save();
  smoothPath(g, pts, true);
  g.clip();
  capsule(g, back, 22, pal.lining, 0);
  capsule(g, back.map((q) => add(q, [10, 0]) as P2), 5, pal.accent, 0);
  g.restore();
}

function drawBoot(g: G, knee: P2, ank: P2, pal: RigPalette, lift: number) {
  const toe: P2 = add(ank, [40, LEN.ankle - 6 - lift * 0.2]);
  const heel: P2 = add(ank, [-14, LEN.ankle - 4]);
  capsule(g, [knee, ank], 34, shade(pal.robe, 0.9));
  blob(g, [add(ank, [-18, -36]), add(ank, [16, -30]), add(toe, [6, -6]), toe, heel], pal.boots, OL);
  capsule(g, [add(ank, [-16, -30]), add(ank, [18, -26])], 6, pal.accent, 0);
}

function drawSkirt(g: G, s: Skel, pal: RigPalette, spring: number, f: number, seed: number, lightX: number) {
  const hemT = 0.62;
  const fh: P2 = [lerp(s.fKnee[0], s.fAnk[0], hemT), lerp(s.fKnee[1], s.fAnk[1], hemT)];
  const bh: P2 = [lerp(s.bKnee[0], s.bAnk[0], hemT), lerp(s.bKnee[1], s.bAnk[1], hemT)];
  const xs = [s.fKnee[0], s.bKnee[0], fh[0], bh[0]];
  const flut = spring * 0.35 + Math.sin(f * 0.12 + seed) * 4;
  const hemY = Math.max(fh[1], bh[1]) + 6;
  const front: P2 = [Math.max(...xs) + 30 + Math.max(0, -flut) * 0.3, hemY - 6];
  const backP: P2 = [Math.min(...xs) - 30 + Math.min(0, flut), hemY - 10];
  const waistF = add(s.bHip, [16, -26]);
  const waistB = add(s.fHip, [-16, -26]);
  const midHem: P2 = [(front[0] + backP[0]) / 2 + flut * 0.4, hemY + 12];
  const pts: P2[] = [waistB, add(s.fHip, [-30, 40]), backP, midHem, front, add(s.bHip, [30, 40]), waistF];
  blob(g, pts, linGrad(g, [s.pel[0] - 90 * lightX, s.pel[1]], [s.pel[0] + 90 * lightX, hemY], shade(pal.robe, 1.15), shade(pal.robe, 0.8)));
  // fold lines
  g.strokeStyle = shade(pal.robe, 0.6);
  g.lineWidth = 4;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(s.pel[0] + 6, s.pel[1] + 30);
  g.quadraticCurveTo(s.pel[0] + 14 + flut * 0.3, (s.pel[1] + hemY) / 2, midHem[0] + 10, hemY - 8);
  g.stroke();
}

function drawTorso(g: G, s: Skel, pal: RigPalette, lightX: number) {
  const side: P2 = [Math.cos(rad(s.leanTorso)), Math.sin(rad(s.leanTorso))];
  const neckL = add(s.c2, scl(side, -22));
  const neckR = add(s.c2, scl(side, 24));
  const pts: P2[] = [add(s.fHip, [-10, -8]), add(s.fShP, [-14, 6]), add(neckL, [0, -4]), add(neckR, [0, -4]), add(s.bShP, [12, 8]), add(s.bHip, [10, -8])];
  blob(g, pts, linGrad(g, [s.c1[0] - 90 * lightX, s.c1[1]], [s.c1[0] + 90 * lightX, s.c1[1]], shade(pal.cloak, 1.12), shade(pal.cloak, 0.72)));
  // gold V trim down the chest
  const vTop: P2 = add(s.c2, scl(side, 2 + s.turn * 18));
  const vBot = add(s.c1, scl(side, s.turn * 16));
  capsule(g, [add(neckL, [4, 2]), vBot, add(neckR, [-4, 2])], 7, pal.accent, 0);
  capsule(g, [vTop, vBot], 3, shade(pal.accent, 0.7), 0);
  // sash
  const sa = add(s.pel, scl(up(s.leanTorso - s.leanTorso * 0.5), 16));
  const sideP: P2 = [Math.cos(rad(s.leanTorso * 0.5)), Math.sin(rad(s.leanTorso * 0.5))];
  capsule(g, [add(sa, scl(sideP, -48)), add(sa, scl(sideP, 52))], 18, pal.accent, 3);
  ell(g, sa[0] + 14 + s.turn * 10, sa[1], 9, 9, shade(pal.accent, 0.75), 3);
}

function drawHand(g: G, c: P2, ang: number, shape: HandShape, pal: RigPalette) {
  const dir = down(ang);
  const sk = pal.skin;
  const r = 15;
  if (shape === "open") {
    for (let i = 0; i < 4; i++) {
      const a = ang + (i - 1.5) * 16;
      const d = down(a);
      capsule(g, [add(c, scl(d, 6)), add(c, scl(d, 30 - Math.abs(i - 1.5) * 3))], 8, sk, 3);
    }
    capsule(g, [c, add(c, scl(down(ang - 62), 22))], 9, sk, 3);
    ell(g, c[0], c[1], r, r * 0.95, sk, 4);
  } else if (shape === "point") {
    capsule(g, [c, add(c, scl(dir, 34))], 8, sk, 3);
    ell(g, c[0], c[1], r, r, sk, 4);
  } else if (shape === "fist") {
    ell(g, c[0], c[1], r + 1, r - 1, sk, 4, rad(-ang));
    capsule(g, [add(c, scl(down(ang + 90), 8)), add(c, scl(down(ang - 90), 8))], 3, shade(sk, 0.75), 0);
  } else if (shape === "grip") {
    ell(g, c[0], c[1], r, r, sk, 4);
    capsule(g, [add(c, scl(down(ang - 50), 6)), add(c, scl(down(ang - 40), 18))], 8, sk, 3);
  } else {
    capsule(g, [add(c, scl(dir, -2)), add(c, scl(dir, 14))], 22, sk, 4);
  }
}

function drawArm(g: G, sh: P2, el: P2, wr: P2, armA: number, foreA: number, handC: P2, shape: HandShape, pal: RigPalette, far: boolean) {
  const sleeve = far ? shade(pal.cloak, 0.66) : shade(pal.cloak, 1.02);
  capsule(g, [sh, el], 44, sleeve);
  // bell sleeve: narrow at elbow, flared at wrist
  const [n1] = perp(el, wr, 20);
  const [n2] = perp(el, wr, 32);
  const wrO = add(wr, scl(down(foreA), -4));
  const pts: P2[] = [add(el, n1), add(wrO, n2), add(wrO, scl(n2, -1)), add(el, scl(n1, -1))];
  blob(g, pts, sleeve);
  ell(g, el[0], el[1], 22, 22, sleeve, 0);
  drawHand(g, handC, foreA, shape, pal);
  // gold cuff
  capsule(g, [add(wrO, scl(n2, 0.95)), add(wrO, scl(n2, -0.95))], 7, pal.accent, 3);
}

function drawHead(g: G, s: Skel, pal: RigPalette, face: FaceKey, blink: number, spring: number, f: number, seed: number, lightX: number) {
  const rx = LEN.headRx;
  const ry = LEN.headRy;
  g.save();
  g.translate(s.head[0], s.head[1]);
  g.rotate(rad(s.leanHead));
  const t = s.turn;
  const shift = t * rx * 0.3;

  // hood back
  blob(g, [[-rx * 1.28, ry * 0.2], [-rx * 1.18, -ry * 0.92], [-rx * 0.1, -ry * 1.3], [rx * 1.0, -ry * 1.0], [rx * 1.18, -ry * 0.1], [rx * 1.0, ry * 0.85], [-rx * 0.4, ry * 1.12], [-rx * 1.2, ry * 0.95]],
    linGrad(g, [-rx * lightX, -ry], [rx * lightX, ry], shade(pal.cloak, 1.05), shade(pal.cloak, 0.7)));

  // hair locks (follow-through)
  const sw = clamp(spring * 0.25, -18, 18) + Math.sin(f * 0.09 + seed) * 3;
  capsule(g, [[shift - rx * 0.62, -ry * 0.35], [shift - rx * 0.78 + sw * 0.3, ry * 0.5], [shift - rx * 0.7 + sw, ry * 1.05]], 20, pal.hair);
  capsule(g, [[shift + rx * 0.66, -ry * 0.3], [shift + rx * 0.8 + sw * 0.3, ry * 0.35], [shift + rx * 0.62 + sw * 0.8, ry * 0.8]], 16, pal.hair);

  // face shape (jaw tapers to a chin that leans toward facing with turn)
  const facePts: P2[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    let x = Math.cos(a) * rx * 0.84;
    let y = Math.sin(a) * ry * 0.86;
    if (y > 0) {
      const k = y / (ry * 0.86);
      x *= 1 - 0.38 * k * k;
      x += t * 10 * k;
      y *= 1 + 0.08 * k;
    }
    x += shift * 0.45 - (x < 0 ? t * 6 : 0);
    facePts.push([x, y + 4]);
  }
  blob(g, facePts, linGrad(g, [-rx * lightX, 0], [rx * lightX, 0], shade(pal.skin, 1.04), shade(pal.skin, 0.84)), 4.5);

  // fringe
  blob(g, [[shift - rx * 0.78, -ry * 0.25], [shift - rx * 0.55, -ry * 0.78], [shift + rx * 0.3, -ry * 0.88], [shift + rx * 0.8, -ry * 0.45], [shift + rx * 0.35, -ry * 0.42], [shift, -ry * 0.25], [shift - rx * 0.35, -ry * 0.46]], pal.hair, 4);

  // eyes
  const eyeY = ry * 0.08 + face.lookY * 0;
  const eyes: Array<{ x: number; w: number; near: boolean }> = [
    { x: shift - 27 * (1 - 0.12 * t), w: 1, near: true },
    { x: shift + 27 * (1 - 0.42 * t), w: 1 - 0.38 * t, near: false },
  ];
  const lid = clamp(Math.max(face.lid, blink), 0, 1);
  const browEnds: Array<[P2, P2]> = [];
  for (const e of eyes) {
    const ex = e.x;
    const erx = 15 * e.w;
    const ery = 19;
    g.save();
    g.beginPath();
    g.ellipse(ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    g.fillStyle = "#ffffff";
    g.fill();
    g.clip();
    const ix = ex + face.lookX * 5 * e.w + t * 2;
    const iy = eyeY + face.lookY * 4 + 2;
    ell(g, ix, iy, 11 * e.w, 12.5, pal.iris);
    ell(g, ix, iy + 2, 7 * e.w, 8, shade(pal.iris, 0.55));
    ell(g, ix, iy, 5 * face.pupil * e.w, 5.6 * face.pupil, "#120d16");
    ell(g, ix - 3 * e.w, iy - 5, 3.2, 3.2, "#ffffff");
    // lids
    g.fillStyle = shade(pal.skin, 0.9);
    g.fillRect(ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, (ery * 2 + 4) * lid);
    g.fillRect(ex - erx - 2, eyeY + ery + 2 - ery * 0.9 * face.squint, erx * 2 + 4, ery);
    g.restore();
    // lash line follows the lid
    const ly = eyeY - ery + ery * 2 * lid;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(ex - erx - 2, ly + 3);
    g.quadraticCurveTo(ex, ly - 4 * (1 - lid), ex + erx + 3, ly + 1);
    g.stroke();
    // brows (inner end is toward the middle of the face)
    const inner = e.near ? 1 : -1;
    const by = eyeY - ery - 12 - face.browY * 9;
    const ia = rad(face.browA) * inner;
    const bx0 = ex - inner * erx * 0.9;
    const bx1 = ex + inner * erx * 1.0;
    const tilt = Math.tan(ia) * erx;
    capsule(g, [[bx0, by + tilt * 0.4], [bx1, by - tilt * 0.6]], 7, pal.hair, 0);
    if (pal.brow) browEnds.push([[bx0, by + tilt * 0.4], [bx1, by - tilt * 0.6]]);
  }
  // Taranom's joined brow: one unbroken line across the bridge of the nose
  if (pal.brow && browEnds.length === 2) {
    let best: [P2, P2] = [browEnds[0][0], browEnds[1][0]];
    let bd = 1e9;
    for (const pa of browEnds[0]) for (const pb of browEnds[1]) {
      const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
      if (d < bd) { bd = d; best = [pa, pb]; }
    }
    capsule(g, [best[0], best[1]], 6, pal.hair, 0);
  }

  // tears on sorrow (worried brows + frown): a wet streak and a drop that slides down the cheek
  const tear = clamp((face.browA - 12) / 8, 0, 1) * clamp((-face.smile - 0.35) / 0.2, 0, 1);
  if (tear > 0.05) {
    for (const e of eyes) {
      const tx = e.x + (e.near ? -4 : 4) * e.w;
      const top = eyeY + 17;
      g.save();
      g.globalAlpha = 0.75 * tear;
      g.strokeStyle = "#bfe6ff";
      g.lineWidth = 5 * e.w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(tx, top);
      g.quadraticCurveTo(tx - 2, top + 22, tx + 1, top + 40);
      g.stroke();
      const cyc = ((f * 0.9 + seed * 13 + (e.near ? 0 : 17)) % 46) / 46;
      const dy = top + 6 + cyc * 52;
      g.globalAlpha = tear * (1 - cyc * 0.6);
      g.beginPath();
      g.ellipse(tx + 1, dy, 4.5 * e.w, 6.5, 0, 0, Math.PI * 2);
      g.fillStyle = "#d8f1ff";
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(tx - 0.5, dy - 2, 1.6, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  // nose
  g.strokeStyle = shade(pal.skin, 0.62);
  g.lineWidth = 4;
  g.beginPath();
  const nx = shift + 6 + t * 14;
  g.moveTo(nx - 2, eyeY + 16);
  g.quadraticCurveTo(nx + 7, eyeY + 28, nx - 3, eyeY + 31);
  g.stroke();

  // mouth
  const mx = shift + t * 7;
  const my = eyeY + 48;
  const mw = 16 * face.mouthW;
  const curve = -face.smile * 7;
  if (face.open > 0.06) {
    const oh = 4 + face.open * 18;
    g.beginPath();
    g.moveTo(mx - mw, my);
    g.quadraticCurveTo(mx, my + curve - 3, mx + mw, my);
    g.quadraticCurveTo(mx, my + oh * 2 + curve, mx - mw, my);
    g.fillStyle = "#4a1723";
    g.fill();
    g.lineWidth = 3.5;
    g.strokeStyle = INK;
    g.stroke();
    ell(g, mx, my + oh * 1.1 + curve * 0.5, mw * 0.5, oh * 0.4, "#e86e78");
  } else {
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(mx - mw, my - curve * 0.2);
    g.quadraticCurveTo(mx, my + curve, mx + mw, my - curve * 0.2);
    g.stroke();
  }
  // cheek warmth
  g.globalAlpha = 0.18;
  ell(g, shift - 34, eyeY + 30, 13, 7, "#e0606a");
  ell(g, shift + 30 * (1 - 0.4 * t), eyeY + 30, 10 * (1 - 0.4 * t), 6, "#e0606a");
  g.globalAlpha = 1;

  // hood rim (lined) framing the face
  g.lineCap = "round";
  g.strokeStyle = INK;
  g.lineWidth = 34;
  g.beginPath();
  g.ellipse(shift * 0.4, -6, rx * 1.02, ry * 1.04, 0, rad(150), rad(390));
  g.stroke();
  g.strokeStyle = pal.lining;
  g.lineWidth = 24;
  g.stroke();
  g.strokeStyle = pal.accent;
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(shift * 0.4, -6, rx * 1.14, ry * 1.15, 0, rad(155), rad(385));
  g.stroke();
  g.restore();
}

function drawGlow(g: G, c: P2, amt: number, col: string, f: number) {
  if (amt <= 0.02) return;
  const r = 40 + 60 * amt + Math.sin(f * 0.6) * 6 * amt;
  g.save();
  g.globalCompositeOperation = "lighter";
  const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
  gr.addColorStop(0, `rgba(255,255,255,${0.9 * amt})`);
  gr.addColorStop(0.25, hexA(col, 0.75 * amt));
  gr.addColorStop(1, hexA(col, 0));
  g.fillStyle = gr;
  g.beginPath();
  g.arc(c[0], c[1], r, 0, Math.PI * 2);
  g.fill();
  // orbiting sparks
  for (let i = 0; i < 5; i++) {
    const a = f * 0.22 + (i * Math.PI * 2) / 5;
    const rr = r * (0.55 + 0.15 * Math.sin(f * 0.3 + i));
    ell(g, c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.7, 3.5 * amt, 3.5 * amt, hexA("#ffffff", amt));
  }
  g.restore();
}

export function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1)})`;
}

// ---------------------------------------------------------------- public API
export interface RigDrawOpts {
  /** horizontal light direction in screen space: -1 = light from the left (default), 1 = from the right */
  light?: number;
  trails?: boolean;
  shadow?: boolean;
  /** extra mouth opening (lip-sync) 0..1 */
  talk?: number;
  /** skip the additive hand glow (when the host renders glow as a separate soft FX card) */
  noGlow?: boolean;
}

/** Glow amounts at frame f (for hosts that render glow separately). */
export function rigGlowAt(actor: RigActor, f: number): { near: number; far: number } {
  const { pose } = sampleRig(actor.keys, f);
  return { near: pose.glow, far: pose.bGlow };
}

/** World-space (canvas units) position of the near hand at frame f — for attaching FX. */
export function rigHandPos(actor: RigActor, f: number, which: "near" | "far" = "near"): P2 {
  const { pose } = sampleRig(actor.keys, f);
  const s = buildSkel(pose, f, actor.seed, palFor(actor.id, actor.costume).stout);
  const h = which === "near" ? s.fHandC : s.bHandC;
  const k = RIG_SCALE;
  const sq = pose.squash;
  return [300 + actor.facing * h[0] * k * (1 + 0.1 * sq), 975 + h[1] * k * (1 - 0.12 * sq)];
}

/** Draws the actor at frame f into the 600x1000 design space of `p`. */
export function drawRigActor(p: Pen, actor: RigActor, f: number, opts: RigDrawOpts = {}) {
  const g = p.g;
  const pal = palFor(actor.id, actor.costume);
  const d = actor.facing;
  const { pose, face: face0 } = sampleRig(actor.keys, f);
  const face = opts.talk ? { ...face0, open: Math.max(face0.open, opts.talk) } : face0;
  const s = buildSkel(pose, f, actor.seed, pal.stout);
  const spring = followThrough(actor.keys, f);
  const blink = blinkAt(actor.seed, f);
  const lightX = (opts.light ?? -1) * d; // light direction in local (mirrored) space
  const glowCol = actor.ringColor ?? (actor.id === "malik" ? "#ff3b6b" : "#2fc973");

  g.save();
  g.translate(300, 975);
  g.scale(d * RIG_SCALE * (1 + 0.1 * pose.squash), RIG_SCALE * (1 - 0.12 * pose.squash));

  if (opts.shadow !== false) {
    const sx = (s.fAnk[0] + s.bAnk[0]) / 2;
    const sw = Math.abs(s.fAnk[0] - s.bAnk[0]) / 2 + 90;
    g.save();
    g.globalAlpha = 0.32;
    ell(g, sx, 2, sw, 16, "#140e1a");
    g.restore();
  }

  drawCloak(g, s, pal, spring, f, actor.seed, lightX);
  drawArm(g, s.bShP, s.bElP, s.bWr, s.bArmA, s.bForeA, s.bHandC, pose.bHand, pal, true);
  drawBoot(g, s.bKnee, s.bAnk, pal, pose.bFoot[1]);
  drawBoot(g, s.fKnee, s.fAnk, pal, pose.fFoot[1]);
  drawSkirt(g, s, pal, spring, f, actor.seed, lightX);
  drawTorso(g, s, pal, lightX);
  capsule(g, [s.c2, s.nk], 30, shade(pal.skin, 0.85));
  drawHead(g, s, pal, face, blink, spring, f, actor.seed, lightX);

  // motion smear on the near arm when it moves fast
  if (opts.trails !== false) {
    const prev = buildSkel(sampleRig(actor.keys, f - 1).pose, f - 1, actor.seed, pal.stout);
    const speed = Math.hypot(s.fWr[0] - prev.fWr[0], s.fWr[1] - prev.fWr[1]);
    if (speed > 16) {
      const a = clamp((speed - 16) / 40, 0, 1);
      for (let i = 3; i >= 1; i--) {
        const q = buildSkel(sampleRig(actor.keys, f - i).pose, f - i, actor.seed, pal.stout);
        g.save();
        g.globalAlpha = (0.42 - i * 0.11) * a;
        capsule(g, [q.fElP, q.fWr, q.fHandC], 46 - i * 6, mix(pal.cloak, glowCol, 0.45), 0);
        g.restore();
      }
    }
  }
  drawArm(g, s.fShP, s.fElP, s.fWr, s.fArmA, s.fForeA, s.fHandC, pose.fHand, pal, false);
  if (!opts.noGlow) {
    drawGlow(g, s.bHandC, pose.bGlow, glowCol, f);
    drawGlow(g, s.fHandC, pose.glow, glowCol, f);
  }
  g.restore();
}
