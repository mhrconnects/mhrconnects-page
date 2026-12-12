import { createTikTokStyleCaptions, type TikTokPage } from "@remotion/captions";
import { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { type Quote, type Speaker, type Word } from "./types";
import { QUOTE_HOLD_MS } from "./MotionGraphics";
import { bodyFont, COLORS } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";

const SWITCH_CAPTIONS_EVERY_MS = 1100;

const speakerAt = (words: Word[], ms: number): Speaker =>
  (words.find((w) => w.startMs <= ms && w.endMs > ms) ?? words.find((w) => w.startMs >= ms) ?? words[0]).speaker;

const CaptionPage: React.FC<{ page: TikTokPage; speaker: Speaker }> = ({ page, speaker }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const absoluteTimeMs = page.startMs + (frame / fps) * 1000;
  const highlight = COLORS[speaker];

  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: 1050, left: SAFE.left, width: SAFE_WIDTH }}>
      <div
        style={{
          scale: interpolate(frame, [0, 6], [0.85, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          width: SAFE_WIDTH,
          textAlign: "center",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 74,
          lineHeight: 1.1,
          textTransform: "uppercase",
          color: "white",
          WebkitTextStroke: "14px black",
          paintOrder: "stroke fill",
          textShadow: "0 8px 24px rgba(0,0,0,0.6)",
          whiteSpace: "pre-wrap",
        }}
      >
        {page.tokens.map((token, i) => {
          const active = token.fromMs <= absoluteTimeMs && token.toMs > absoluteTimeMs;
          return (
            <span
              key={`${token.fromMs}-${i}`}
              style={{
                color: active ? highlight : "white",
                display: "inline-block",
                scale: active ? 1.08 : 1,
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC<{ words: Word[]; quotes: Quote[] }> = ({ words: allWords, quotes }) => {
  // Words covered by a kinetic quote are shown by the quote instead.
  const words = useMemo(
    () => allWords.filter((w) => !quotes.some((q) => w.startMs >= q.startMs - 50 && w.startMs < q.endMs + QUOTE_HOLD_MS)),
    [allWords, quotes],
  );
  const { fps } = useVideoConfig();
  const { pages } = useMemo(() => {
    const raw = createTikTokStyleCaptions({ captions: words, combineTokensWithinMilliseconds: SWITCH_CAPTIONS_EVERY_MS }).pages;
    // Max 2 lines: split any page with too many letters (fast talkers) into smaller pages.
    const MAX_CHARS = 26;
    const out: TikTokPage[] = [];
    for (const pg of raw) {
      let cur: TikTokPage["tokens"] = [];
      const flush = () => {
        if (!cur.length) return;
        out.push({ ...pg, text: cur.map((t) => t.text).join(""), startMs: cur[0].fromMs, tokens: cur, durationMs: cur.at(-1)!.toMs - cur[0].fromMs });
        cur = [];
      };
      for (const t of pg.tokens) {
        const len = cur.map((x) => x.text).join("").trim().length;
        if (cur.length && len + t.text.length > MAX_CHARS) flush();
        cur.push(t);
      }
      flush();
    }
    return { pages: out };
  }, [words]);

  return (
    <AbsoluteFill>
      {pages.map((page, index) => {
        const next = pages[index + 1] ?? null;
        const startFrame = Math.round((page.startMs / 1000) * fps);
        const endFrame = Math.round(
          Math.min(next ? (next.startMs / 1000) * fps : Infinity, startFrame + (SWITCH_CAPTIONS_EVERY_MS / 1000) * fps + 12,
            // don't let a line hang on screen after the person stops talking
            ((page.startMs + page.durationMs + 350) / 1000) * fps),
        );
        const durationInFrames = endFrame - startFrame;
        if (durationInFrames <= 0) return null;
        return (
          <Sequence key={index} name={`Caption ${index}`} from={startFrame} durationInFrames={durationInFrames}>
            <CaptionPage page={page} speaker={speakerAt(words, page.startMs + 1)} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
