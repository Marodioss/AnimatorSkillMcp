// Data-driven Kounkan+ 70-Second Story Timeline & Camera Blocking for "Tales of the Nine Rings"
// Supports Episode 1 statically and Episodes 2-58 via Remotion getInputProps() overrides.
import { getInputProps } from "remotion";
import wordsData from "./ep01_data/words.json";
import segmentsData from "./ep01_data/segments.json";
import shotsData from "./ep01_data/shots.json";
import episodeMetaData from "./ep01_data/episode_meta.json";

export const TOTAL_FRAMES = 2100;
export const FPS = 30;

export type V3 = [number, number, number];
export type LightMood = "warm" | "frost" | "alert" | "mystic";
export type WorldPreset = "dunes" | "frost" | "oasis" | "ruins";
export type InsertKind =
  | null
  | "emerald_ring"
  | "obsidian_blade"
  | "burned_grimoire"
  | "sigil_wheel"
  | "nine_rings_codex"
  | "caged_sovereign"
  | "macro_ring_restraint"
  | "macro_spell_mandala"
  | "macro_clash_impact"
  | "staff_snap"
  | "cta_endcard";

export interface WordEntry {
  w: string;
  raw: string;
  seg: number;
  scene: number;
  speaker: string;
  actor: string;
  lip_sync: boolean;
  s: number;
  e: number;
  f_start: number;
  f_end: number;
  viseme: string;
}

export interface SegmentEntry {
  id: number;
  scene: number;
  speaker: string;
  actor: string;
  lip_sync: boolean;
  start: number;
  end: number;
  dur: number;
  f_start: number;
  f_end: number;
  word_count: number;
  text: string;
}

export interface ShotActorSpec {
  id:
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
  pos?: V3;
  expr?: "fierce" | "calm" | "gentle" | "smirk" | "shock" | "stern" | "sorrow" | "resolve" | "mystic" | "serene" | "ominous";
  pose?:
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
  facing?: -1 | 0 | 1;
  look?: number;
  scale?: number;
  ringColor?: string;
  /** speaker id whose voice track drives this actor's mouth (a costumed rig playing another role) */
  voice?: string;
  /** v2 rig action preset (see actions.ts); falls back to a mapping of the legacy pose */
  action?: string;
  /** frame the action's main beat lands on (storyboard "hit" word) */
  hit?: number;
  /** costume variant for the rig ("shepherd" = Malik's disguise) */
  costume?: string;
  /** slide the actor by [dx, dz] across the shot */
  move?: [number, number];
}

/** Non-cast figures and creatures painted on cards (mages, wolves, sheep, shadow). */
export interface ExtraSpec {
  kind: "mage" | "wolf" | "sheep" | "shadow" | "spirit" | "sage" | "ram" | "marid" | "captive";
  /** voice track id; the extra animates its mouth / beard / eyes while that speaker talks */
  speaker?: string;
  x: number;
  z: number;
  y?: number;
  mode?: string;
  facing?: -1 | 1;
  scale?: number;
  move?: [number, number];
  seed?: number;
}

export interface ShotDef {
  id: number;
  a: number;
  b: number;
  name: string;
  light: LightMood;
  insert: InsertKind;
  cInf: number;
  world: WorldPreset;
  act?: number;
  note?: string;
  focusOffset?: V3;
  actors?: ShotActorSpec[];
  focusSpeaker?: string;
  insertTitle?: string;
  insertSub?: string;
  /** v2 camera preset (see cameraPreset); overrides the legacy per-name camera */
  camera?: string;
  /** force the v2 jointed rig for this shot (otherwise episode_meta.rig_v2 decides) */
  rig?: boolean;
  /** story location set (see locations.ts); overrides the legacy world preset */
  location?: string;
  /** on-screen place caption shown when this shot opens a new location */
  locTitle?: string;
  locSub?: string;
  extras?: ExtraSpec[];
  /** camera aims here instead of at the focus actor */
  camTarget?: V3;
  /** location set dressing flags, e.g. "food", "books:0.5", "grow", "primer", "fire" */
  props?: string[];
}

export interface EpisodeMeta {
  episode_num: number;
  slug: string;
  title: string;
  arc_title: string;
  world_preset: WorldPreset;
  hook_headline: string;
  hud_left_label: string;
  hud_left_value: string;
  hud_right_badge: string;
  cta_headline: string;
  cta_subline: string;
  cta_keyword: string;
  /** render every shot with the v2 jointed rig + shot grammar */
  rig_v2?: boolean;
  /** context opener line shown on the premise card (2-7 s) */
  premise?: string;
}

export interface ArabastanInputProps {
  words?: WordEntry[];
  segments?: SegmentEntry[];
  shots?: ShotDef[];
  episodeMeta?: EpisodeMeta;
  audioFile?: string;
  post?: { dpr?: number };
}

