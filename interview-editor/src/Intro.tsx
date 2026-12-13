import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { bodyFont, headlineFont } from "./fonts";

// MHRCONNECTS channel intro: 5s, 16:9.
// 0–3s: 10 fast hard cuts across guests of real interview footage + "REAL PEOPLE. / REAL TALK."
// 3–5.2s: logo hit on black with a gold sheen.
export const INTRO_FRAMES = 156;
const SHOT = 9; // frames per shot (0.3s)
const SHOTS = ["s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10"];
const LOGO_AT = SHOTS.length * SHOT; // 90
export const GOLD = "#E8C670";

const Shot: React.FC<{ src: string }> = ({ src }) => {
  const f = useCurrentFrame();
  const scale = interpolate(f, [0, SHOT], [1.14, 1.04], { easing: Easing.out(Easing.cubic) });
  const flash = interpolate(f, [0, 2], [0.35, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <Video
          src={staticFile(`intro/${src}.mp4`)}
          trimBefore={3}
          muted
          style={{ width: 1920, height: 1080, filter: "grayscale(0.5) contrast(1.35) brightness(0.7) sepia(0.15)" }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(0,0,0,0.75) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "white", opacity: flash }} />
    </AbsoluteFill>
  );
};

const BigWord: React.FC<{ text: string; color: string }> = ({ text, color }) => {
  const f = useCurrentFrame();
  const scale = interpolate(f, [0, 6], [1.12, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const spacing = interpolate(f, [0, 45], [14, 26]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          fontFamily: headlineFont,
          fontSize: 230,
          color,
          letterSpacing: spacing,
          transform: `scale(${scale})`,
          textShadow: "0 8px 40px rgba(0,0,0,0.85)",
          textTransform: "uppercase",
          lineHeight: 1,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

export const LogoHit: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 11, stiffness: 140, mass: 0.7 } });
  const iconScale = interpolate(pop, [0, 1], [0.55, 1]);
  const iconRot = interpolate(pop, [0, 1], [-25, 0]);
  const iconOpacity = interpolate(f, [0, 3], [0, 1], { extrapolateRight: "clamp" });

  const wordIn = interpolate(f, [7, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const lineW = interpolate(f, [12, 30], [0, 520], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const tagIn = interpolate(f, [20, 32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sheen = interpolate(f, [24, 46], [-40, 140], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  const glow = interpolate(f, [0, 6, 40], [0, 0.55, 0.3], { extrapolateRight: "clamp" });
  const shake = f < 6 ? Math.sin(f * 2.7) * (6 - f) * 1.6 : 0;
  const fadeOut = interpolate(f, [58, 66], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#050403", opacity: fadeOut, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, rgba(232,198,112,${glow * 0.45}) 0%, rgba(232,198,112,0) 45%)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.8) 100%)" }} />
      {/* icon */}
      <div style={{ position: "absolute", left: 960 - 150, top: 215, width: 300, height: 300, opacity: iconOpacity, transform: `scale(${iconScale}) rotate(${iconRot}deg)` }}>
        <Img src={staticFile("intro/logo-icon.png")} style={{ width: 300, height: 300, filter: `drop-shadow(0 0 ${30 * glow}px rgba(232,198,112,0.9))` }} />
      </div>
      {/* wordmark with sheen */}
      <div style={{ position: "absolute", left: 960 - 370, top: 575 + (1 - wordIn) * 30, width: 740, height: 92, opacity: wordIn }}>
        <Img src={staticFile("intro/logo-word.png")} style={{ width: 740, height: 92 }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            WebkitMaskImage: `url(${staticFile("intro/logo-word.png")})`,
            WebkitMaskSize: "100% 100%",
            background: `linear-gradient(100deg, rgba(0,0,0,0) ${sheen - 18}%, ${GOLD} ${sheen}%, rgba(0,0,0,0) ${sheen + 18}%)`,
          }}
        />
      </div>
      {/* gold rule */}
      <div style={{ position: "absolute", top: 705, left: 960 - lineW / 2, width: lineW, height: 3, backgroundColor: GOLD, boxShadow: `0 0 18px ${GOLD}` }} />
      {/* tagline */}
      <div
        style={{
          position: "absolute",
          top: 735,
          width: "100%",
          textAlign: "center",
          fontFamily: bodyFont,
          fontWeight: 600,
          fontSize: 30,
          letterSpacing: interpolate(tagIn, [0, 1], [4, 14]),
          color: GOLD,
          opacity: tagIn,
        }}
      >
        REAL PEOPLE · REAL TALK
      </div>
    </AbsoluteFill>
  );
};

export const MhrIntro: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {SHOTS.map((s, i) => (
        <Sequence key={s} from={i * SHOT} durationInFrames={SHOT} premountFor={30}>
          <Shot src={s} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={LOGO_AT / 2}>
        <BigWord text="Real people." color="white" />
      </Sequence>
      <Sequence from={LOGO_AT / 2} durationInFrames={LOGO_AT / 2}>
        <BigWord text="Real talk." color={GOLD} />
      </Sequence>
      <Sequence from={LOGO_AT} durationInFrames={INTRO_FRAMES - LOGO_AT}>
        <LogoHit />
      </Sequence>
      <Audio src={staticFile("intro/intro-sfx.wav")} />
    </AbsoluteFill>
  );
};
