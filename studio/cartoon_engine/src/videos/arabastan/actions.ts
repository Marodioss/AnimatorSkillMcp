// Action presets for the v2 rig: turn a shot's [a, b) frame span into a performed RigKey timeline.
// Every action has a clear beginning, a peak, and a settle, so no shot is a dead hold.
import { RigKey, sampleRig } from "./rig";

export type RigAction =
  | "idle"
  | "talk"
  | "cast_spell"
  | "shield"
  | "recoil"
  | "kneel"
  | "grief"
  | "turn_reveal"
  | "point"
  | "collapse"
  | "summon"
  | "walk_in"
  | "hero_land"
  | "throne"
  | "whisper"
  | "power"
  | "embrace"
  | "falling"
  | "wake";

/** where each action's main beat sits in its timeline (0..1) — a storyboard "hit" frame is mapped onto it */
const PEAK_U: Record<string, number> = {
  cast_spell: 0.58, shield: 0.25, recoil: 0.18, kneel: 0.5, grief: 0.4, collapse: 0.4, turn_reveal: 0.4,
  point: 0.25, summon: 0.45, hero_land: 0.2, throne: 0.5, whisper: 0.3, power: 0.35, talk: 0.25, idle: 0.45,
  embrace: 0.3, falling: 0.3, wake: 0.3,
};

const FACE_OK = new Set([
  "calm", "fierce", "shout", "shock", "sorrow", "smirk", "resolve", "stern", "mystic", "serene", "ominous", "gentle", "focus",
]);

/** Legacy pose names (v1 shots.json) -> action, so existing shot lists animate with the new rig. */
export function actionFromLegacyPose(pose?: string): RigAction {
  switch (pose) {
    case "walk_stride":
      return "walk_in";
    case "kneel_chains":
    case "kneel_snow":
    case "chest_magic":
      return "kneel";
    case "kneel_defeated":
      return "collapse";
    case "duel_cast_emerald":
    case "duel_cast_crimson":
    case "ember_wrath":
    case "raise_emerald_ring":
    case "cast_hearth":
      return "cast_spell";
    case "shield_parry":
      return "shield";
    case "betray_lunge":
    case "stand_command":
      return "point";
    case "cliff_stumble":
    case "cliff_fall":
    case "stand_shock":
      return "recoil";
    case "throne_calm":
      return "throne";
    case "betray_shed":
      return "turn_reveal";
    case "stand_ring":
      return "power";
    default:
      return "idle";
  }
}

