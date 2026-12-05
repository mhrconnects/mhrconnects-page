// Instagram carousel slides (1080x1350). Render one slide: npx remotion still carousel-<n> out.png
import { AbsoluteFill, Img, staticFile } from "remotion";
import { bodyFont, COLORS, headlineFont } from "./fonts";

export type Slide = { photo: string; kind: "cover" | "quote" | "end"; title?: string; sub?: string; quote?: string; who?: string; n?: number };

export const SLIDES: Slide[] = [
  { kind: "cover", photo: "p0.jpg", title: "5 LESSONS BOXERS TAUGHT ME", sub: "Real people. Real talk." },
  { kind: "quote", photo: "p1.jpg", n: 1, quote: "Day one is now. You might not be any good. It doesn't matter. Just turn up.", who: "James · Boxer" },
  { kind: "quote", photo: "p2.jpg", n: 2, quote: "Stick to the game plan. Keep your head high.", who: "James Acheson · Boxer" },
  { kind: "quote", photo: "p3.jpg", n: 3, quote: "Keep your chin down and keep moving.", who: "Sam · Boxer" },
  { kind: "quote", photo: "p4.jpg", n: 4, quote: "Every time we lose, we look at what we did wrong and how we could be better.", who: "James · Boxer" },
  { kind: "quote", photo: "p5.jpg", n: 5, quote: "Just go one step at a time. Keep training every day.", who: "James Acheson · Boxer" },
  { kind: "end", photo: "p0.jpg", title: "SAVE THIS FOR WHEN YOU NEED IT", sub: "Follow @mhrconnects for more real talk" },
];

export const CarouselSlide: React.FC<{ index: number }> = ({ index }) => {
  const s = SLIDES[index];
  const dark = s.kind === "end";
  return (
    <AbsoluteFill style={{ backgroundColor: "black", fontFamily: bodyFont }}>
      <Img src={staticFile(`carousel/${s.photo}`)} style={{ width: 1080, height: 1350, objectFit: "cover", filter: dark ? "blur(18px) brightness(0.35)" : "contrast(1.05) saturate(1.1)" }} />
      <AbsoluteFill style={{ background: s.kind === "cover" ? "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 40%, rgba(0,0,0,0) 70%)" : "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 45%, rgba(0,0,0,0) 75%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 16%)" }} />
      <div style={{ position: "absolute", top: 54, left: 60, right: 60, display: "flex", justifyContent: "space-between", color: "white", fontWeight: 800, fontSize: 28, letterSpacing: 6, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
        <span>MHRCONNECTS</span>
        {s.kind === "quote" ? <span style={{ color: COLORS.guest }}>{s.n}/5</span> : null}
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 120, display: "flex", flexDirection: "column", gap: 24 }}>
        {s.kind === "quote" ? (
          <>
            <div style={{ fontFamily: headlineFont, fontSize: s.quote!.length > 60 ? 84 : 104, lineHeight: 1.02, color: "white", textTransform: "uppercase", textShadow: "0 6px 24px rgba(0,0,0,0.7)" }}>
              “{s.quote}”
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontWeight: 800, fontSize: 36, color: COLORS.guest, letterSpacing: 2, textTransform: "uppercase" }}>
              <div style={{ width: 54, height: 6, backgroundColor: COLORS.guest }} />
              {s.who}
            </div>
          </>
        ) : (
          <>
            <div style={{ fontFamily: headlineFont, fontSize: s.kind === "cover" ? 150 : 120, lineHeight: 0.98, color: "white", textTransform: "uppercase", textShadow: "0 6px 24px rgba(0,0,0,0.7)" }}>{s.title}</div>
            <div style={{ display: "inline-block", alignSelf: "flex-start", padding: "10px 24px", backgroundColor: COLORS.guest, color: "#111", fontWeight: 800, fontSize: 38, borderRadius: 12 }}>{s.sub}</div>
          </>
        )}
      </div>
      {s.kind === "cover" ? <div style={{ position: "absolute", right: 60, bottom: 50, color: "white", fontWeight: 800, fontSize: 32, letterSpacing: 3 }}>SWIPE →</div> : null}
    </AbsoluteFill>
  );
};