export function getRuntimeBundle() {
  const props = (getInputProps() || {}) as ArabastanInputProps;
  const words = (props.words ?? wordsData) as WordEntry[];
  const segments = (props.segments ?? segmentsData) as SegmentEntry[];
  const shots = (props.shots ?? (shotsData as { shots: ShotDef[] }).shots) as ShotDef[];
  const meta = (props.episodeMeta ?? episodeMetaData) as EpisodeMeta;
  const audioFile = props.audioFile ?? `mix_${meta.slug}.wav`;
  return { words, segments, shots, meta, audioFile };
}

export const RUNTIME = getRuntimeBundle();
export const WORDS = RUNTIME.words;
export const SEGMENTS = RUNTIME.segments;
export const SHOTS = RUNTIME.shots;
export const EPISODE_META = RUNTIME.meta;
export const AUDIO_FILE = RUNTIME.audioFile;

export function shotAt(f: number): ShotDef {
  const list = getRuntimeBundle().shots;
  for (const s of list) {
    if (f >= s.a && f < s.b) return s;
  }
  return list[list.length - 1];
}

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export interface CameraState {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
}

const dolly = (
  pos: V3,
  look: V3,
  f: number,
  f0: number,
  rate: number,
  fov: number,
  roll = 0
): CameraState => {
  const k = Math.exp(-rate * Math.max(0, f - f0));
  return {
    pos: [
      look[0] + (pos[0] - look[0]) * k,
      look[1] + (pos[1] - look[1]) * k,
      look[2] + (pos[2] - look[2]) * k,
    ],
    look,
    fov,
    roll,
  };
};

// Actor World Marks
export const ZAYNA_CENTER: V3 = [0.0, 0.0, -0.35];
export const ZAYNA_LEFT: V3 = [-0.40, 0.0, -0.36];
export const MALIK_RIGHT: V3 = [0.42, 0.0, -0.44];
export const MAYAR_VAULT: V3 = [0.0, 0.0, -0.42];
export const ZAYNA_RESCUE: V3 = [-0.38, 0.0, -0.36];
export const MAYAR_RESCUE: V3 = [0.36, 0.0, -0.42];
export const QAMARA_OASIS: V3 = [-0.34, 0.0, -0.60];
export const SAMAWI_OASIS: V3 = [0.48, 0.0, -0.82];
export const EP02_THRONE_SEAT: V3 = [0.0, 0.24, -0.72];
export const EP02_MALIK_DOOR: V3 = [0.34, 0.0, -0.14];
export const EP02_ZAYNA_DUEL: V3 = [-0.46, 0.0, -0.34];
export const EP02_MALIK_DUEL: V3 = [0.46, 0.0, -0.42];
export const EP02_CLIFF_PEAK: V3 = [0.0, 0.0, -0.40];