export function actionKeys(action: RigAction, a: number, b: number, expr = "resolve", variant = 0, hit?: number, hold = false): RigKey[] {
  if (hold && action !== "walk_in" && action !== "talk") {
    const keys = actionKeys(action, a - 200, a - 40, expr, variant);
    const end = sampleRig(keys, a - 20);
    const settle = sampleRig(keys, a - 20 + 400);
    return [
      { f: a - 30, pose: { ...end.pose }, face: { ...end.face } },
      { f: b + 30, pose: { ...settle.pose }, face: { ...settle.face }, ease: "inout" },
    ];
  }
  const face = FACE_OK.has(expr) ? expr : "resolve";
  const d = Math.max(12, b - a);
  const pu = PEAK_U[action] ?? 0.4;
  const pk = hit === undefined ? a + d * pu : Math.max(a + 4, Math.min(a + d - 4, hit));
  // piecewise map: the action's main key lands exactly on the hit frame (the spoken word)
  const at = (u: number) => Math.round(u <= pu ? a + ((pk - a) * u) / pu : pk + ((a + d - pk) * (u - pu)) / (1 - pu));
  const v = variant % 3;
  switch (action) {
    case "cast_spell":
      return [
        { f: a - 30, pose: "rest", face: "focus" },
        { f: at(0.08), pose: { fSh: 10, fEl: 34, glow: 0.3 }, face: "focus" },
        { f: at(0.4), pose: "spell_windup", face: "fierce", ease: "out" },
        { f: at(0.5), pose: { px: -14, py: 18, spine: -10, glow: 0.85 }, face: "fierce" },
        { f: at(0.58), pose: "spell_release", face: "fierce", ease: "out" },
        { f: at(0.85), pose: { px: 10, spine: 6, chest: 4, fSh: 80, glow: 0.5 }, face: face === "resolve" ? "fierce" : face, ease: "inout" },
        { f: b + 20, pose: { px: 8, spine: 5, fSh: 66, glow: 0.3 }, face },
      ];
    case "shield":
      return [
        { f: a - 20, pose: "power_stance", face: "stern" },
        { f: at(0.25), pose: "shield_raise", face: "fierce", ease: "snap" },
        { f: at(0.45), pose: { px: -12, spine: -8, squash: 0.15 }, face: "fierce", ease: "out" },
        { f: at(0.8), pose: { px: -10, spine: -4, squash: 0 }, face, ease: "back" },
        { f: b + 20, pose: { px: -8 }, face },
      ];
    case "recoil":
      return [
        { f: a - 10, pose: "rest", face: "calm" },
        { f: at(0.18), pose: "stagger_back", face: "shock", ease: "snap" },
        { f: at(0.6), pose: { px: -24, spine: -10, head: -6 }, face: "shock", ease: "back" },
        { f: b + 20, pose: { px: -14, spine: -4 }, face },
      ];
    case "kneel":
      return [
        { f: a - 20, pose: "kneel", face },
        { f: at(0.5), pose: { spine: 16, head: 14, fSh: 22, fEl: 60 }, face },
        { f: b + 20, pose: { spine: 10, head: 6, fSh: 14 }, face },
      ];
    case "grief":
      return [
        { f: a - 20, pose: "kneel", face: "sorrow" },
        { f: at(0.4), pose: "kneel_grief", face: "sorrow", ease: "inout" },
        { f: b + 20, pose: { spine: 30, head: 22 }, face: "sorrow" },
      ];
    case "collapse":
      return [
        { f: a - 10, pose: "stagger_back", face: "shock" },
        { f: at(0.4), pose: "kneel", face: "sorrow", ease: "in" },
        { f: at(0.55), pose: { py: 225, spine: 22, squash: 0.35 }, face: "sorrow", ease: "out" },
        { f: b + 20, pose: { py: 215, spine: 18, squash: 0.05 }, face: face === "resolve" ? "sorrow" : face },
      ];
    case "turn_reveal":
      return [
        { f: a - 10, pose: { ...{}, turn: 0.95, spine: 4 }, face: "calm" },
        { f: at(0.4), pose: "cloak_swirl_turn", face: "focus", ease: "anticip" },
        { f: at(0.8), pose: "power_stance", face: face === "resolve" ? "smirk" : face, ease: "back" },
        { f: b + 20, pose: { py: 12 }, face },
      ];
    case "point":
      return [
        { f: a - 10, pose: "rest", face: "stern" },
        { f: at(0.25), pose: "defiant_point", face: face === "resolve" ? "fierce" : face, ease: "back" },
        { f: at(0.7), pose: { fSh: 80, head: -4 }, face },
        { f: b + 20, pose: { fSh: 70 }, face },
      ];
    case "summon":
      return [
        { f: a - 10, pose: "power_stance", face: "focus" },
        { f: at(0.45), pose: "arms_wide_summon", face: "mystic", ease: "anticip" },
        { f: b + 20, pose: { spine: -8, chest: -10, head: -12, fSh: 138, bSh: 138 }, face: face === "resolve" ? "ominous" : face },
      ];
    case "hero_land":
      return [
        { f: a - 6, pose: { ...{}, py: -80, spine: -6, squash: -0.4, fFoot: [-30, 60], bFoot: [30, 80] }, face: "fierce" },
        { f: at(0.2), pose: "hero_landing", face: "fierce", ease: "in" },
        { f: at(0.7), pose: "power_stance", face, ease: "back" },
        { f: b + 20, pose: { py: 12 }, face },
      ];
    case "throne":
      return [
        { f: a - 10, pose: "throne_seat", face: face === "resolve" ? "smirk" : face },
        { f: at(0.5), pose: { head: -8, bSh: 40, glow: 0.55 }, face: face === "resolve" ? "smirk" : face },
        { f: b + 20, pose: { head: -2, glow: 0.35 }, face },
      ];
    case "whisper":
      return [
        { f: a - 10, pose: "rest", face: "calm" },
        { f: at(0.3), pose: "whisper_lean", face: "mystic" },
        { f: b + 20, pose: { head: 14 }, face },
      ];
    case "power":
      return [
        { f: a - 14, pose: "rest", face },
        { f: at(0.35), pose: "power_stance", face, ease: "back" },
        { f: b + 20, pose: { py: 14, head: -6, glow: 0.4 }, face },
      ];
    case "talk":
      return [
        { f: a - 10, pose: "rest", face },
        { f: at(0.3), pose: { fSh: 22, fEl: 50, fHand: "open", head: -2 }, face, ease: "inout" },
        { f: b + 20, pose: { fSh: 16, fEl: 42, head: 2 }, face, ease: "inout" },
      ];
    case "walk_in": {
      // simple 16-frame stride cycle; the host translates the actor across the set
      const keys: RigKey[] = [];
      for (let k = a - 16, i = 0; k <= b + 16; k += 4, i++) {
        const ph = i % 4;
        const pose =
          ph === 0
            ? { fFoot: [52, 0], bFoot: [-50, 0], py: 6, spine: 6, fSh: -22, bSh: 22 }
            : ph === 1
            ? { fFoot: [4, 0], bFoot: [0, 26], py: -6, spine: 5, fSh: 0, bSh: 0 }
            : ph === 2
            ? { fFoot: [-50, 0], bFoot: [52, 0], py: 6, spine: 6, fSh: 22, bSh: -22 }
            : { fFoot: [0, 26], bFoot: [4, 0], py: -6, spine: 5, fSh: 0, bSh: 0 };
        keys.push({ f: k, pose: { turn: 0.85, fEl: 18, bEl: 18, ...pose } as any, face, ease: "inout" });
      }
      return keys;
    }
    case "embrace":
      return [
        { f: a - 10, pose: "rest", face },
        { f: at(0.3), pose: { px: 18, spine: 10, chest: 6, head: 6, fSh: 82, fEl: 62, bSh: 70, bEl: 70, fHand: "open", bHand: "open" }, face, ease: "inout" },
        { f: at(0.7), pose: { px: 22, spine: 12, chest: 8, head: 10, fSh: 86, fEl: 66, bSh: 74, bEl: 74, fHand: "open", bHand: "open" }, face },
        { f: b + 20, pose: { px: 20, spine: 11, head: 8, fSh: 84, fEl: 64, bSh: 72, bEl: 72 }, face },
      ];
    case "falling":
      return [
        { f: a - 6, pose: "stagger_back", face: "shock" },
        { f: at(0.3), pose: { spine: -14, head: -16, fSh: 150, fEl: 30, bSh: 135, bEl: 40, fFoot: [30, 70], bFoot: [-30, 110], squash: -0.35, fHand: "open", bHand: "open" }, face: "shock", ease: "out" },
        { f: at(0.65), pose: { spine: -6, head: -8, fSh: 110, fEl: 60, bSh: 120, bEl: 50, fFoot: [20, 50], bFoot: [-24, 90], squash: -0.2, glow: 0.9, bGlow: 0.7, fHand: "open", bHand: "open" }, face: "mystic", ease: "inout" },
        { f: b + 20, pose: { spine: -4, head: -6, fSh: 100, fEl: 55, bSh: 110, bEl: 50, fFoot: [20, 40], bFoot: [-20, 80], glow: 1, bGlow: 0.8 }, face: "mystic" },
      ];
    case "wake":
      return [
        { f: a - 10, pose: { ...{}, py: 150, spine: 30, head: 24, fSh: 10, bSh: 10, fFoot: [60, 0], bFoot: [-40, 0] }, face: "serene" },
        { f: at(0.3), pose: { py: 60, spine: -6, head: -10, fSh: 30, fEl: 50, bSh: 40, bEl: 40 }, face: "shock", ease: "snap" },
        { f: at(0.7), pose: "rest", face: "shock", ease: "back" },
        { f: b + 20, pose: { head: 10, turn: 0.9 }, face: face === "resolve" ? "shock" : face },
      ];
    case "idle":
    default: {
      // never a dead hold: a weight shift plus a small gesture, varied per shot
      const g = v === 0 ? { head: 3 } : v === 1 ? { head: -3, spine: 3 } : { fSh: 4, fEl: 20 };
      return [
        { f: a - 30, pose: "rest", face },
        { f: b + 20, pose: { px: 3, ...g }, face, ease: "inout" },
      ];
    }
  }
}
