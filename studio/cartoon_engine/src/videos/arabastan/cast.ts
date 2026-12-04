// Cast staging & Pool-cached sprite cards for "Tales of the Nine Rings"
// Zero per-frame Vector3 allocations (uses MathPool.V0), NOINK layer isolation, multiply contact shadows.
import * as THREE from "three";
import { NOINK } from "../../templates/bridge/ink";
import { cardShade, blobMaterial, CARD_K } from "../../templates/bridge/cardshade";
import { Pen, fxContact, fxShadow } from "../../templates/bridge/toon";
import { drawRigActor, rigGlowAt, rigHandPos, RigActor, RigKey } from "./rig";
import { drawCaptive, drawMage, drawMarid, drawRam, drawSage, drawShadow, drawSheep, drawSpirit, drawWolf } from "./extras";
import { actionFromLegacyPose, actionKeys, RigAction } from "./actions";
import { MathPool } from "../../templates/engine/math_pool";
import {
  CharacterExpr,
  CharacterId,
  CharacterPose,
  DrawCharOpts,
  Viseme,
  drawCharacter,
  fxDarkLightning,
  fxEmberSpark,
  fxEmeraldVortex,
  fxMote,
  fxObsidianSlash,
  fxRuneMandala,
  fxShockwave,
  fxStaffShatter,
} from "./toon";
import {
  EP02_CLIFF_PEAK,
  EP02_MALIK_DOOR,
  EP02_MALIK_DUEL,
  EP02_THRONE_SEAT,
  EP02_ZAYNA_DUEL,
  FPS,
  MALIK_RIGHT,
  MAYAR_RESCUE,
  MAYAR_VAULT,
  QAMARA_OASIS,
  SAMAWI_OASIS,
  V3,
  ZAYNA_CENTER,
  ZAYNA_LEFT,
  ZAYNA_RESCUE,
  ShotActorSpec,
  ShotDef,
  getRuntimeBundle,
  isSpeaking,
  shotAt,
  smootherstep,
  visemeAt,
} from "./story";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];

  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }

  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(e);
      }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00175;
const BODY = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;

  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: blank,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 2;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  bind() {
    const t = this.r?.tex;
    if (t) {
      this.mat.map = t;
      this.dmat.map = t;
    }
  }
}

export class Fx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;

  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({
      map: blank,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  use(soft: boolean) {
    this.mesh.material = soft ? this.soft : this.mat;
  }

  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 3;
    }
  }
}

export type Place = {
  key: string;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  scale?: number;
  size: [number, number, number];
};

export type FxPlace = {
  key: string;
  cw: number;
  ch: number;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  flat?: boolean;
  rot?: number;
  soft?: boolean;
};

export type Stage = { places: Place[]; fx: FxPlace[] };

const q = (v: number, n = 60) => Math.round(v * n) / n;
const hh = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const LID = [0.5, 1, 1, 0.5];
const lidAt = (f: number, seed: number): number => {
  let s = Math.round(-40 * hh(seed, 9));
  for (let n = 0; s <= f && n < 200; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(45 + 65 * hh(seed * 29 + n, 11));
  }
  return 0;
};

const tier = (d: number): [number, number, number] =>
  d < 1.8 ? [1500, 2500, 2.5] : d < 3.0 ? [1050, 1750, 1.75] : [750, 1250, 1.25];

function makeActorPlace(
  camPos: THREE.Vector3,
  id: CharacterId,
  pos: V3,
  opts: Omit<DrawCharOpts, "id">,
  scale = 1.0
): Place {
  MathPool.V0.set(pos[0], pos[1] + 1.0, pos[2]);
  const d = camPos.distanceTo(MathPool.V0);
  const [w, h, k] = tier(d);
  const cleanOpts: DrawCharOpts = {
    id,
    ...opts,
    look: q(opts.look ?? 0, 20),
    headTilt: q(opts.headTilt ?? 0, 10),
    gesturePhase: q(opts.gesturePhase ?? 0, 24),
    light: q(opts.light ?? -2.09, 8),
  };
  return {
    key: `${id}|${JSON.stringify(cleanOpts)}`,
    draw: (p) => drawCharacter(p, cleanOpts),
    x: pos[0],
    y: pos[1],
    z: pos[2],
    scale,
    size: [w, h, k],
  };
}

function addContactShadow(out: Stage, x: number, y: number, z: number, sc = 1.0) {
  out.fx.push({
    key: `blob|contact|#241726`,
    cw: 128,
    ch: 128,
    draw: (p) => fxContact(p, "#241726"),
    x,
    y: y + 0.015,
    z,
    w: 0.50 * sc,
    h: 0.36 * sc,
    flat: true,
    rot: 0,
  });
  out.fx.push({
    key: `blob|shadow|#4a344f`,
    cw: 128,
    ch: 256,
    draw: (p) => fxShadow(p, "#4a344f"),
    x: x - 0.16 * sc,
    y: y + 0.012,
    z: z + 0.08 * sc,
    w: 0.56 * sc,
    h: 0.92 * sc,
    flat: true,
    rot: 1.0,
  });
}

