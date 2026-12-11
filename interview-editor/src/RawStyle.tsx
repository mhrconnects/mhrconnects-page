// School of Hard Knocks raw look: hard cuts, plain white bold captions (2–4 words) just below
// the chin, green/red on the key words, a plain white name tag at 0:03. Nothing else.
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { useMemo } from "react";
import { bodyFont } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";
import type { Word } from "./types";

const HL = { green: "#3DDC5A", red: "#FF3B3B" } as const;
const MAX_WORDS = 4;
const MAX_CHARS = 20;

const textStyle: React.CSSProperties = {
  fontFamily: bodyFont,
  fontWeight: 800,
  color: "white",
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: "3px rgba(0,0,0,0.85)",
  paintOrder: "stroke fill",
  textShadow: "0 3px 12px rgba(0,0,0,0.75)",
};

type Page = { words: Word[]; startMs: number; endMs: number };

type Box = { top: number; left: number; width: number; fontSize: number };
const VERTICAL: Box = { top: 1000, left: SAFE.left, width: SAFE_WIDTH, fontSize: 64 };

export const RawCaptions: React.FC<{ words: Word[]; box?: Box }> = ({ words, box = VERTICAL }) => {
  const { fps } = useVideoConfig();
  const pages = useMemo(() => {
    const out: Page[] = [];
    let cur: Word[] = [];
    const flush = () => {
      if (cur.length) out.push({ words: cur, startMs: cur[0].startMs, endMs: cur.at(-1)!.endMs });
      cur = [];
    };
    for (const w of words) {
      const len = cur.map((x) => x.text).join("").trim().length;
      if (cur.length && !w.text.startsWith("-") && (cur.length >= MAX_WORDS || len + w.text.length > MAX_CHARS || w.startMs - cur.at(-1)!.endMs > 400)) flush();
      cur.push(w);
      if (w.hardBreak || (w.pageBreakAfter && cur.length >= 2)) flush();
    }
    flush();
    // merge a lone word into the previous page when it still fits
    for (let i = out.length - 1; i > 0; i--) {
      const a = out[i - 1];
      const b = out[i];
      const len = [...a.words, ...b.words].map((x) => x.text).join("").trim().length;
      if (b.words.length === 1 && a.words.length + 1 <= MAX_WORDS && len <= MAX_CHARS && b.startMs - a.endMs < 250 && !a.words.at(-1)!.hardBreak) {
        out.splice(i - 1, 2, { words: [...a.words, ...b.words], startMs: a.startMs, endMs: b.endMs });
      }
    }
    return out;
  }, [words]);
  return (
    <>
      {pages.map((p, i) => {
        const from = Math.round((p.startMs / 1000) * fps);
        const next = pages[i + 1];
        const end = Math.round(Math.min(next ? (next.startMs / 1000) * fps : Infinity, (p.endMs / 1000) * fps + 8));
        if (end <= from) return null;
        return (
          <Sequence key={i} name={`Caption ${i}`} from={from} durationInFrames={end - from}>
            <AbsoluteFill style={{ top: box.top, left: box.left, width: box.width, alignItems: "center" }}>
              <div style={{ ...textStyle, fontSize: box.fontSize, lineHeight: 1.12, whiteSpace: "pre-wrap" }}>
                {p.words.map((w, k) => (
                  <span key={k} style={{ color: w.color ? HL[w.color] : "white" }}>
                    {k === 0 ? w.text.trimStart() : w.text}
                  </span>
                ))}
              </div>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </>
  );
};

export const rawTextStyle = textStyle;

export const RawNameTag: React.FC<{ from: number | null; name: string; role: string }> = ({ from, name, role }) => {
  const { fps } = useVideoConfig();
  if (from == null) return null;
  return (
    <Sequence name="Name tag" from={from} durationInFrames={Math.round(2.5 * fps)}>
      <AbsoluteFill style={{ top: SAFE.top + 40, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
        <div style={{ ...textStyle, fontSize: 50, fontWeight: 700, textTransform: "none", WebkitTextStroke: "2px rgba(0,0,0,0.7)" }}>
          {name} · {role}
        </div>
      </AbsoluteFill>
    </Sequence>
  );
};