export function cameraAt(f: number): CameraState {
  const s = shotAt(f);
  const f0 = s.a;
  const sf = Math.max(0, f - f0);

  if (s.insert) {
    return { pos: [0.0, 1.14, 2.7], look: [0.0, 0.98, -0.35], fov: 46, roll: 0 };
  }

  if (s.camera) return cameraPreset(s, f);

  switch (s.name) {
    // ---- Episode 1 Act I: The Sorceress & Her Husband ----
    case "ep01_hearth_wide":
      return dolly([0.10, 1.12, 2.78], [0.0, 0.96, -0.42], f, f0, 0.0022, 46, 0.004 * Math.sin(f * 0.04));
    case "ep01_zayna_magic_cu":
      return dolly([-0.08, 1.15, 1.44], [0.0, 1.11, -0.35], f, f0, 0.0024, 39, -0.008);
    case "ep01_hearth_couple_wide":
      return dolly([0.0, 1.10, 2.52], [0.0, 1.02, -0.40], f, f0, 0.0019, 45, 0.0);
    case "ep01_zayna_warm_gaze":
      // Over-the-shoulder from behind Malik's foreground shoulder toward Zayna's warm trusting gaze
      return dolly([0.16, 1.15, 1.94], [-0.14, 1.10, -0.58], f, f0, 0.0020, 42, -0.005);
    case "ep01_shepherd_shadow_cu":
      return dolly([0.32, 1.16, 1.38], [0.42, 1.14, -0.44], f, f0, 0.0032, 38, 0.01);

    // ---- Episode 1 Act II: Betrayal on Mount Sulaym ----
    case "ep01_ridge_wide":
      return dolly([0.0, 1.12, 2.92], [0.0, 1.0, -0.42], f, f0, 0.0020, 47, 0.0);
    case "ep01_malik_shed_disguise":
      return dolly([0.24, 0.96, 1.72], [0.38, 1.10, -0.44], f, f0, 0.0026, 42, 0.01);
    case "ep01_zayna_shock_cu": {
      const shakeY = sf < 14 ? Math.sin(sf * 2.0) * 0.012 * Math.exp(-sf * 0.12) : 0;
      return dolly([-0.34, 1.16 + shakeY, 1.36], [-0.40, 1.14, -0.36], f, f0, 0.0026, 38, -0.014);
    }
    case "ep01_betrayal_ots":
      // Over-the-shoulder past Zayna toward lunging obsidian Malik
      return dolly([-0.16, 1.14, 1.94], [0.16, 1.08, -0.58], f, f0, 0.0024, 42, 0.008);
    case "ep01_malik_strike_low": {
      const tremor = sf < 16 ? Math.sin(sf * 2.3) * 0.014 * Math.exp(-sf * 0.1) : 0;
      return dolly([0.16, 0.72 + tremor, 1.62], [0.32, 1.12, -0.44], f, f0, 0.0028, 43, 0.014);
    }
    case "ep01_cliff_recoil": {
      const shakeR = sf < 18 ? Math.sin(sf * 2.2) * 0.016 * Math.exp(-sf * 0.09) : 0;
      return dolly([-0.26, 1.14, 1.56], [-0.40, 1.10, -0.36], f, f0, 0.0026, 41, -0.022 + shakeR);
    }
    case "ep01_abyss_plunge": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = Math.min(1, sf / dur);
      const fallD = 2.40 * u * u;
      const yFall = 0.72 - fallD;
      return {
        pos: [0.08 * Math.sin(u * Math.PI), 1.66 - fallD * 0.88, 2.36 + 0.40 * u],
        look: [0.0, yFall + 0.84, -0.20],
        fov: 48,
        roll: -0.03 - 0.04 * u,
      };
    }

    // ---- Episode 1 Act III: Survival, Grief & Vow of Revenge ----
    case "ep01_snow_ruin_wide":
      return dolly([-0.14, 1.08, 2.86], [0.0, 0.86, -0.38], f, f0, 0.0018, 46, 0.0);
    case "ep01_zayna_kneel_grief":
      return dolly([0.08, 0.96, 1.38], [0.0, 0.90, -0.35], f, f0, 0.0020, 39, -0.008);
    case "ep01_winters_beads":
      return dolly([-0.12, 1.14, 1.56], [0.0, 1.09, -0.35], f, f0, 0.0022, 40, -0.006);
    case "ep01_grief_to_resolve_cu":
      return dolly([0.04, 1.17, 1.28], [0.0, 1.15, -0.35], f, f0, 0.0028, 37, 0.0);
    case "ep01_vow_silhouette":
      return dolly([-0.18, 0.86, 2.02], [0.0, 1.08, -0.35], f, f0, 0.0022, 44, 0.008);

    // ---- Episode 1 Act IV: The Chest & The Emerald Pact Ring ----
    case "ep01_door_chest_reveal":
      return dolly([0.10, 1.08, 2.46], [0.02, 0.84, -0.26], f, f0, 0.0020, 45, 0.0);
    case "ep01_zayna_study_spell":
      return dolly([-0.06, 0.98, 2.02], [0.04, 0.78, -0.24], f, f0, 0.0022, 43, -0.008);
    case "ep01_raise_ring_reveal":
      return dolly([0.08, 1.08, 1.82], [0.08, 1.12, -0.35], f, f0, 0.0024, 43, 0.01);
    case "ep01_pact_price_cu":
      return dolly([0.06, 1.16, 1.48], [0.07, 1.14, -0.35], f, f0, 0.0028, 40, -0.006);

    // ---- Episode 1 Act V: Time for Revenge ----
    case "ep01_wish_one_summit":
      return dolly([0.0, 1.02, 2.65], [0.0, 1.04, -0.38], f, f0, 0.0024, 46, 0.0);
    case "ep01_emerald_fire_sweep": {
      const shakeR = sf < 22 ? Math.sin(sf * 2.4) * 0.018 * Math.exp(-sf * 0.08) : 0;
      return dolly([0.0, 1.10, 2.95], [0.0, 1.02, -0.46], f, f0, 0.0024, 47, shakeR);
    }
    case "ep01_ashes_and_two_wishes":
      return dolly([0.02, 1.14, 1.66], [0.06, 1.13, -0.35], f, f0, 0.0022, 41, -0.006);
    case "ep01_gaze_toward_malik":
      return dolly([0.12, 1.19, 1.30], [0.02, 1.15, -0.35], f, f0, 0.0032, 38, 0.008);

    // ---- Episode 2 Act I: Hook & Environment Sweep ----
    case "ep02_summit_crane_sweep": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return {
        pos: [0.62 * (1 - u) + 0.16 * u, 3.25 * (1 - u) + 1.48 * u, 5.15 * (1 - u) + 2.95 * u],
        look: [0.0, 0.96 * (1 - u) + 1.10 * u, -0.76],
        fov: 49 - 4 * u,
        roll: 0.010 * (1 - u),
      };
    }
    case "ep02_chamber_reveal_pan": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return {
        pos: [-1.08 * (1 - u) - 0.38 * u, 1.18 - 0.06 * u, 2.25 - 0.27 * u],
        look: [0.0, 1.10, -0.72],
        fov: 45,
        roll: -0.014 * (1 - u),
      };
    }
    case "ep02_throne_hero_low":
      return dolly([0.24, 0.56, 1.66], [0.0, 1.24, -0.72], f, f0, 0.0026, 43, -0.014);
    case "ep02_throne_ring_cu":
      return dolly([0.14, 1.26, 1.18], [0.05, 1.24, -0.72], f, f0, 0.0030, 38, 0.008);

    // ---- Episode 2 Act II: Anticipation & Choice ----
    case "ep02_malik_shadow_enter": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return {
        pos: [0.06 + 0.12 * u, 0.94 + 0.04 * u, 2.72 - 0.18 * u],
        look: [0.10 + 0.06 * u, 0.98, -0.35],
        fov: 45,
        roll: 0.018 * (1 - 0.3 * u),
      };
    }
    case "ep02_malik_freeze_cu": {
      const shakeFade = sf >= 18 && sf < 30 ? Math.min(1, (sf - 18) / 3) * Math.exp(-(sf - 18) * 0.18) : 0;
      const shakeY = Math.sin((sf - 18) * 2.1) * 0.010 * shakeFade;
      return dolly([0.22, 1.16 + shakeY, 1.38], [0.34, 1.14, -0.14], f, f0, 0.0032, 39, -0.014);
    }
    case "ep02_throne_confront_ots":
      return dolly([-0.14, 1.25, 1.76], [0.06, 1.23, -0.72], f, f0, 0.0022, 41, 0.006);
    case "ep02_zayna_refuse_cu":
      return dolly([-0.08, 1.18, 1.22], [0.0, 1.16, -0.35], f, f0, 0.0030, 37, 0.0);
    case "ep02_duel_standoff_wide":
      return dolly([0.0, 1.08, 2.84], [0.0, 1.00, -0.44], f, f0, 0.0022, 46, 0.0);

    // ---- Episode 2 Act III: Stimulating Duel & Spell Clash ----
    case "ep02_zayna_forged_magic": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return {
        pos: [-0.42 * (1 - u) + 0.08 * u, 1.04 + 0.04 * u, 1.88 * (1 - u) + 1.64 * u],
        look: [-0.22, 1.00, -0.30],
        fov: 43,
        roll: -0.020,
      };
    }
    case "ep02_zayna_hands_vow_ots":
      return dolly([-0.12, 1.14, 1.70], [0.22, 1.06, -0.56], f, f0, 0.0024, 42, 0.010);
    case "ep02_malik_crimson_cast": {
      const tremor = sf < 16 ? Math.sin(sf * 2.5) * 0.014 * Math.exp(-sf * 0.10) : 0;
      return dolly([-0.10, 0.86 + tremor, 1.94], [0.36, 1.04, -0.42], f, f0, 0.0028, 45, 0.052);
    }
    case "ep02_zayna_parry_stance": {
      const shakeR = sf < 14 ? Math.sin(sf * 2.4) * 0.012 * Math.exp(-sf * 0.12) : 0;
      return dolly([0.32, 0.96, 1.72], [-0.14, 0.98, -0.28], f, f0, 0.0026, 43, -0.036 + shakeR);
    }
    case "ep02_clash_chamber_shock": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      const shakeX = sf < 20 ? Math.sin(sf * 2.7) * 0.024 * Math.exp(-sf * 0.09) : 0;
      const shakeR = sf < 20 ? Math.sin(sf * 2.3) * 0.026 * Math.exp(-sf * 0.09) : 0;
      return {
        pos: [shakeX, 1.10 + 0.06 * u, 2.86 + 0.34 * u],
        look: [0.0, 1.00, -0.42],
        fov: 50,
        roll: -0.022 + shakeR,
      };
    }
    case "ep02_malik_kneels_defeat": {
      const tremor = sf < 14 ? Math.sin(sf * 2.4) * 0.016 * Math.exp(-sf * 0.12) : 0;
      return dolly([0.22, 1.46 + tremor, 1.68], [0.40, 0.72, -0.42], f, f0, 0.0028, 41, 0.028);
    }

    // ---- Episode 2 Act IV: Emotional Punch & Reveal ----
    case "ep02_zayna_looks_down_ots":
      return dolly([-0.12, 1.38, 1.72], [0.30, 0.82, -0.52], f, f0, 0.0022, 42, -0.010);
    case "ep02_staff_shatter_strike": {
      const shakeR = sf < 16 ? Math.sin(sf * 2.6) * 0.020 * Math.exp(-sf * 0.10) : 0;
      return dolly([0.0, 0.98, 2.28], [0.0, 0.92, -0.40], f, f0, 0.0024, 45, shakeR);
    }
    case "ep02_malik_warning_cu":
      return dolly([0.02, 0.90, 1.38], [0.40, 0.86, -0.42], f, f0, 0.0030, 41, 0.014);
    case "ep02_dunes_omen_pan": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return {
        pos: [-0.55 * (1 - u) + 0.42 * u, 1.24 - 0.08 * u, 2.75 - 0.40 * u],
        look: [0.0, 1.04, -0.92],
        fov: 46,
        roll: 0.008 * (0.5 - u),
      };
    }
    case "ep02_zayna_resolve_turn":
      return dolly([0.10, 1.18, 1.24], [0.0, 1.15, -0.35], f, f0, 0.0030, 37, -0.006);

    // ---- Episode 2 Act V: Sweeping Horizon & Ep 3 Hook ----
    case "ep02_cliff_step_out": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return dolly([-0.14 + 0.10 * u, 1.02, 2.40 - 0.10 * u], [0.0, 1.00, -0.40], f, f0, 0.0020, 44, -0.006);
    }
    case "ep02_cliff_overlook_horizon": {
      const dur = Math.max(1, s.b - s.a - 1);
      const u = smootherstep(0, dur, sf);
      return {
        pos: [-0.22 * (1 - u) + 0.24 * u, 1.30 * (1 - u) + 1.88 * u, 1.82 * (1 - u) + 3.62 * u],
        look: [0.0, 1.00 - 0.08 * u, -2.8],
        fov: 46 + 5 * u,
        roll: 0.0,
      };
    }
    case "ep02_two_wishes_lift":
      return dolly([0.20, 1.14, 1.66], [0.04, 1.12, -0.40], f, f0, 0.0026, 42, 0.008);
    case "ep02_storm_alone_cu":
      return dolly([0.08, 1.16, 1.44], [0.0, 1.06, -0.40], f, f0, 0.0028, 40, -0.008);
    case "ep02_coven_vow_hero":
      return dolly([0.16, 0.90, 1.72], [0.08, 1.12, -0.40], f, f0, 0.0032, 41, -0.008);

    // ---- Legacy Ep 1 / Ep 2-58 fallback grammar ----
    case "dunes_cabin_fire_hook":
      return dolly([0.12, 1.08, 2.65], [0.0, 0.98, -0.45], f, f0, 0.0022, 46, 0.005 * Math.sin(f * 0.04));
    case "zayna_emerald_cu":
      return dolly([-0.08, 1.18, 1.48], [0.0, 1.15, -0.35], f, f0, 0.0024, 40, -0.01);
    case "zayna_vow_cu":
      return dolly([0.08, 1.16, 1.42], [0.0, 1.14, -0.35], f, f0, 0.0025, 39, 0.01);
    case "zayna_embers_ots":
      return dolly([0.45, 1.12, 1.75], [0.0, 1.08, -0.35], f, f0, 0.0020, 42, -0.008);
    case "frost_ridge_wide":
      return dolly([0.0, 1.12, 2.85], [0.0, 0.98, -0.40], f, f0, 0.0020, 47, 0.0);
    case "zayna_cliff_shock": {
      const shakeY = sf < 18 ? Math.sin(sf * 2.1) * 0.015 * Math.exp(-sf * 0.1) : 0;
      return dolly([-0.40, 1.16 + shakeY, 1.38], [-0.42, 1.14, -0.36], f, f0, 0.0028, 39, -0.018);
    }
    case "malik_cold_verdict":
      return dolly([0.38, 1.18, 1.38], [0.44, 1.15, -0.44], f, f0, 0.0026, 38, 0.014);
    case "zayna_exile_cabin":
      return dolly([0.0, 1.06, 2.45], [0.0, 0.96, -0.35], f, f0, 0.0018, 45, 0.0);
    case "zayna_beads_pact":
      return dolly([-0.14, 1.16, 1.48], [0.0, 1.13, -0.35], f, f0, 0.0022, 40, -0.01);
    case "summit_cinders_wide": {
      const shakeR = sf < 20 ? Math.sin(sf * 2.4) * 0.02 * Math.exp(-sf * 0.08) : 0;
      return dolly([0.0, 1.15, 2.95], [0.0, 1.0, -0.45], f, f0, 0.0025, 48, shakeR);
    }
    case "zayna_striding_dunes": {
      const u = smootherstep(s.a, s.b, f);
      const zx = -0.35 + 0.55 * u;
      return dolly([zx - 0.15, 1.04, 2.35], [zx, 0.96, -0.35], f, f0, 0.0020, 45, 0.006);
    }
    case "ruins_vault_establish":
      return dolly([0.0, 1.12, 2.75], [0.0, 0.96, -0.42], f, f0, 0.0020, 46, 0.0);
    case "mayar_chained_cu":
      return dolly([-0.08, 0.96, 1.72], [0.0, 0.92, -0.42], f, f0, 0.0022, 42, 0.01);
    case "mayar_glyph_halo":
      return dolly([0.0, 1.00, 1.62], [0.0, 0.95, -0.42], f, f0, 0.0026, 40, -0.012);
    case "mayar_startled_cu": {
      const shakeY = sf < 16 ? Math.sin(sf * 2.3) * 0.014 * Math.exp(-sf * 0.1) : 0;
      return dolly([0.06, 0.98 + shakeY, 1.68], [0.0, 0.93, -0.42], f, f0, 0.0028, 41, 0.016);
    }
    case "zayna_entrance_hero":
      return dolly([-0.34, 1.14, 1.56], [-0.38, 1.10, -0.36], f, f0, 0.0024, 41, -0.01);
    case "zayna_mayar_two_shot":
      return dolly([0.0, 1.12, 2.48], [0.0, 0.98, -0.38], f, f0, 0.0018, 46, 0.0);
    case "rune_chains_dissolve":
      return dolly([0.12, 1.10, 2.15], [0.0, 1.0, -0.38], f, f0, 0.0024, 44, 0.008);
    case "mayar_free_stand":
      return dolly([0.30, 1.15, 1.46], [0.36, 1.12, -0.42], f, f0, 0.0024, 40, -0.01);
    case "desert_caravan_tease":
      return dolly([0.05, 1.34, 4.35], [0.08, 1.18, -0.70], f, f0, 0.0020, 52, 0.0);
    case "zayna_final_gaze":
    case "emerald_spark_closeup": {
      const shakeR = sf < 14 ? Math.sin(sf * 2.5) * 0.018 * Math.exp(-sf * 0.08) : 0;
      return dolly([0.0, 1.18, 1.24], [0.0, 1.16, -0.35], f, f0, 0.0034, 37, shakeR);
    }
    default: {
      const actors = s.actors || [];
      const hasTowering = actors.some((a) => a.id === "samawi" || (a.scale ?? 1) >= 1.25);
      const isTwoOrMore = actors.length >= 2;
      const xSpread = hasTowering ? 0.56 : 0.52;
      const basePosForIdx = (idx: number): V3 =>
        actors.length === 1
          ? ZAYNA_CENTER
          : idx === 0
          ? [-xSpread, 0.0, -0.36]
          : idx === 1
          ? [xSpread, 0.0, hasTowering && actors[1]?.id === "samawi" ? -0.62 : -0.44]
          : [idx % 2 === 0 ? -0.78 : 0.78, 0.0, -0.72];

      let focusIdx = actors.findIndex((a) => isSpeaking(f, a.id));
      if (focusIdx < 0 && s.focusSpeaker) {
        focusIdx = actors.findIndex((a) => a.id === s.focusSpeaker);
      }
      if (focusIdx < 0) {
        focusIdx = isTwoOrMore && s.id % 2 === 0 ? 1 : 0;
      }

      const focusAct = actors[focusIdx];
      const fBase = focusAct ? focusAct.pos ?? basePosForIdx(focusIdx) : ZAYNA_CENTER;
      let tx = fBase[0];
      const tz = fBase[2];
      if (focusAct?.pose === "walk_stride") {
        const u = smootherstep(s.a, s.b, f);
        const dir = focusAct.facing === -1 ? -1 : 1;
        tx = fBase[0] + (u - 0.5) * 0.62 * dir;
      }

      const lookY = hasTowering ? 1.20 : 1.08;
      const angleMode = s.id % 4;
      if (hasTowering) {
        if (angleMode === 2 && focusAct && focusAct.id !== "samawi") {
          return dolly([tx - 0.10, 1.18, 2.85], [tx, 1.12, tz], f, f0, 0.0020, 46, -0.008);
        }
        if (angleMode === 3) {
          return dolly([0.28, 1.32, 3.85], [0.08, 1.18, -0.58], f, f0, 0.0019, 50, 0.006);
        }
        return dolly([0.05, 1.34, 4.35], [0.04, 1.18, -0.62], f, f0, 0.0020, 52, 0.0);
      }

      if (isTwoOrMore) {
        if (angleMode === 1) {
          return dolly([0.0, 1.14, 2.86], [0.0, 1.00, -0.40], f, f0, 0.0019, 46, 0.0);
        }
        if (angleMode === 2) {
          return dolly([tx - 0.14, 1.16, 1.72], [tx, lookY, tz], f, f0, 0.0024, 40, tx < 0 ? -0.01 : 0.01);
        }
        if (angleMode === 3) {
          const sideSign = tx >= 0 ? -1 : 1;
          return dolly([tx + sideSign * 0.44, 1.15, 2.10], [tx * 0.6, 1.06, -0.40], f, f0, 0.0021, 43, sideSign * 0.008);
        }
        return dolly([0.04, 1.14, 2.92], [0.0, 1.02, -0.40], f, f0, 0.0020, 47, 0.0);
      }

      if (angleMode === 1) {
        return dolly([tx, 1.12, 2.65], [tx, 0.98, tz], f, f0, 0.0019, 46, 0.0);
      }
      if (angleMode === 2) {
        return dolly([tx - 0.14, 1.16, 1.52], [tx, 1.14, tz], f, f0, 0.0024, 40, -0.01);
      }
      if (angleMode === 3) {
        return dolly([tx + 0.24, 1.15, 1.60], [tx, 1.10, tz], f, f0, 0.0022, 41, 0.01);
      }
      return dolly([tx, 1.15, 2.25], [tx, 1.02, tz], f, f0, 0.0022, 44, 0.0);
    }
  }
}

