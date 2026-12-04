import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  SegmentEntry,
  ShotDef,
  WordEntry,
  activeSegmentAt,
  clamp01,
  getRuntimeBundle,
} from "./story";

interface CaptionChunk {
  segId: number;
  speaker: string;
  lipSync: boolean;
  fStart: number;
  fEnd: number;
  words: WordEntry[];
}

function buildCaptionChunks(words: WordEntry[], segments: SegmentEntry[]): CaptionChunk[] {
  const chunks: CaptionChunk[] = [];
  const bySeg = new Map<number, WordEntry[]>();
  for (const w of words) {
    const arr = bySeg.get(w.seg);
    if (arr) arr.push(w);
    else bySeg.set(w.seg, [w]);
  }

  for (const seg of segments) {
    const ws = (bySeg.get(seg.id) ?? []).filter((w) => /[A-Za-z0-9]/.test(w.w));
    let cur: WordEntry[] = [];
    let curChars = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      cur.push(w);
      curChars += w.w.length + 1;
      const endsSentence = /[.!?…]$/.test(w.w);
      const endsClause = /[,;:—–-]$/.test(w.w) && cur.length >= 2;
      const isLast = i === ws.length - 1;
      if (cur.length >= 3 || curChars >= 18 || endsSentence || endsClause || isLast) {
        chunks.push({
          segId: seg.id,
          speaker: seg.speaker,
          lipSync: seg.lip_sync,
          fStart: cur[0].f_start,
          fEnd: cur[cur.length - 1].f_end,
          words: cur,
        });
        cur = [];
        curChars = 0;
      }
    }
  }

  const segById = new Map(segments.map((s) => [s.id, s]));
  for (let i = 0; i < chunks.length; i++) {
    const isSameNext = i < chunks.length - 1 && chunks[i].segId === chunks[i + 1].segId;
    if (isSameNext) {
      chunks[i].fEnd = Math.max(chunks[i].fEnd, chunks[i + 1].fStart - 1);
    } else {
      const seg = segById.get(chunks[i].segId);
      if (seg) {
        chunks[i].fEnd = Math.min(seg.f_end, chunks[i].fEnd + 3);
      }
    }
  }
  return chunks;
}

const SPEAKER_ACCENT: Record<string, string> = {
  narrator: "#f2cf7e",
  zayna: "#87f5b5",
  malik: "#ff7a98",
  mayar: "#ffe07d",
  qamara: "#e6c365",
  samawi: "#8ec5ff",
  taranom: "#ff99a6",
  shabnam: "#87f5b5",
  rasha: "#f5bd66",
  shiraz: "#eef2f7",
  sada: "#e2ddf2",
  khitam: "#8af2ff",
  mirzam: "#ff8c8c",
  ghazala: "#ffda9e",
  nayla: "#96ccff",
};

