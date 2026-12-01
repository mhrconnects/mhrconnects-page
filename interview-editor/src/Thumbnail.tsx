// YouTube thumbnail (1280x720) for a long-form interview: a frame grabbed from the raw footage
// (public/thumbs/<slug>.jpg), punched in on the guest, with 2 lines of big text.
import { AbsoluteFill, Img, staticFile } from "remotion";
import { bodyFont, COLORS, headlineFont } from "./fonts";
import type { FullInterview } from "./FullInterview";

export type ThumbnailSpec = { frameSec: number; cropX: number; cropY: number; cropW: number; lines: [string, string] };

export const Thumbnail: React.FC<{ data: FullInterview & { thumbnail: ThumbnailSpec } }> = ({ data }) => {
  const t = data.thumbnail;
  const scale = 1280 / t.cropW;
  return (
    <AbsoluteFill style={{ backgroundColor: "black", overflow: "hidden" }}>
      <Img
        src={staticFile(`thumbs/${data.slug}.jpg`)}
        style={{
          position: "absolute",
          width: 1920 * scale,
          height: 1080 * scale,
          left: -t.cropX * scale,
          top: -t.cropY * scale,
          maxWidth: "none",
          filter: "contrast(1.15) saturate(1.25) brightness(1.05)",
        }}
      />
      {/* darken the left for the text, vignette the edges */}
      <AbsoluteFill style={{ background: "linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.55) 38%, rgba(0,0,0,0) 62%)" }} />
      <AbsoluteFill style={{ boxShadow: "inset 0 0 160px rgba(0,0,0,0.7)" }} />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 60, gap: 14 }}>
        <div
          style={{
            fontFamily: headlineFont,
            fontSize: 190,
            lineHeight: 0.9,
            color: "white",
            textTransform: "uppercase",
            WebkitTextStroke: "14px black",
            paintOrder: "stroke fill",
            textShadow: "0 12px 40px rgba(0,0,0,0.8)",
            rotate: "-3deg",
          }}
        >
          {t.lines[0]}
        </div>
        <div
          style={{
            width: "fit-content",
            padding: "10px 26px 4px",
            backgroundColor: COLORS.guest,
            borderRadius: 14,
            fontFamily: headlineFont,
            fontSize: 92,
            lineHeight: 1,
            color: "#111",
            textTransform: "uppercase",
            rotate: "-3deg",
            boxShadow: "0 12px 40px rgba(0,0,0,0.6)",
          }}
        >
          {t.lines[1]}
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          right: 34,
          top: 30,
          padding: "8px 20px",
          borderRadius: 999,
          backgroundColor: "rgba(0,0,0,0.7)",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 28,
          letterSpacing: 3,
          color: "white",
        }}
      >
        {data.host}
      </div>
    </AbsoluteFill>
  );
};