export function dofAt(f: number): { cInf: number; focus?: V3 } {
  const s = shotAt(f);
  if (s.insert) return { cInf: 0 };
  switch (s.name) {
    case "ep01_zayna_warm_gaze":
      return { cInf: s.cInf, focus: [-0.24, 1.12, -0.58] };
    case "ep01_betrayal_ots":
      return { cInf: s.cInf, focus: [0.24, 1.12, -0.58] };
    case "ep02_throne_confront_ots":
      return { cInf: s.cInf, focus: [0.04, 1.23, -0.72] };
    case "ep02_zayna_hands_vow_ots":
      return { cInf: s.cInf, focus: [0.32, 1.08, -0.56] };
    case "ep02_zayna_looks_down_ots":
      return { cInf: s.cInf, focus: [0.32, 0.84, -0.54] };
    default:
      return { cInf: s.cInf, focus: s.focusOffset };
  }
}

export function visemeAt(f: number, actor: string): string {
  for (const w of getRuntimeBundle().words) {
    if (w.lip_sync && w.actor === actor && f >= w.f_start && f <= w.f_end) {
      return w.viseme || "ai";
    }
  }
  return "rest";
}

export function isSpeaking(f: number, actor: string): boolean {
  for (const w of getRuntimeBundle().words) {
    if (w.lip_sync && w.actor === actor && f >= w.f_start && f <= w.f_end) {
      return true;
    }
  }
  return false;
}

