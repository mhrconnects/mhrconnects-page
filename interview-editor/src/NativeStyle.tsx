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

const Page: React.FC<{ page: TikTokPage; polish: boolean }> = ({ page, polish }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = page.startMs + (frame / fps) * 1000;
  return (
    <AbsoluteFill style={{ top: 1110, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
      <div
        style={{
          fontFamily: bodyFont,
          fontWeight: polish ? 700 : 800,
          fontSize: polish ? 54 : 58,
          letterSpacing: polish ? 1 : 0,
          lineHeight: 1.1,
          textTransform: "uppercase",
          textAlign: "center",
          color: "white",
          WebkitTextStroke: polish ? "2px rgba(0,0,0,0.55)" : "6px black",
          paintOrder: "stroke fill",
          textShadow: polish ? "0 2px 14px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9)" : "0 3px 8px rgba(0,0,0,0.6)",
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

export const NativeCaptions: React.FC<{ words: Word[]; polish?: boolean }> = ({ words, polish = false }) => {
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
            <Page page={p} polish={polish} />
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

// Premium finish over the footage: soft vignette plus gentle top/bottom shading for the text.
export const PolishOverlay: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
    <AbsoluteFill
      style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.35) 100%)" }}
    />
  </>
);

// Premium title: spaced white letters, the last label in gold, no box.
export const PremiumTitle: React.FC<{ labels: string[] }> = ({ labels }) => (
  <AbsoluteFill style={{ top: SAFE.top + 16, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
    <Interactive.Div
      name="Title"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        fontFamily: bodyFont,
        fontWeight: 800,
        fontSize: 34,
        letterSpacing: 7,
        textTransform: "uppercase",
        color: "white",
        textShadow: "0 2px 12px rgba(0,0,0,0.8)",
        whiteSpace: "nowrap",
        padding: "12px 26px",
        borderRadius: 999,
        backgroundColor: "rgba(0,0,0,0.45)",
        border: "1px solid rgba(255,255,255,0.18)",
      }}
    >
      {labels.map((l, i) => (
        <span key={l} style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {i > 0 ? <span style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: YELLOW }} /> : null}
          <span style={{ color: i === labels.length - 1 && labels.length > 1 ? YELLOW : "white" }}>{l}</span>
        </span>
      ))}
    </Interactive.Div>
  </AbsoluteFill>
);
