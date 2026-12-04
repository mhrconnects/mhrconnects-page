// The user's own TikTok look (from their best-performing videos): both people in one steady shot,
// small 1–3 word captions (white, spoken word in yellow) just below the middle, and small white
// labels at the top like "Part 2" / "Mental health". No hooks, badges, stickers or quote slams.
import { createTikTokStyleCaptions, type TikTokPage } from "@remotion/captions";
import { useMemo } from "react";
import { AbsoluteFill, Interactive, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { bodyFont } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";
import type { Word } from "./types";

const YELLOW = "#FFD400";

const Page: React.FC<{ page: TikTokPage }> = ({ page }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = page.startMs + (frame / fps) * 1000;
  return (
    <AbsoluteFill style={{ top: 1110, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
      <div
        style={{
          fontFamily: bodyFont,
          fontWeight: 800,
          fontSize: 58,
          lineHeight: 1.1,
          textTransform: "uppercase",
          textAlign: "center",
          color: "white",
          WebkitTextStroke: "6px black",
          paintOrder: "stroke fill",
          textShadow: "0 3px 8px rgba(0,0,0,0.6)",
          whiteSpace: "pre-wrap",
        }}
      >
        {page.tokens.map((t, i) => (
          <span key={i} style={{ color: t.fromMs <= now && t.toMs > now ? YELLOW : "white" }}>
            {t.text}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const NativeCaptions: React.FC<{ words: Word[] }> = ({ words }) => {
  const { fps } = useVideoConfig();
  // ~600 ms per page gives 1–3 words at a time
  const { pages } = useMemo(() => createTikTokStyleCaptions({ captions: words, combineTokensWithinMilliseconds: 600 }), [words]);
  return (
    <>
      {pages.map((p, i) => {
        const from = Math.round((p.startMs / 1000) * fps);
        const next = pages[i + 1];
        const end = Math.round(Math.min(next ? (next.startMs / 1000) * fps : Infinity, from + 0.6 * fps + 10));
        if (end <= from) return null;
        return (
          <Sequence key={i} name={`Caption ${i}`} from={from} durationInFrames={end - from}>
            <Page page={p} />
          </Sequence>
        );
      })}
    </>
  );
};

export const TopLabels: React.FC<{ labels: string[] }> = ({ labels }) => (
  <AbsoluteFill style={{ top: SAFE.top + 10, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
    <Interactive.Div name="Labels" style={{ display: "flex", gap: 14 }}>
      {labels.map((l) => (
        <div
          key={l}
          style={{
            padding: "6px 16px",
            borderRadius: 8,
            backgroundColor: "white",
            color: "black",
            fontFamily: bodyFont,
            fontWeight: 700,
            fontSize: 38,
            whiteSpace: "nowrap",
          }}
        >
          {l}
        </div>
      ))}
    </Interactive.Div>
  </AbsoluteFill>
);
