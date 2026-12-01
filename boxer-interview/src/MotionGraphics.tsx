import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Quote, Sticker } from "./edit-data";
import { bodyFont, COLORS, headlineFont } from "./fonts";
import { SAFE, SAFE_WIDTH } from "./safe-zone";

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const overshoot = Easing.bezier(0.34, 1.56, 0.64, 1);
export const STICKER_COLOR = "#FF5A4E";

// Extra time a quote stays up after the line ends, so it can be read.
export const QUOTE_HOLD_MS = 500;
export const quoteFrames = (q: Quote, fps: number) => ({
  from: Math.round((q.startMs / 1000) * fps),
  durationInFrames: Math.max(Math.round(1.4 * fps), Math.round(((q.endMs - q.startMs + QUOTE_HOLD_MS) / 1000) * fps)),
});

// Big kinetic typography: words slam in one by one, last line sits on a highlighter bar.
const KineticQuote: React.FC<{ quote: Quote }> = ({ quote }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const allWords = quote.lines.flatMap((l, li) => l.split(" ").map((w) => ({ w, li })));
  // Spread word entrances over the first ~60% of the spoken line.
  const spokenFrames = ((quote.endMs - quote.startMs) / 1000) * fps;
  const step = Math.max(3, Math.min(8, (spokenFrames * 0.6) / allWords.length));
  const exit = interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const highlight = COLORS[quote.speaker];
  let wordIndex = 0;

  return (
    <AbsoluteFill style={{ top: 960, left: SAFE.left, width: SAFE_WIDTH, alignItems: "center" }}>
      <Interactive.Div
        name="Quote"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          opacity: exit,
          rotate: "-2deg",
          scale: interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0.9], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {quote.lines.map((l, li) => {
          const isLast = li === quote.lines.length - 1;
          const lineStart = wordIndex * step;
          const words = l.split(" ");
          const lineEl = (
            <div
              key={li}
              style={{
                position: "relative",
                display: "flex",
                gap: 22,
                padding: isLast ? "6px 26px 2px" : 0,
                fontFamily: headlineFont,
                fontSize: isLast ? 136 : 104,
                lineHeight: 1,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              }}
            >
              {isLast ? (
                // highlighter bar sweeps in behind the last line
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundColor: highlight,
                    borderRadius: 14,
                    transformOrigin: "0% 50%",
                    scale: `${interpolate(frame, [lineStart, lineStart + 7], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: ease,
                    })} 1`,
                    boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
                  }}
                />
              ) : null}
              {words.map((w, wi) => {
                const start = (wordIndex++) * step;
                return (
                  <span
                    key={wi}
                    style={{
                      position: "relative",
                      display: "inline-block",
                      color: isLast ? "#111" : "white",
                      textShadow: isLast ? "none" : "0 8px 30px rgba(0,0,0,0.75)",
                      WebkitTextStroke: isLast ? "0" : "10px black",
                      paintOrder: "stroke fill",
                      opacity: interpolate(frame, [start, start + 2], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                      scale: interpolate(frame, [start, start + 6], [1.8, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                        easing: ease,
                        output: "perceptual-scale",
                      }),
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          );
          return lineEl;
        })}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const Quotes: React.FC<{ quotes: Quote[] }> = ({ quotes }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {quotes.map((q, i) => (
        <Sequence key={i} name={`Quote: ${q.lines.join(" ")}`} {...quoteFrames(q, fps)}>
          <KineticQuote quote={q} />
        </Sequence>
      ))}
    </>
  );
};

// Pop-up fact sticker with a springy entrance and a little wobble.
const StickerCard: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ top: SAFE.top + 120, left: SAFE.left + 10 }}>
      <Interactive.Div
        name={`Sticker ${text}`}
        style={{
          width: "fit-content",
          padding: "18px 30px",
          borderRadius: 22,
          backgroundColor: STICKER_COLOR,
          border: "6px solid white",
          boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 48,
          color: "white",
          textTransform: "uppercase",
          letterSpacing: 1,
          rotate: `${-5 + Math.sin(frame / 6) * 1.2}deg`,
          scale: interpolate(frame, [0, 0.35 * fps, durationInFrames - 6, durationInFrames], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: [overshoot, Easing.linear, Easing.in(Easing.quad)],
          }),
        }}
      >
        {text}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const Stickers: React.FC<{ stickers: Sticker[] }> = ({ stickers }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {stickers.map((s, i) => (
        <Sequence
          key={i}
          name={`Sticker: ${s.text}`}
          from={Math.round((s.startMs / 1000) * fps)}
          durationInFrames={Math.round(2.8 * fps)}
        >
          <StickerCard text={s.text} />
        </Sequence>
      ))}
    </>
  );
};
