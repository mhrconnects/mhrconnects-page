import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Background } from "./components/Background";
import { Caption } from "./components/Caption";
import { LightLeak } from "./components/LightLeak";
import { SubscribeButton } from "./components/SubscribeButton";
import { VoiceGlow } from "./components/VoiceGlow";
import { body } from "./fonts";
import { pickScene } from "./stick/scenes";
import { StickScene } from "./stick/StickScene";
import { FPS, LEAD, ctaFrames, lineFrames, totalFrames, wordStarts } from "./timing";
import { THEMES, type ShortProps } from "./types";
import sample from "../generated/discipline.json";

const calculateMetadata: CalculateMetadataFunction<ShortProps> = ({ props }) => ({
  durationInFrames: totalFrames(props.lines, props.cta, props.ctaVoice),
});

export const ShortComposition = () => (
  <Composition
    id="Short"
    component={Short}
    durationInFrames={300}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={sample as ShortProps}
    calculateMetadata={calculateMetadata}
  />
);

export const Short: React.FC<ShortProps> = ({
  channel,
  lines,
  theme,
  music,
  background,
  cta,
  ctaVoice,
  sfx = true,
  stickman = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { accent } = THEMES[theme];
  const hasVoice = lines.some((l) => l.voice);

  const scenes = lines.map((line, i) => ({ ...line, frames: lineFrames(line), index: i }));
  if (cta) scenes.push({ text: cta, voice: ctaVoice, frames: ctaFrames(ctaVoice), index: -1 });
  let cursor = 0;
  const timed = scenes.map((s) => {
    const from = cursor;
    cursor += s.frames;
    return { ...s, from };
  });

  const musicLevel = hasVoice ? 0.12 : 0.55;
  const musicVolume = (f: number) =>
    interpolate(f, [0, 20, durationInFrames - 30, durationInFrames], [0, musicLevel, musicLevel, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const label = spring({ frame: frame - 4, fps, config: { damping: 18 } });

  return (
    <AbsoluteFill>
      <Background theme={theme} src={background} />
      {music ? <Audio src={staticFile(music)} volume={musicVolume} /> : null}

      {timed.map((s, i) => {
        const isCta = s.index === -1;
        const scene = !stickman || isCta || s.scene === "none" ? null : (s.scene ?? pickScene(s.text, s.index));
        const words = s.text.split(/\s+/).filter(Boolean);
        const hitIndex = words.findIndex((w) => w.startsWith("*"));
        const hitFrame =
          hitIndex >= 0 ? Math.round(wordStarts(words, s.frames, s.voice)[hitIndex]) : -1;
        return (
          <Sequence key={i} from={s.from} durationInFrames={s.frames} name={s.text}>
            {s.voice ? (
              <Sequence from={LEAD} layout="none">
                <Audio src={staticFile(s.voice.src)} />
                <VoiceGlow src={s.voice.src} accent={accent} bars={!scene} />
              </Sequence>
            ) : null}
            {isCta ? (
              <>
                <AbsoluteFill style={{ transform: "translateY(-260px)" }}>
                  <Caption text={s.text} accent={accent} frames={s.frames + 8} voice={s.voice} size={104} />
                </AbsoluteFill>
                <SubscribeButton delay={s.voice ? LEAD + 6 : 8} />
              </>
            ) : scene ? (
              <>
                <StickScene scene={scene} frames={s.frames} accent={accent} />
                {/* Caption sits in the upper half, above the stage */}
                <div style={{ position: "absolute", left: 0, right: 0, top: 230, height: 620 }}>
                  <Caption text={s.text} accent={accent} frames={s.frames} voice={s.voice} size={i === 0 ? 118 : 106} />
                </div>
              </>
            ) : (
              <Caption
                text={s.text}
                accent={accent}
                frames={s.frames}
                voice={s.voice}
                size={i === 0 ? 136 : 120}
              />
            )}
            {sfx ? (
              <>
                <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />
                {hitFrame >= 0 ? (
                  <Sequence from={hitFrame} layout="none">
                    <Audio src={staticFile("sfx/impact.wav")} volume={0.45} />
                  </Sequence>
                ) : null}
              </>
            ) : null}
          </Sequence>
        );
      })}

      {/* Light leak over every cut */}
      {timed.slice(1).map((s, i) => (
        <Sequence key={`leak${i}`} from={s.from - 9} durationInFrames={22} layout="none">
          <LightLeak seed={i * 3 + 1} accent={accent} />
        </Sequence>
      ))}

      {/* Channel label */}
      <div
        style={{
          position: "absolute",
          top: 140,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
          opacity: label,
          transform: `translateY(${(1 - label) * -30}px)`,
          color: "rgba(255,255,255,0.9)",
          fontFamily: body,
          fontWeight: 700,
          fontSize: 44,
          letterSpacing: 8,
          textTransform: "uppercase",
        }}
      >
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: 8,
            background: accent,
            boxShadow: `0 0 ${16 + 10 * Math.sin(frame / 6)}px ${accent}`,
          }}
        />
        {channel}
      </div>

      {/* Progress bar */}
      <div
        style={{
          position: "absolute",
          bottom: 260,
          left: 140,
          right: 140,
          height: 8,
          borderRadius: 4,
          background: "rgba(255,255,255,0.18)",
        }}
      >
        <div
          style={{
            width: `${(frame / durationInFrames) * 100}%`,
            height: "100%",
            borderRadius: 4,
            background: accent,
            boxShadow: `0 0 18px ${accent}`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