const toRoman = (n: number): string => {
  const map: Array<[number, string]> = [
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = Math.max(1, Math.floor(n));
  let out = "";
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
};

// speaker tag text for roles whose id isn't a name
const SPEAKER_LABEL: Record<string, string> = {
  merchant_son: "the merchant's son",
  village_elder: "the old woman",
  council_mage: "council mage",
  elder_mage: "elder mage",
};

export const HudAndCaptionOverlay: React.FC<{ shot: ShotDef }> = ({ shot }) => {
  const f = useCurrentFrame();
  const bundle = getRuntimeBundle();
  const episodeMeta = bundle.meta;
  const chunks = useMemo(() => buildCaptionChunks(bundle.words, bundle.segments), [bundle.words, bundle.segments]);

  const activeChunk = useMemo(() => {
    for (const c of chunks) {
      if (f >= c.fStart && f <= c.fEnd) return c;
    }
    return null;
  }, [chunks, f]);

  // Subtle fading chapter title during the opening ~2.4s (frames 0..74)
  const titleAlpha =
    f < 75
      ? f < 14
        ? clamp01(f / 14)
        : f > 52
        ? clamp01((74 - f) / 22)
        : 1
      : 0;

  const activeSeg = activeSegmentAt(f);
  const spKey = activeChunk?.speaker ?? activeSeg?.speaker ?? "narrator";
  const accentCol =
    shot.light === "mystic"
      ? "#88f2b4"
      : shot.light === "frost"
      ? "#bfe2ff"
      : shot.light === "alert"
      ? "#f6c97a"
      : SPEAKER_ACCENT[spKey] ?? "#f2cf7e";

  let activeWordIdx = -1;
  if (activeChunk) {
    for (let i = 0; i < activeChunk.words.length; i++) {
      const w = activeChunk.words[i];
      if (f >= w.f_start && f <= w.f_end) {
        activeWordIdx = i;
        break;
      }
      if (f > w.f_end) activeWordIdx = i;
    }
  }

  // Softly fade subtitle opacity in/out across the first/last 2 frames of a chunk
  const subOpacity = activeChunk
    ? Math.min(
        clamp01((f - activeChunk.fStart + 2) / 3),
        clamp01((activeChunk.fEnd - f + 2) / 3)
      )
    : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Soft cinematic atmospheric vignette & top/bottom gradient scrims */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxShadow: "inset 0 0 120px rgba(4, 3, 9, 0.50)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 360,
          background:
            "linear-gradient(to bottom, rgba(7, 5, 14, 0.72) 0%, rgba(7, 5, 14, 0.25) 58%, rgba(7, 5, 14, 0.0) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 580,
          background:
            "linear-gradient(to top, rgba(7, 5, 14, 0.85) 0%, rgba(7, 5, 14, 0.44) 48%, rgba(7, 5, 14, 0.0) 100%)",
        }}
      />

      {/* v2 premise card (context opener, 2-7 s): who she is, what she wants, what's at stake */}
      {(() => {
        const pm: any = (episodeMeta as any).premise;
        const text: string | undefined = typeof pm === "string" ? pm : pm?.text;
        if (!text || f < 50 || f > 196 || (episodeMeta as any).premise_card === false) return null;
        const inA = clamp01((f - 50) / 6);
        const outA = clamp01((196 - f) / 8);
        const a = Math.min(inA, outA);
        const slide = (1 - inA) * -40;
        const name: string = (pm && pm.name) || "";
        return (
          <div style={{ position: "absolute", top: 250, left: 56, right: 56, opacity: a, transform: `translateX(${slide}px)` }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
              <div style={{ background: "#2fc973", color: "#0b0812", fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 30, fontWeight: 900, padding: "4px 14px", borderRadius: 6 }}>
                {`EP ${episodeMeta.episode_num}`}
              </div>
              <div style={{ fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 30, fontWeight: 900, letterSpacing: 2, color: "#f8f2e4", textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>
                TALES OF THE NINE RINGS
              </div>
            </div>
            <div style={{ display: "inline-block", maxWidth: 820, background: "rgba(9, 6, 18, 0.62)", borderLeft: "6px solid #2fc973", borderRadius: 10, padding: "10px 18px" }}>
              {name && (
                <div style={{ fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 22, letterSpacing: 3, color: "#7dffb3", marginBottom: 4 }}>
                  {episodeMeta.episode_num === 1 ? `MEET ${name.toUpperCase()}` : `THE STORY SO FAR`}
                </div>
              )}
              <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 34, fontWeight: 800, lineHeight: 1.18, color: "#ffffff", textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
                {text}
              </div>
            </div>
          </div>
        );
      })()}

      {/* v3 hook banner (0-3 s): the scroll-stopping promise in huge type, on screen from frame 0 */}
      {(() => {
        const banner: string = (episodeMeta as any).hook_banner || "";
        if (!banner || f > 92) return null;
        const style: string = (episodeMeta as any).hook_style || "claim";
        const a = Math.min(1, clamp01((92 - f) / 10));
        const pop = 1 + 0.08 * Math.max(0, 1 - f / 6);
        if (style === "pov") {
          // native creator caption: no box, white type with a heavy black outline, like text typed in the TikTok editor
          const outline = "-4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000, 4px 4px 0 #000, 0 5px 0 #000, 0 -5px 0 #000, 5px 0 0 #000, -5px 0 0 #000, 0 8px 18px rgba(0,0,0,0.6)";
          return (
            <div style={{ position: "absolute", top: 200, left: 26, right: 26, textAlign: "center", opacity: a }}>
              <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontWeight: 900, fontSize: 90, lineHeight: 1.12, color: "#ffffff", textShadow: outline }}>
                {banner}
              </div>
            </div>
          );
        }
        if (style === "question") {
          // a question + two answer chips: invites a comment before the viewer decides to swipe
          const choices: string[] = (episodeMeta as any).hook_choices || [];
          const chipCol = ["#e0384b", "#2fb36a"];
          return (
            <div style={{ position: "absolute", top: 200, left: 36, right: 36, textAlign: "center", opacity: a, transform: `scale(${pop})` }}>
              <div style={{ display: "inline-block", background: "rgba(255, 255, 255, 0.96)", borderRadius: 22, padding: "20px 28px", boxShadow: "0 10px 30px rgba(0,0,0,0.55)" }}>
                <div style={{ fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 66, lineHeight: 1.08, color: "#14101c" }}>{banner}</div>
                {choices.length > 0 && (
                  <div style={{ display: "flex", gap: 22, justifyContent: "center", marginTop: 16 }}>
                    {choices.slice(0, 2).map((c, i) => {
                      const k = clamp01((f - 10 - i * 6) / 6);
                      return (
                        <div key={c} style={{ opacity: k, transform: `translateY(${(1 - k) * 16}px)`, background: chipCol[i], color: "#fff", borderRadius: 40,
                          padding: "10px 30px", fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 44, letterSpacing: 1 }}>{c}</div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        }
        return (
          <div style={{ position: "absolute", top: 190, left: 28, right: 28, textAlign: "center", opacity: a, transform: `scale(${pop})` }}>
            <div style={{ display: "inline-block", background: "rgba(10, 6, 16, 0.78)", border: "4px solid #f5d47a", borderRadius: 16, padding: "18px 26px" }}>
              <div style={{ fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 84, lineHeight: 1.05, letterSpacing: 1, color: "#ffffff", textShadow: "0 4px 14px rgba(0,0,0,0.95)" }}>
                {banner}
              </div>
            </div>
          </div>
        );
      })()}

      {/* v2 place caption: names the location whenever the story moves somewhere new */}
      {(() => {
        const s: any = shot;
        if (!s.locTitle || shot.insert) return null;
        const k = f - shot.a;
        const cardOn = (episodeMeta as any).premise_card !== false;
        if (k < 0 || k > 64 || (cardOn && f >= 46 && f <= 200) || (!cardOn && f < 96)) return null;
        const a = Math.min(clamp01(k / 7), clamp01((64 - k) / 10));
        const rise = (1 - clamp01(k / 9)) * 18;
        return (
          <div style={{ position: "absolute", top: 262, left: 0, right: 0, textAlign: "center", opacity: a, transform: `translateY(${rise}px)` }}>
            <div style={{ display: "inline-block", padding: "10px 30px", background: "rgba(8, 6, 16, 0.55)", borderRadius: 10, borderTop: "3px solid rgba(245, 212, 122, 0.9)" }}>
              <div style={{ fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 50, letterSpacing: 6, color: "#f8ecd0", textShadow: "0 3px 12px rgba(0,0,0,0.95)" }}>
                {s.locTitle}
              </div>
              {s.locSub && (
                <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 30, fontWeight: 700, letterSpacing: 3, color: "#f5d47a", marginTop: 2 }}>
                  {s.locSub}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Tasteful fading opening chapter title (f < 75, ~2.4s, no arcade borders) */}
      {titleAlpha > 0.01 && shot.insert === null && !(episodeMeta as any).premise && (
        <div
          style={{
            position: "absolute",
            top: 298,
            left: 80,
            right: 80,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: titleAlpha,
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: 5.5,
              color: "#d9b971",
              textShadow: "0 2px 12px rgba(0, 0, 0, 0.95)",
              textTransform: "uppercase",
            }}
          >
            TALES OF THE NINE RINGS
          </div>
          <div
            style={{
              width: 170,
              height: 1.5,
              margin: "10px 0 11px",
              background:
                "linear-gradient(90deg, rgba(217,185,113,0) 0%, rgba(217,185,113,0.92) 50%, rgba(217,185,113,0) 100%)",
            }}
          />
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 33,
              fontWeight: 700,
              letterSpacing: 2.2,
              color: "#f8f2e4",
              textShadow: "0 3px 18px rgba(0, 0, 0, 0.96)",
            }}
          >
            {`EPISODE ${toRoman(episodeMeta.episode_num)} • ${episodeMeta.title.toUpperCase()}`}
          </div>
        </div>
      )}

      {/* Clean, understated cinema subtitles in bottom safe zone (bottom: 418px, zero boxy borders) */}
      {activeChunk && subOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            bottom: 360,
            left: 60,
            right: 60,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: subOpacity,
          }}
        >
          {activeChunk.lipSync && spKey !== "narrator" && (
            <div
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: 3.2,
                color: accentCol,
                marginBottom: 8,
                textShadow: "0 2px 10px rgba(0, 0, 0, 0.98)",
              }}
            >
              {(SPEAKER_LABEL[spKey] ?? spKey.replace(/_/g, " ")).toUpperCase()}
            </div>
          )}

          <div
            style={{
              maxWidth: 960,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              alignItems: "baseline",
              gap: "0px 24px",
              textAlign: "center",
            }}
          >
            {activeChunk.words.map((w, idx) => {
              const isLit = idx === activeWordIdx;
              const u = isLit
                ? clamp01((f - w.f_start + 1) / Math.max(2, (w.f_end - w.f_start) * 0.45))
                : 0;
              const age = f - w.f_start;
              const popT = clamp01(age / 5);
              const pop = 1 + 2.4 * Math.pow(popT - 1, 3) + 1.4 * Math.pow(popT - 1, 2);
              const sc = age < 0 ? 0.0 : (isLit ? 1.06 : 1.0) * (0.55 + 0.45 * pop) + 0 * u;
              const wordColor = isLit ? accentCol : "#f7f3ea";

              return (
                <span
                  key={`${w.seg}-${w.f_start}-${idx}`}
                  style={{
                    fontFamily: "'Arial Black', Impact, 'Segoe UI', Arial, sans-serif",
                    fontSize: 92,
                    fontWeight: 900,
                    lineHeight: 1.08,
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    color: wordColor,
                    WebkitTextStroke: "10px rgba(14, 9, 22, 0.96)",
                    paintOrder: "stroke fill",
                    textShadow: "0 3px 14px rgba(4, 3, 10, 0.96), 0 1px 4px rgba(0, 0, 0, 0.98)",
                    transform: `scale(${sc.toFixed(3)})`,
                    display: "inline-block",
                    transition: "none",
                  }}
                >
                  {w.w}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