export function stageAt(f: number, camPos: THREE.Vector3): Stage {
  const out: Stage = { places: [], fx: [] };
  const s = shotAt(f);
  if (s.insert) return out;

  const t = f / FPS;
  const gPhase = (t * 0.85) % 1;
  const breathA = Math.sin(t * 2.1) * 0.8;
  const breathB = Math.sin(t * 2.1 + 1.5) * 0.7;

  // Depth-layered snow squall / hearth embers / emerald sparks across foreground & background
  const isWarmHearth = s.light === "warm";
  const isMystic = s.light === "mystic";
  const isAlert = s.light === "alert";

  const particleCol = isWarmHearth
    ? "rgba(255, 195, 95, "
    : isMystic
    ? "rgba(95, 255, 175, "
    : isAlert
    ? "rgba(255, 120, 105, "
    : "rgba(210, 238, 255, ";

  const isPlunge = s.name === "ep01_abyss_plunge";
  const plungeProgress = isPlunge ? Math.min(1, Math.max(0, (f - s.a) / Math.max(1, s.b - s.a - 1))) : 0;
  const plungeDrop = 2.40 * plungeProgress * plungeProgress;

  const particleCount = isPlunge ? 20 : s.world === "frost" && !isWarmHearth ? 14 : 9;
  for (let i = 0; i < particleCount; i++) {
    const isSnow = s.world === "frost" && !isWarmHearth && !isMystic && (isPlunge || i % 3 !== 0);
    const speedX = isSnow ? 0.34 : 0.10;
    const speedY = isPlunge ? 1.55 : isSnow ? -0.35 : 0.16;
    let dx = -1.2 + (((t * speedX + i * 0.43) % 2.4 + 2.4) % 2.4);
    const dy = (isPlunge ? -plungeDrop - 0.15 : 0.25) + (((t * speedY + i * 0.29) % 1.85 + 1.85) % 1.85);
    const dz = i % 4 === 0 ? 0.42 : -0.95 - (i % 3) * 0.35;
    if (dz > -0.35 && Math.abs(dx) < 0.34) {
      dx = dx >= 0 ? 0.36 + (i % 3) * 0.14 : -0.36 - (i % 3) * 0.14;
    }
    const a = 0.32 + 0.28 * Math.sin(t * 2.4 + i * 1.3);
    const sz = isSnow ? 0.026 : 0.036;
    out.fx.push({
      key: `mote|${particleCol}|${q(a, 10)}`,
      cw: 64,
      ch: 64,
      draw: (p) => fxMote(p, q(a, 10), particleCol),
      x: dx,
      y: dy,
      z: dz,
      w: sz,
      h: sz,
      soft: true,
    });
  }

  const pushActor = (
    id: CharacterId,
    pos: V3,
    expr: CharacterExpr,
    pose: CharacterPose,
    facing: -1 | 0 | 1,
    look: number,
    scale: number,
    seed: number,
    breath: number,
    ringColor = "#2fc973",
    wishesLeft = 3,
    skipShadow = false,
    backView = false,
    phaseOverride?: number,
    rivalStyle?: "emerald_foe" | "obsidian_foe",
    visemeOverride?: Viseme
  ) => {
    const sp = visemeOverride ? true : isSpeaking(f, id);
    const vis = (visemeOverride ?? (sp ? visemeAt(f, id) : "rest")) as Viseme;
    out.places.push(
      makeActorPlace(
        camPos,
        id,
        pos,
        {
          expr,
          pose,
          viseme: vis,
          speaking: sp,
          look,
          blink: lidAt(f, seed),
          facing,
          headTilt: breath,
          gesturePhase: phaseOverride ?? gPhase,
          ringColor,
          wishesLeft,
          backView,
          rivalStyle,
        },
        scale
      )
    );
    if (!skipShadow) {
      addContactShadow(out, pos[0], pos[1], pos[2], scale);
    }
  };

  if (s.rig ?? !!getRuntimeBundle().meta.rig_v2) {
    stageRig(out, s, f, camPos);
    return out;
  }

  switch (s.name) {
    // ---- Episode 1 Act I: The Sorceress & Her Husband ----
    case "ep01_hearth_wide":
      pushActor("zayna", ZAYNA_CENTER, "calm", "cast_hearth", 1, 0.15, 1.0, 1, breathA);
      break;

    case "ep01_zayna_magic_cu": {
      pushActor("zayna", ZAYNA_CENTER, "mystic", "cast_hearth", 0, 0.0, 1.0, 1, breathA);
      const bu = (t * 0.7) % 1;
      out.fx.push({
        key: `spark_hearth|${q(bu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 16), "#ffcf70", 8, 105, 190),
        x: 0.0,
        y: 0.94,
        z: -0.26,
        w: 0.72,
        h: 0.72,
      });
      break;
    }

    case "ep01_hearth_couple_wide":
      pushActor("zayna", ZAYNA_LEFT, "gentle", "warm_gaze", 1, 0.35, 1.0, 1, breathA);
      pushActor("malik", MALIK_RIGHT, "calm", "stand_shepherd", -1, -0.35, 1.03, 2, breathB);
      break;

    case "ep01_zayna_warm_gaze":
      // Clean OTS: Malik foreground right blurred back-of-hood/shoulder; Zayna tack-sharp left-center
      pushActor("malik", [0.24, -0.18, 0.50], "calm", "stand_shepherd", -1, -0.2, 1.03, 2, breathB, "#2fc973", 3, true, true);
      pushActor("zayna", [-0.24, 0.0, -0.58], "gentle", "warm_gaze", 1, 0.35, 1.0, 1, breathA);
      break;

    case "ep01_shepherd_shadow_cu": {
      const turnDark = f > s.a + Math.round((s.b - s.a) * 0.50);
      pushActor("malik", MALIK_RIGHT, turnDark ? "stern" : "calm", "stand_shepherd", -1, -0.25, 1.03, 2, breathB);
      break;
    }

    // ---- Episode 1 Act II: Betrayal on Mount Sulaym ----
    case "ep01_ridge_wide":
      pushActor("zayna", ZAYNA_LEFT, "calm", "stand_cloak", 1, 0.3, 1.0, 1, breathA);
      pushActor("malik", MALIK_RIGHT, "stern", "stand_shepherd", -1, -0.35, 1.03, 2, breathB);
      break;

    case "ep01_malik_shed_disguise": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      const expr = su > 0.4 ? "fierce" : "stern";
      pushActor("malik", MALIK_RIGHT, expr, "betray_shed", -1, -0.25, 1.03, 2, breathB, "#ff4a6e", 3, false, false, su);
      const bu = (t * 0.9) % 1;
      out.fx.push({
        key: `spark_shed|${q(bu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 16), "#ff4a6e", 10, 120, 210),
        x: MALIK_RIGHT[0],
        y: 1.05,
        z: MALIK_RIGHT[2] - 0.10,
        w: 0.95,
        h: 0.95,
      });
      break;
    }

    case "ep01_zayna_shock_cu":
      pushActor("zayna", ZAYNA_LEFT, "shock", "cliff_stumble", 1, 0.35, 1.0, 1, breathA);
      break;

    case "ep01_betrayal_ots": {
      // Clean OTS from behind Zayna's foreground indigo hood looking at lunging Malik
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      pushActor("zayna", [-0.24, -0.18, 0.50], "shock", "cliff_stumble", 1, 0.25, 1.0, 1, breathA, "#2fc973", 3, true, true);
      pushActor("malik", [0.24, 0.0, -0.58], "fierce", "betray_lunge", -1, -0.3, 1.03, 2, breathB, "#ff4a6e", 3, false, false, su);
      out.fx.push({
        key: `slash_ots|${q(su, 20)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxObsidianSlash(p, q(su, 20)),
        x: -0.06,
        y: 0.78,
        z: -0.18,
        w: 0.62,
        h: 0.62,
        soft: true,
      });
      break;
    }

    case "ep01_malik_strike_low": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      pushActor("malik", MALIK_RIGHT, "fierce", "betray_lunge", -1, -0.25, 1.03, 2, breathB, "#ff4a6e", 3, false, false, su);
      out.fx.push({
        key: `slash_low|${q(su, 20)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxObsidianSlash(p, q(su, 20)),
        x: MALIK_RIGHT[0] - 0.34,
        y: 0.92,
        z: MALIK_RIGHT[2] + 0.14,
        w: 0.68,
        h: 0.68,
        soft: true,
      });
      break;
    }

    case "ep01_cliff_recoil": {
      pushActor("zayna", ZAYNA_LEFT, "shock", "cliff_stumble", 1, 0.3, 1.0, 1, breathA);
      const bu = (t * 0.95) % 1;
      out.fx.push({
        key: `spark_recoil|${q(bu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 16), "#ff4a6e", 8, 100, 190),
        x: ZAYNA_LEFT[0] + 0.25,
        y: 0.94,
        z: ZAYNA_LEFT[2] - 0.12,
        w: 0.80,
        h: 0.80,
      });
      break;
    }

    case "ep01_abyss_plunge": {
      const u = Math.min(1, Math.max(0, (f - s.a) / Math.max(1, s.b - s.a - 1)));
      const yFall = 0.72 - 2.40 * u * u;
      const zFall = -0.20 + 0.14 * u;
      pushActor("zayna", [0.0, yFall, zFall], "shock", "cliff_fall", 0, 0.0, 1.0, 1, breathA - 12 + 24 * u, "#2fc973", 3, true);
      break;
    }

    // ---- Episode 1 Act III: Survival, Grief & Vow of Revenge ----
    case "ep01_snow_ruin_wide":
    case "ep01_zayna_kneel_grief":
      pushActor("zayna", ZAYNA_CENTER, "sorrow", "kneel_snow", 0, -0.15, 1.0, 1, breathA * 0.5);
      break;

    case "ep01_winters_beads":
      pushActor("zayna", ZAYNA_CENTER, "sorrow", "stand_beads", 0, -0.1, 1.0, 1, breathA);
      break;

    case "ep01_grief_to_resolve_cu":
      pushActor("zayna", ZAYNA_CENTER, "resolve", "stand_beads", 0, 0.0, 1.0, 1, breathA);
      break;

    case "ep01_vow_silhouette": {
      pushActor("zayna", ZAYNA_CENTER, "fierce", "stand_cloak", 1, 0.2, 1.0, 1, breathA);
      const bu = (t * 0.65) % 1;
      out.fx.push({
        key: `spark_vow|${q(bu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 16), "#2fc973", 6, 120, 195),
        x: 0.0,
        y: 1.02,
        z: -0.52,
        w: 0.85,
        h: 0.85,
      });
      break;
    }

    // ---- Episode 1 Act IV: The Chest & The Emerald Pact Ring ----
    case "ep01_door_chest_reveal":
    case "ep01_zayna_study_spell": {
      const expr = s.name === "ep01_door_chest_reveal" ? "mystic" : "resolve";
      pushActor("zayna", [-0.24, 0.0, -0.34], expr, "chest_magic", 1, 0.35, 1.0, 1, breathA);
      const bu = (t * 0.7) % 1;
      out.fx.push({
        key: `spark_chest|${q(bu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 16), "#e8b84b", 8, 95, 175),
        x: 0.30,
        y: 0.68,
        z: -0.16,
        w: 0.74,
        h: 0.74,
      });
      break;
    }

    case "ep01_raise_ring_reveal":
    case "ep01_pact_price_cu":
      pushActor(
        "zayna",
        ZAYNA_CENTER,
        s.name === "ep01_pact_price_cu" ? "fierce" : "mystic",
        "raise_emerald_ring",
        0,
        0.0,
        1.0,
        1,
        breathA,
        "#2fc973",
        3
      );
      break;

    // ---- Episode 1 Act V: Time for Revenge ----
    case "ep01_wish_one_summit": {
      pushActor("zayna", ZAYNA_CENTER, "fierce", "ember_wrath", 0, 0.0, 1.0, 1, breathA);
      const vu = (t * 0.85) % 1;
      out.fx.push({
        key: `vortex_em|${q(vu, 20)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmeraldVortex(p, q(vu, 20)),
        x: 0.0,
        y: 1.05,
        z: -0.48,
        w: 1.35,
        h: 1.35,
        soft: true,
      });
      break;
    }

    case "ep01_emerald_fire_sweep": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      // Zayna unleashes Wish One emerald fire, sweeping rival archmages off the peaks!
      pushActor("zayna", [0.0, 0.0, -0.32], "fierce", "ember_wrath", 0, 0.0, 1.0, 1, breathA);
      pushActor("malik", [-0.50 - 0.12 * su, 0.06 * su, -1.04], "shock", "cliff_stumble", 1, 0.25, 0.90, 4, breathB, "#2fc973", 3, false, false, undefined, "emerald_foe");
      pushActor("qamara", [0.50 + 0.12 * su, 0.06 * su, -1.08], "shock", "cliff_stumble", -1, -0.25, 0.90, 7, breathB, "#2fc973", 3, false, false, undefined, "obsidian_foe");
      const vu = (t * 0.9) % 1;
      out.fx.push({
        key: `vortex_sweep|${q(vu, 20)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmeraldVortex(p, q(vu, 20)),
        x: 0.0,
        y: 1.04,
        z: -0.58,
        w: 1.55,
        h: 1.55,
        soft: true,
      });
      out.fx.push({
        key: `spark_wrath|${q(vu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(vu, 16), "#3ef08e", 10, 120, 220),
        x: 0.0,
        y: 0.98,
        z: -0.48,
        w: 1.35,
        h: 1.35,
      });
      break;
    }

    case "ep01_ashes_and_two_wishes":
      // 1 wish used, 2 emerald wish orbs still burning brightly!
      pushActor("zayna", ZAYNA_CENTER, "stern", "raise_emerald_ring", 1, 0.35, 1.0, 1, breathA, "#2fc973", 2);
      break;

    case "ep01_gaze_toward_malik":
      // Distinct dramatic close-up gaze toward Malik's distant fortress (stand_ring, NOT duplicate raise_emerald_ring)
      pushActor("zayna", ZAYNA_CENTER, "fierce", "stand_ring", 1, 0.45, 1.0, 1, breathA, "#2fc973", 2);
      break;

    // ---- Episode 2 Act I: Hook & Environment Sweep ----
    case "ep02_summit_crane_sweep":
    case "ep02_chamber_reveal_pan":
    case "ep02_throne_hero_low": {
      const expr = s.name === "ep02_throne_hero_low" ? "stern" : "calm";
      pushActor("zayna", EP02_THRONE_SEAT, expr, "throne_calm", 0, 0.0, 1.0, 1, breathA, "#2fc973", 2);
      const vu = (t * 0.68) % 1;
      out.fx.push({
        key: `ep02_throne_vortex|${q(vu, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmeraldVortex(p, q(vu, 24)),
        x: EP02_THRONE_SEAT[0] + 0.25,
        y: EP02_THRONE_SEAT[1] + 0.90,
        z: EP02_THRONE_SEAT[2] - 0.02,
        w: 0.42,
        h: 0.42,
        soft: true,
      });
      break;
    }

    case "ep02_throne_ring_cu": {
      pushActor("zayna", EP02_THRONE_SEAT, "serene", "raise_emerald_ring", 0, 0.0, 1.0, 1, breathA, "#2fc973", 2);
      const vu = (t * 0.75) % 1;
      out.fx.push({
        key: `ep02_ring_vortex|${q(vu, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmeraldVortex(p, q(vu, 24)),
        x: EP02_THRONE_SEAT[0] + 0.16,
        y: EP02_THRONE_SEAT[1] + 1.04,
        z: EP02_THRONE_SEAT[2] - 0.12,
        w: 0.84,
        h: 0.84,
        soft: true,
      });
      break;
    }

    // ---- Episode 2 Act II: Anticipation & Choice ----
    case "ep02_malik_shadow_enter": {
      const su = smootherstep(s.a, s.b, f);
      const mx = 0.64 - 0.26 * su;
      const mz = 0.12 - 0.26 * su;
      pushActor("zayna", EP02_THRONE_SEAT, "calm", "throne_calm", 0, 0.0, 1.0, 1, breathA, "#2fc973", 2);
      pushActor("malik", [mx, 0.0, mz], "stern", "walk_stride", -1, -0.25, 1.03, 2, breathB, "#ff4a6e", 3, false, false, (su * 1.4) % 1);
      break;
    }

    case "ep02_malik_freeze_cu": {
      const expr: CharacterExpr = f >= 429 ? "shock" : "stern";
      const visOv: Viseme | undefined = f === 429 || f === 430 ? "mbp" : f === 431 || f === 432 ? "u" : undefined;
      pushActor("malik", EP02_MALIK_DOOR, expr, "stand_staff", -1, -0.25, 1.03, 2, breathB, "#ff4a6e", 3, false, false, undefined, undefined, visOv);
      break;
    }

    case "ep02_throne_confront_ots":
      // OTS from behind Malik's foreground cloaked shoulder toward poised Zayna on Obsidian Throne
      pushActor("malik", [-0.34, -0.30, 0.46], "shock", "stand_staff", 1, 0.20, 1.03, 2, breathB, "#ff4a6e", 3, true, true);
      pushActor("zayna", EP02_THRONE_SEAT, "smirk", "throne_calm", -1, -0.22, 1.0, 1, breathA, "#2fc973", 2);
      break;

    case "ep02_zayna_refuse_cu":
      pushActor("zayna", ZAYNA_CENTER, "resolve", "stand_cloak", 0, 0.0, 1.0, 1, breathA, "#2fc973", 2);
      break;

    case "ep02_duel_standoff_wide":
      pushActor("zayna", EP02_ZAYNA_DUEL, "fierce", "stand_command", 1, 0.35, 1.0, 1, breathA, "#2fc973", 2);
      pushActor("malik", EP02_MALIK_DUEL, "fierce", "stand_staff", -1, -0.35, 1.03, 2, breathB, "#ff4a6e");
      break;

    // ---- Episode 2 Act III: Stimulating Duel & Spell Clash ----
    case "ep02_zayna_forged_magic": {
      pushActor("zayna", EP02_ZAYNA_DUEL, "fierce", "duel_cast_emerald", 1, 0.30, 1.0, 1, breathA, "#2fc973", 2);
      const vu = (t * 0.80) % 1;
      out.fx.push({
        key: `ep02_mandala_forge|${q(vu, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxRuneMandala(p, q(vu, 24)),
        x: EP02_ZAYNA_DUEL[0] + 0.36,
        y: 0.96,
        z: EP02_ZAYNA_DUEL[2] + 0.08,
        w: 0.54,
        h: 0.54,
        soft: true,
      });
      break;
    }

    case "ep02_zayna_hands_vow_ots": {
      pushActor("zayna", [-0.38, -0.30, 0.48], "fierce", "duel_cast_emerald", 1, 0.25, 1.0, 1, breathA, "#2fc973", 2, true, true);
      pushActor("malik", [0.34, 0.0, -0.56], "fierce", "duel_cast_crimson", -1, -0.30, 1.03, 2, breathB, "#ff4a6e");
      const bu = (t * 0.9) % 1;
      out.fx.push({
        key: `ep02_ots_crimson|${q(bu, 20)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 20), "#ff3b6b", 8, 40, 105),
        x: -0.10,
        y: 1.08,
        z: -0.44,
        w: 0.24,
        h: 0.24,
      });
      break;
    }

    case "ep02_malik_crimson_cast": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      pushActor("malik", [0.46, 0.0, EP02_MALIK_DUEL[2]], "fierce", "duel_cast_crimson", -1, -0.28, 1.03, 2, breathB, "#ff4a6e", 3, false, false, su);
      out.fx.push({
        key: `ep02_dark_bolt_cast|${q(su, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxDarkLightning(p, q(su, 24), "#ffe8ef", "#ff3b6b", false),
        x: -0.22,
        y: 0.90,
        z: EP02_MALIK_DUEL[2] + 0.16,
        w: 0.72,
        h: 0.72,
        soft: true,
      });
      break;
    }

    case "ep02_zayna_parry_stance": {
      const vu = (t * 0.95) % 1;
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      pushActor("zayna", [-0.28, 0.0, EP02_ZAYNA_DUEL[2]], "fierce", "shield_parry", 1, 0.32, 1.0, 1, breathA, "#2fc973", 2);
      out.fx.push({
        key: `ep02_parry_mandala|${q(vu, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxRuneMandala(p, q(vu, 24)),
        x: 0.08,
        y: 0.96,
        z: EP02_ZAYNA_DUEL[2] + 0.16,
        w: 0.58,
        h: 0.58,
        soft: true,
      });
      out.fx.push({
        key: `ep02_parry_bolt|${q(su, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxDarkLightning(p, q(su, 24)),
        x: 0.30,
        y: 1.06,
        z: EP02_ZAYNA_DUEL[2] + 0.20,
        w: 0.52,
        h: 0.52,
        soft: true,
      });
      break;
    }

    case "ep02_clash_chamber_shock": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      const malikPose: CharacterPose = su > 0.30 ? "kneel_defeated" : "cliff_stumble";
      const malikX = 0.48 + 0.08 * Math.min(1, su * 1.8);
      pushActor("zayna", [-0.50, 0.0, EP02_ZAYNA_DUEL[2]], "fierce", "duel_cast_emerald", 1, 0.35, 1.0, 1, breathA, "#2fc973", 2);
      pushActor("malik", [malikX, 0.0, EP02_MALIK_DUEL[2]], "shock", malikPose, -1, -0.25, 1.03, 2, breathB, "#ff4a6e");
      out.fx.push({
        key: `ep02_shock_ring|${q(su, 32)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxShockwave(p, q(su, 32), "#7effbf"),
        x: 0.02,
        y: 0.96,
        z: -0.24,
        w: 0.96,
        h: 0.96,
        soft: true,
      });
      out.fx.push({
        key: `ep02_shock_mandala|${q((t * 0.9) % 1, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxRuneMandala(p, q((t * 0.9) % 1, 24)),
        x: -0.08,
        y: 0.96,
        z: -0.20,
        w: 0.50,
        h: 0.50,
        soft: true,
      });
      break;
    }

    case "ep02_malik_kneels_defeat": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      pushActor("malik", [0.40, 0.0, -0.42], "shock", "kneel_defeated", -1, -0.25, 1.03, 2, breathB, "#ff4a6e");
      out.fx.push({
        key: `ep02_defeat_sparks|${q(su, 24)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(su, 24), "#7effbf", 8, 95, 195),
        x: 0.28,
        y: 0.86,
        z: -0.32,
        w: 0.90,
        h: 0.90,
      });
      break;
    }

    // ---- Episode 2 Act IV: Emotional Punch & Reveal ----
    case "ep02_zayna_looks_down_ots":
      pushActor("zayna", [-0.30, -0.24, 0.48], "stern", "stand_cloak", 1, 0.25, 1.0, 1, breathA, "#2fc973", 2, true, true);
      pushActor("malik", [0.34, 0.0, -0.54], "sorrow", "kneel_defeated", -1, -0.28, 1.03, 2, breathB, "#ff4a6e");
      break;

    case "ep02_staff_shatter_strike": {
      const su = clampUnit((f - s.a) / Math.max(1, s.b - s.a));
      pushActor("zayna", [-0.46, 0.0, -0.34], "fierce", "duel_cast_emerald", 1, 0.35, 1.0, 1, breathA, "#2fc973", 2);
      pushActor("malik", [0.48, 0.0, -0.44], su > 0.24 ? "shock" : "fierce", "kneel_defeated", -1, -0.30, 1.03, 2, breathB, "#ff4a6e");
      out.fx.push({
        key: `ep02_staff_shatter|${q(su, 32)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxStaffShatter(p, q(su, 32)),
        x: 0.08,
        y: 0.66,
        z: -0.26,
        w: 0.56,
        h: 0.56,
        soft: true,
      });
      break;
    }

    case "ep02_malik_warning_cu":
      pushActor("malik", [0.40, 0.0, -0.42], "ominous", "kneel_defeated", -1, -0.22, 1.03, 2, breathB, "#ff4a6e");
      break;

    case "ep02_dunes_omen_pan": {
      const qExpr = s.actors?.[0]?.expr ?? "smirk";
      pushActor("qamara", [0.02, 0.0, -0.82], qExpr, "stand_ring", 0, 0.0, 1.02, 7, breathA, "#d4af37", 3);
      pushActor("sada", [-0.52, 0.0, -1.24], "stern", "stand_cloak", 1, 0.15, 0.94, 4, breathB, "#d4af37");
      pushActor("khitam", [0.54, 0.0, -1.28], "fierce", "stand_command", -1, -0.15, 0.94, 5, breathB, "#7af0ff");
      const bu = (t * 0.75) % 1;
      out.fx.push({
        key: `ep02_dunes_coven_sparks|${q(bu, 20)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 20), "#d4af37", 8, 95, 175),
        x: 0.14,
        y: 1.12,
        z: -1.05,
        w: 0.72,
        h: 0.72,
      });
      break;
    }

    case "ep02_zayna_resolve_turn":
      pushActor("zayna", ZAYNA_CENTER, "resolve", "stand_beads", 1, 0.35, 1.0, 1, breathA, "#2fc973", 2);
      break;

    // ---- Episode 2 Act V: Sweeping Horizon & Ep 3 Hook ----
    case "ep02_cliff_step_out": {
      const su = smootherstep(s.a, s.b, f);
      const zx = -0.50 + 0.50 * su;
      pushActor("zayna", [zx, 0.0, EP02_CLIFF_PEAK[2]], "resolve", "walk_stride", 1, 0.25, 1.0, 1, breathA, "#2fc973", 2, false, false, (su * 1.2) % 1);
      break;
    }

    case "ep02_cliff_overlook_horizon":
      pushActor("zayna", EP02_CLIFF_PEAK, "resolve", "cliff_overlook_back", 1, 0.20, 1.0, 1, breathA, "#2fc973", 2, false, true);
      break;

    case "ep02_two_wishes_lift":
      pushActor("zayna", EP02_CLIFF_PEAK, "serene", "raise_emerald_ring", 1, 0.35, 1.0, 1, breathA, "#2fc973", 2);
      break;

    case "ep02_storm_alone_cu":
      pushActor("zayna", EP02_CLIFF_PEAK, "stern", "stand_beads", 0, 0.0, 1.0, 1, breathA, "#2fc973", 2);
      break;

    case "ep02_coven_vow_hero": {
      pushActor("zayna", EP02_CLIFF_PEAK, "fierce", "stand_ring", 1, 0.30, 1.0, 1, breathA, "#2fc973", 2);
      const vu = (t * 0.80) % 1;
      out.fx.push({
        key: `ep02_coven_vortex|${q(vu, 36)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmeraldVortex(p, q(vu, 36)),
        x: EP02_CLIFF_PEAK[0] + 0.16,
        y: 1.04,
        z: EP02_CLIFF_PEAK[2] - 0.16,
        w: 0.92,
        h: 0.92,
        soft: true,
      });
      break;
    }

    // ---- Legacy Ep 1 / Ep 2-58 fallback cases ----
    case "dunes_cabin_fire_hook":
    case "zayna_emerald_cu":
    case "zayna_vow_cu":
    case "zayna_embers_ots":
      pushActor("zayna", ZAYNA_CENTER, "fierce", "stand_ring", s.name === "zayna_embers_ots" ? -1 : 0, 0.0, 1.0, 1, breathA);
      if (s.name === "zayna_emerald_cu" || s.name === "dunes_cabin_fire_hook") {
        const bu = (t * 0.7) % 1;
        out.fx.push({
          key: `spark_em|${q(bu, 16)}`,
          cw: 500,
          ch: 500,
          draw: (p) => fxEmberSpark(p, q(bu, 16), "#2fc973", 8, 120, 210),
          x: 0.0,
          y: 1.05,
          z: -0.48,
          w: 0.92,
          h: 0.92,
        });
      }
      break;

    case "frost_ridge_wide":
      pushActor("zayna", ZAYNA_LEFT, "shock", "stand_shock", 1, 0.3, 1.0, 1, breathA);
      pushActor("malik", MALIK_RIGHT, "stern", "stand_staff", -1, -0.35, 1.03, 2, breathB);
      break;

    case "zayna_cliff_shock":
      pushActor("zayna", ZAYNA_LEFT, "shock", "stand_shock", 1, 0.25, 1.0, 1, breathA);
      break;

    case "malik_cold_verdict":
      pushActor("malik", MALIK_RIGHT, "stern", "stand_staff", -1, -0.2, 1.03, 2, breathB);
      break;

    case "zayna_exile_cabin":
    case "zayna_beads_pact":
      pushActor("zayna", ZAYNA_CENTER, "resolve", "stand_beads", 0, 0.0, 1.0, 1, breathA);
      break;

    case "summit_cinders_wide": {
      pushActor("zayna", ZAYNA_CENTER, "fierce", "stand_command", 0, 0.0, 1.0, 1, breathA);
      const bu = (t * 0.9) % 1;
      out.fx.push({
        key: `spark_sum|${q(bu, 16)}`,
        cw: 500,
        ch: 500,
        draw: (p) => fxEmberSpark(p, q(bu, 16), "#ff6b4a", 10, 130, 220),
        x: 0.0,
        y: 1.15,
        z: -0.45,
        w: 1.1,
        h: 1.1,
      });
      break;
    }

    case "zayna_striding_dunes": {
      const u = smootherstep(s.a, s.b, f);
      const zx = -0.35 + 0.55 * u;
      pushActor("zayna", [zx, 0.0, -0.35], "resolve", "walk_stride", 1, 0.2, 1.0, 1, breathA);
      break;
    }

    case "ruins_vault_establish":
    case "mayar_chained_cu":
    case "mayar_glyph_halo":
      pushActor("mayar", MAYAR_VAULT, "sorrow", "kneel_chains", 0, 0.0, 0.95, 3, breathB);
      break;

    case "mayar_startled_cu":
      pushActor("mayar", MAYAR_VAULT, "shock", "kneel_chains", 0, -0.15, 0.95, 3, breathB);
      break;

    case "zayna_entrance_hero":
      pushActor("zayna", ZAYNA_RESCUE, "resolve", "stand_ring", 1, 0.25, 1.0, 1, breathA);
      break;

    case "zayna_mayar_two_shot":
    case "rune_chains_dissolve":
      pushActor("zayna", ZAYNA_RESCUE, "resolve", "stand_ring", 1, 0.35, 1.0, 1, breathA);
      pushActor("mayar", MAYAR_RESCUE, "mystic", s.name === "rune_chains_dissolve" ? "stand_cloak" : "kneel_chains", -1, -0.35, 0.95, 3, breathB);
      if (s.name === "rune_chains_dissolve") {
        const bu = (t * 0.8) % 1;
        out.fx.push({
          key: `spark_free|${q(bu, 16)}`,
          cw: 500,
          ch: 500,
          draw: (p) => fxEmberSpark(p, q(bu, 16), "#2fc973", 10, 110, 200),
          x: MAYAR_RESCUE[0],
          y: 0.95,
          z: MAYAR_RESCUE[2] + 0.06,
          w: 0.85,
          h: 0.85,
        });
      }
      break;

    case "mayar_free_stand":
      pushActor("mayar", MAYAR_RESCUE, "resolve", "stand_cloak", -1, -0.1, 0.95, 3, breathB);
      break;

    case "desert_caravan_tease":
      pushActor("qamara", QAMARA_OASIS, "smirk", "stand_ring", 1, 0.2, 1.0, 7, breathA, "#d4af37");
      pushActor("samawi", SAMAWI_OASIS, "stern", "stand_cloak", -1, -0.25, 1.45, 9, breathB, "#7ab8ff");
      break;

    case "zayna_final_gaze":
    case "emerald_spark_closeup":
      pushActor("zayna", ZAYNA_CENTER, "fierce", "stand_ring", 0, 0.0, 1.0, 1, breathA);
      break;

    default: {
      if (s.actors && s.actors.length > 0) {
        const uWalk = smootherstep(s.a, s.b, f);
        const hasTowering = s.actors.some((a) => a.id === "samawi" || (a.scale ?? 1) >= 1.25);
        const xSpread = hasTowering ? 0.56 : 0.52;
        s.actors.forEach((act, idx) => {
          const defaultScale = act.id === "samawi" ? 1.45 : act.id === "ghazala" ? 1.15 : act.id === "shabnam" ? 0.91 : 1.0;
          const defaultPos: V3 =
            s.actors!.length === 1
              ? ZAYNA_CENTER
              : idx === 0
              ? [-xSpread, 0.0, -0.36]
              : idx === 1
              ? [xSpread, 0.0, hasTowering && act.id === "samawi" ? -0.62 : -0.44]
              : [idx % 2 === 0 ? -0.78 : 0.78, 0.0, -0.72];
          const basePos = act.pos ?? defaultPos;
          const pose = act.pose ?? (act.id === "mirzam" ? "stand_flute" : act.id === "malik" || act.id === "ghazala" ? "stand_staff" : "stand_cloak");
          const isWalking = pose === "walk_stride";
          const walkDir: -1 | 1 = act.facing === -1 ? -1 : 1;
          const pos: V3 = isWalking
            ? [basePos[0] + (uWalk - 0.5) * 0.62 * walkDir, basePos[1], basePos[2]]
            : basePos;
          const facing = act.facing ?? (isWalking ? walkDir : s.actors!.length > 1 ? (idx === 0 ? 1 : -1) : 0);
          pushActor(
            act.id,
            pos,
            act.expr ?? (s.light === "alert" ? "fierce" : "resolve"),
            pose,
            facing,
            act.look ?? (facing === 1 ? 0.25 : facing === -1 ? -0.25 : 0.0),
            act.scale ?? defaultScale,
            idx * 3 + 1,
            idx % 2 === 0 ? breathA : breathB,
            act.ringColor ?? (s.light === "alert" ? "#ff5c84" : "#2fc973")
          );
        });
        if (s.light === "alert" || s.light === "mystic") {
          const bu = (t * 0.75) % 1;
          const spCol = s.light === "alert" ? "#ff6b4a" : "#2fc973";
          out.fx.push({
            key: `spark_ep_${s.id}|${q(bu, 16)}|${spCol}`,
            cw: 500,
            ch: 500,
            draw: (p) => fxEmberSpark(p, q(bu, 16), spCol, 8, 120, 210),
            x: 0.0,
            y: 1.05,
            z: -0.52,
            w: 0.95,
            h: 0.95,
          });
        }
      } else {
        pushActor("zayna", ZAYNA_CENTER, "resolve", "stand_ring", 0, 0.0, 1.0, 1, breathA);
      }
      break;
    }
  }

  return out;
}

function clampUnit(x: number): number {
  return Math.max(0, Math.min(1, x));
}


// ============================================================ v2 jointed rig staging
const VIS_OPEN: Record<string, number> = { rest: 0, mbp: 0.02, fv: 0.18, o: 0.7, u: 0.45, wq: 0.4, e: 0.5, ai: 0.85 };
const CHAR_SEED: Record<string, number> = {
  zayna: 3, malik: 5, taranom: 7, shabnam: 11, rasha: 13, shiraz: 17, mayar: 19, qamara: 23,
  sada: 29, khitam: 31, mirzam: 37, ghazala: 41, nayla: 43, samawi: 47,
};
const rigKeyCache = new Map<string, RigKey[]>();

const EXTRA_DRAW: Record<string, (p: Pen, f: number, seed: number, mode?: string, talk?: number) => void> = {
  sage: (p, f, seed, _m, talk) => drawSage(p, f, seed, talk ?? 0),
  ram: (p, f, seed, _m, talk) => drawRam(p, f, seed, talk ?? 0),
  marid: (p, f, seed, _m, talk) => drawMarid(p, f, seed, talk ?? 0),
  captive: (p, f, seed, mode) => drawCaptive(p, f, seed, mode),
  mage: (p, f, seed, mode) => drawMage(p, f, seed, mode),
  wolf: (p, f, seed, mode) => drawWolf(p, f, seed, mode),
  sheep: (p, f, seed) => drawSheep(p, f, seed),
  shadow: (p, f, seed) => drawShadow(p, f, seed),
  spirit: (p, f, seed) => drawSpirit(p, f, seed),
};

function stageExtras(out: Stage, s: ShotDef, f: number, camPos: THREE.Vector3) {
  (s.extras || []).forEach((e, i) => {
    const painter = EXTRA_DRAW[e.kind];
    if (!painter) return;
    const u = smootherstep(s.a, s.b, f);
    const x = e.x + (e.move ? e.move[0] * u : 0);
    const z = e.z + (e.move ? e.move[1] * u : 0);
    const y0 = e.y ?? 0;
    const yb = e.kind === "spirit" ? Math.sin(f * 0.09 + i * 1.7) * 0.06 : 0;
    const talkX = e.speaker && isSpeaking(f, e.speaker) ? q(VIS_OPEN[visemeAt(f, e.speaker)] ?? 0.3, 10) : 0;
    const sc = e.scale ?? (e.kind === "captive" ? 0.85 : e.kind === "marid" ? 1.2 : e.kind === "ram" ? 0.62 : e.kind === "sage" ? 1.0 : e.kind === "spirit" ? 0.7 : e.kind === "wolf" ? 0.82 : e.kind === "sheep" ? 0.5 : e.kind === "shadow" ? 1.25 : 0.95);
    const seed = e.seed ?? i * 3 + 1;
    const y = y0 + yb;
    const fq = Math.floor(f / 2) * 2; // extras animate on twos
    MathPool.V0.set(x, y + 0.6, z);
    const d = camPos.distanceTo(MathPool.V0);
    const [w, h, k] = d < 2.2 ? [900, 1500, 1.5] : d < 4 ? [600, 1000, 1.0] : [420, 700, 0.7];
    const flip = (e.facing ?? 1) === -1;
    out.places.push({
      key: `extra|${e.kind}|${e.mode ?? ""}|${seed}|${flip ? 1 : 0}|${fq}|${talkX}`,
      draw: (p) => {
        if (flip) {
          p.g.translate(600, 0);
          p.g.scale(-1, 1);
        }
        painter(p, fq, seed, e.mode, talkX);
      },
      x,
      y,
      z,
      scale: sc,
      size: [w, h, k],
    });
    if (e.kind !== "shadow" && e.kind !== "spirit" && e.kind !== "marid") addContactShadow(out, x, y, z, sc * (e.kind === "wolf" ? 1.3 : 1));
  });
}

function stageRig(out: Stage, s: ShotDef, f: number, camPos: THREE.Vector3) {
  stageExtras(out, s, f, camPos);
  if (s.actors && s.actors.length === 0) return;
  const actors: ShotActorSpec[] = s.actors && s.actors.length > 0 ? s.actors : [{ id: "zayna" }];
  const n = actors.length;
  const hasTowering = actors.some((a) => a.id === "samawi" || (a.scale ?? 1) >= 1.25);
  const xSpread = hasTowering ? 0.56 : 0.52;
  actors.forEach((act, idx) => {
    const defaultPos: V3 =
      n === 1 ? ZAYNA_CENTER : idx === 0 ? [-xSpread, 0.0, -0.36] : idx === 1 ? [xSpread, 0.0, -0.44] : [idx % 2 === 0 ? -0.78 : 0.78, 0.0, -0.72];
    const base = act.pos ?? defaultPos;
    const action = (act.action as RigAction | undefined) ?? actionFromLegacyPose(act.pose);
    const facing: 1 | -1 = act.facing === -1 ? -1 : act.facing === 1 ? 1 : n > 1 ? (idx === 0 ? 1 : -1) : 1;
    const expr = act.expr ?? (s.light === "alert" ? "fierce" : "resolve");
    const hold = !!(act as any).hold;
    const ck = `${s.id}|${s.a}|${s.b}|${idx}|${action}|${expr}|${act.hit ?? ""}|${hold}`;
    let keys = rigKeyCache.get(ck);
    if (!keys) {
      keys = actionKeys(action, s.a, s.b, expr, s.id + idx, act.hit, hold);
      rigKeyCache.set(ck, keys);
    }
    const actor: RigActor = { id: act.id, facing, seed: (CHAR_SEED[act.id] ?? 1) + idx * 7, keys, ringColor: act.ringColor?.startsWith("#") ? act.ringColor : undefined, costume: act.costume };
    let pos: V3 = base;
    if (action === "walk_in") {
      const u = smootherstep(s.a, s.b, f);
      pos = [base[0] + (u - 0.5) * 0.62 * facing, base[1], base[2]];
    }
    if (act.move) {
      const u = smootherstep(s.a, s.b, f);
      pos = [pos[0] + act.move[0] * u, pos[1], pos[2] + act.move[1] * u];
    }
    const flying = pos[1] > 0.05;
    if (flying) pos = [pos[0], pos[1] + Math.sin(f * 0.11 + idx) * 0.045, pos[2]];
    const scale = act.scale ?? (act.id === "samawi" ? 1.45 : act.id === "ghazala" ? 1.15 : act.id === "shabnam" ? 0.91 : 1.0);
    const vid = act.voice ?? act.id;
    const sp = isSpeaking(f, vid);
    const talk = sp ? VIS_OPEN[visemeAt(f, vid)] ?? 0.3 : 0;
    MathPool.V0.set(pos[0], pos[1] + 1.0, pos[2]);
    const [w, h, k] = tier(camPos.distanceTo(MathPool.V0));
    out.places.push({
      key: `rig|${act.id}|${s.id}|${idx}|${f}|${q(talk, 10)}`,
      draw: (p) => drawRigActor(p, actor, f, { light: -1, talk, noGlow: true }),
      x: pos[0],
      y: pos[1],
      z: pos[2],
      scale,
      size: [w, h, k],
    });
    if (!flying) addContactShadow(out, pos[0], pos[1], pos[2], scale);

    // hand glow as soft additive cards (the character card itself is alpha-tested)
    const gl = rigGlowAt(actor, f);
    const col = actor.ringColor ?? (act.id === "malik" ? "rgba(255, 70, 110, " : "rgba(85, 255, 175, ");
    const glowCol = col.startsWith("#")
      ? `rgba(${parseInt(col.slice(1, 3), 16)}, ${parseInt(col.slice(3, 5), 16)}, ${parseInt(col.slice(5, 7), 16)}, `
      : col;
    (["near", "far"] as const).forEach((which) => {
      const amt = which === "near" ? gl.near : gl.far;
      if (amt < 0.05) return;
      const hp = rigHandPos(actor, f, which);
      const wx = pos[0] + (hp[0] - 300) * SU * scale;
      const wy = pos[1] + (975 - hp[1]) * SU * scale;
      const r = (0.16 + 0.22 * amt) * scale * (1 + 0.08 * Math.sin(f * 0.6));
      out.fx.push({
        key: `rigglow|${glowCol}|${q(amt, 10)}`,
        cw: 64,
        ch: 64,
        draw: (p) => fxMote(p, Math.min(1, 0.4 + amt * 0.7), glowCol),
        x: wx,
        y: wy,
        z: pos[2] + 0.03,
        w: r,
        h: r,
        soft: true,
      });
      if (amt > 0.6) {
        const bu = (f * 0.06) % 1;
        out.fx.push({
          key: `rigspark|${act.ringColor ?? act.id}|${q(bu, 16)}`,
          cw: 500,
          ch: 500,
          draw: (p) => fxEmberSpark(p, q(bu, 16), act.ringColor?.startsWith("#") ? act.ringColor : act.id === "malik" ? "#ff4a6e" : "#2fc973", 8, 120, 210),
          x: wx,
          y: wy,
          z: pos[2] + 0.04,
          w: r * 1.8,
          h: r * 1.8,
        });
      }
    });
  });
}