export function activeWordAt(f: number): WordEntry | null {
  for (const w of getRuntimeBundle().words) {
    if (f >= w.f_start && f <= w.f_end) return w;
  }
  return null;
}

export function activeSegmentAt(f: number): SegmentEntry | null {
  for (const s of getRuntimeBundle().segments) {
    if (f >= s.f_start && f <= s.f_end) return s;
  }
  return null;
}


// ============================================================ v2 camera grammar
// Every preset moves continuously across the shot (no locked-off frames) and frames the focus actor.
const L3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function actorBase(s: ShotDef, idx: number): V3 {
  const actors = s.actors || [];
  const n = actors.length;
  const act = actors[idx];
  if (act?.pos) return act.pos;
  if (n <= 1) return ZAYNA_CENTER;
  return idx === 0 ? [-0.52, 0.0, -0.36] : idx === 1 ? [0.52, 0.0, -0.44] : [idx % 2 === 0 ? -0.78 : 0.78, 0.0, -0.72];
}

function dropCam(c: CameraState, d: number): CameraState {
  if (!d) return c;
  return { ...c, pos: [c.pos[0], c.pos[1] - d, c.pos[2]], look: [c.look[0], c.look[1] - d, c.look[2]] };
}

export function cameraPreset(s: ShotDef, f: number): CameraState {
  const actors = s.actors || [];
  let fi = actors.findIndex((a) => isSpeaking(f, a.id));
  if (fi < 0 && s.focusSpeaker) fi = actors.findIndex((a) => a.id === s.focusSpeaker);
  if (fi < 0) fi = 0;
  const T0 = s.camTarget ?? actorBase(s, fi);
  // aim at the head where it actually is: crouched / collapsed actors sit lower, flying ones higher
  const HEAD_DROP: Record<string, number> = { collapse: 0.42, kneel: 0.3, grief: 0.38, wake: 0.18 };
  const act0 = actors[fi];
  const hd = s.camTarget ? 0 : (HEAD_DROP[act0?.action ?? ""] ?? 0) - (act0?.pos?.[1] ?? 0);
  const T: V3 = [T0[0], T0[1], T0[2]];
  const tx = T[0];
  const tz = T[2];
  const u = smootherstep(s.a, s.b, f);
  const sf = Math.max(0, f - s.a);
  const drift = Math.sin(f * 0.035) * 0.012;
  switch (s.camera) {
    case "establish_wide":
      return { pos: L3([tx + 0.35, 1.45, tz + 4.1], [tx + 0.05, 1.3, tz + 3.5], u), look: [tx, 0.92 + drift, tz], fov: 50, roll: 0 };
    case "crane_down":
      return { pos: L3([tx + 0.2, 2.7, tz + 3.0], [tx + 0.1, 1.25, tz + 2.3], u), look: L3([tx, 0.7, tz], [tx, 1.0, tz], u), fov: 47, roll: 0 };
    case "low_hero":
      return { pos: L3([tx + 0.4, 0.42, tz + 1.95], [tx + 0.22, 0.5, tz + 1.6], u), look: [tx, 1.22, tz], fov: 44, roll: 0.025 };
    case "face_cu":
      return dropCam({ pos: L3([tx + 0.18, 1.12, tz + 1.6], [tx + 0.1, 1.1, tz + 1.35], u), look: [tx, 1.02 + drift * 0.5, tz], fov: 38, roll: -0.008 }, hd);
    case "extreme_macro":
      return dropCam({ pos: L3([tx + 0.3, 1.02, tz + 0.95], [tx + 0.22, 1.0, tz + 0.7], u), look: [tx + 0.16, 0.98, tz], fov: 32, roll: 0.01 }, hd);
    case "ots_left":
    case "ots_right": {
      const A = actorBase(s, s.camera === "ots_left" ? 0 : 1);
      const B = actorBase(s, s.camera === "ots_left" ? 1 : 0);
      const side = A[0] < B[0] ? -1 : 1;
      return {
        pos: L3([A[0] + side * 0.22, 1.2, A[2] + 0.62], [A[0] + side * 0.14, 1.18, A[2] + 0.5], u),
        look: [B[0], 1.1, B[2]],
        fov: 40,
        roll: side * 0.006,
      };
    }
    case "dutch_impact": {
      const k = Math.exp(-sf * 0.14);
      const shx = Math.sin(sf * 2.6) * 0.03 * k;
      const shy = Math.cos(sf * 3.1) * 0.022 * k;
      return dropCam({ pos: L3([tx - 0.3 + shx, 1.0 + shy, tz + 1.75], [tx - 0.2, 1.02, tz + 1.5], u), look: [tx, 1.08, tz], fov: 42, roll: 0.11 + Math.sin(sf * 2.1) * 0.03 * k }, hd);
    }
    case "pullback_vista":
      return { pos: L3([tx + 0.05, 1.12, tz + 1.3], [tx + 0.1, 1.75, tz + 4.8], u), look: L3([tx, 1.08, tz], [tx, 0.95, tz - 0.4], u), fov: 48, roll: 0 };
    case "push_in_reveal":
      return dropCam({ pos: L3([tx + 0.06, 1.12, tz + 3.1], [tx + 0.04, 1.14, tz + 1.25], u), look: [tx, 1.08, tz], fov: 42, roll: 0 }, hd);
    case "arc_orbit": {
      const ang = -0.55 + 1.1 * u;
      const R = 2.0;
      return { pos: [tx + Math.sin(ang) * R, 1.2, tz + Math.cos(ang) * R], look: [tx, 1.02, tz], fov: 44, roll: -ang * 0.02 };
    }
    case "needle_reveal":
      // huge pull-back and rise: the whole ice needle, the sea of clouds far below
      return { pos: L3([tx + 0.2, 1.3, tz + 2.6], [tx + 2.2, 3.6, tz + 11.5], smootherstep(s.a, s.b - 10, f)), look: L3([tx, 0.9, tz], [0, -1.6, -0.8], u), fov: 48, roll: 0 };
    case "prop_macro":
      // low and close on a prop on the floor (camTarget)
      return { pos: L3([tx + 0.55, 0.95, tz + 1.75], [tx + 0.35, 0.82, tz + 1.4], u), look: [tx, 0.18, tz], fov: 40, roll: 0.01 };
    case "two_shot":
    default: {
      const cx = actors.length > 1 ? (actorBase(s, 0)[0] + actorBase(s, 1)[0]) / 2 : tx;
      return { pos: L3([cx + 0.1, 1.18, tz + 2.85], [cx, 1.14, tz + 2.45], u), look: [cx, 1.02 + drift, tz], fov: 45, roll: 0 };
    }
  }
}
