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
import { VoiceGlow } from "./components/VoiceGlow";
import { body } from "./fonts";
import { pickScene, type SceneName } from "./stick/scenes";
import { StickScene } from "./stick/StickScene";
import { FPS, LEAD, ctaFrames, lineFrames, totalFrames, wordStarts } from "./timing";
import { THEMES, type Line, type ShortProps } from "./types";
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

/** Cross-fade length between scenes. */
const XFADE = 12;

/**
 * Decides the stick-figure scene for every line. Consecutive lines with the
 * same scene play as one continuous scene. Lines without a scene continue the
 * previous one; with no scenes set at all, lines are grouped in pairs and each
 * pair gets a scene from its words, ending on the summit.
 */
const resolveScenes = (lines: Line[]): (SceneName | null)[] => {
  const explicit = lines.some((l) => l.scene);
  if (explicit) {
    let last: SceneName | null = null;
    return lines.map((l, i) => {
      if (l.scene === "none") return (last = null);
      last = l.scene ?? last ?? pickScene(l.text, i);
      return last;
    });
  }
  const groups = Math.max(1, Math.round(lines.length / 2));
  const per = lines.length / groups;
  const out: SceneName[] = [];
  let prev: SceneName | null = null;
  for (let g = 0; g < groups; g++) {
    const chunk = lines.slice(Math.round(g * per), Math.round((g + 1) * per));
    let s: SceneName = g === groups - 1 && groups > 1 ? "summit" : pickScene(chunk.map((l) => l.text).join(" "), g);
    if (s === prev) s = (["walk", "climb", "push", "run"] as SceneName[]).find((x) => x !== prev) ?? s;
    chunk.forEach(() => out.push(s));
    prev = s;
  }
  return out;
};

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

  // Timeline of caption lines (the CTA is the last "line")
  const all = [...lines.map((l) => ({ ...l, frames: lineFrames(l) }))];
  if (cta) all.push({ text: cta, voice: ctaVoice, frames: ctaFrames(ctaVoice) });
  let cursor = 0;
  const timed = all.map((l) => {
    const from = cursor;
    cursor += l.frames;
    return { ...l, from };
  });

  // Group lines into continuous scenes; the CTA continues the last scene
  const sceneOf = stickman ? resolveScenes(lines) : lines.map(() => null);
  if (cta) sceneOf.push(sceneOf[sceneOf.length - 1] ?? null);
  const acts: { scene: SceneName | null; from: number; frames: number }[] = [];
  timed.forEach((l, i) => {
    const last = acts[acts.length - 1];
    if (last && last.scene === sceneOf[i]) last.frames += l.frames;
    else acts.push({ scene: sceneOf[i], from: l.from, frames: l.frames });
  });

  const musicLevel = hasVoice ? 0.12 : 0.55;
  const musicVolume = (f: number) =>
    interpolate(f, [0, 20, durationInFrames - 30, durationInFrames], [0, musicLevel, musicLevel, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const label = frame === 0 ? 1 : spring({ frame: frame + 10, fps, config: { damping: 18 } });

  return (
    <AbsoluteFill>
      <Background theme={theme} src={background} />
      {music ? <Audio src={staticFile(music)} volume={musicVolume} /> : null}

      {/* Scenes: each starts XFADE frames early and dissolves over the previous one */}
      {acts.map((a, i) =>
        a.scene ? (
          <Sequence
            key={`act${i}`}
            from={i === 0 ? 0 : a.from - XFADE}
            durationInFrames={a.frames + (i === 0 ? 0 : XFADE)}
            name={`Scene: ${a.scene}`}
          >
            <StickScene scene={a.scene} frames={a.frames + (i === 0 ? 0 : XFADE)} theme={theme} uid={`a${i}-`} fadeIn={i === 0 ? 0 : XFADE} />
          </Sequence>
        ) : null,
      )}

      {/* Soft light bloom over each scene change (not over every line) */}
      {acts.slice(1).map((a, i) => (
        <Sequence key={`leak${i}`} from={a.from - XFADE} durationInFrames={XFADE + 6} layout="none">
          <LightLeak seed={i * 3 + 1} accent={accent} />
        </Sequence>
      ))}

      {timed.map((l, i) => {
        const withScene = Boolean(sceneOf[i]);
        const isCta = cta !== undefined && i === timed.length - 1;
        const words = l.text.split(/\s+/).filter(Boolean);
        const hitIndex = words.findIndex((w) => w.startsWith("*"));
        const hitFrame = hitIndex >= 0 ? Math.round(wordStarts(words, l.frames, l.voice)[hitIndex]) : -1;
        const actStart = acts.some((a) => a.from === l.from) && i > 0;
        const size = withScene ? (i === 0 ? 112 : 104) : i === 0 ? 136 : 120;
        return (
          <Sequence key={i} from={l.from} durationInFrames={l.frames} name={l.text}>
            {l.voice ? (
              <Sequence from={LEAD} layout="none">
                <Audio src={staticFile(l.voice.src)} />
                <VoiceGlow src={l.voice.src} accent={accent} bars={!withScene} />
              </Sequence>
            ) : null}
            {withScene ? (
              <div style={{ position: "absolute", left: 0, right: 0, top: 200, height: 600 }}>
                <Caption text={l.text} accent={accent} frames={l.frames} voice={l.voice} size={isCta ? 96 : size} instant={i === 0} />
              </div>
            ) : (
              <Caption text={l.text} accent={accent} frames={l.frames} voice={l.voice} size={size} instant={i === 0} />
            )}
            {sfx ? (
              <>
                {actStart ? <Audio src={staticFile("sfx/whoosh.wav")} volume={0.3} /> : null}
                {hitFrame >= 0 ? (
                  <Sequence from={hitFrame} layout="none">
                    <Audio src={staticFile("sfx/impact.wav")} volume={0.4} />
                  </Sequence>
                ) : null}
              </>
            ) : null}
          </Sequence>
        );
      })}

      {/* Channel label */}
      <div
        style={{
          position: "absolute",
          top: 120,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
          opacity: label,
          color: "rgba(255,255,255,0.9)",
          fontFamily: body,
          fontWeight: 700,
          fontSize: 40,
          letterSpacing: 8,
          textTransform: "uppercase",
        }}
      >
        <div style={{ width: 14, height: 14, borderRadius: 7, background: accent, boxShadow: `0 0 16px ${accent}` }} />
        {channel}
      </div>

      {/* Progress bar */}
      <div style={{ position: "absolute", bottom: 230, left: 140, right: 140, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.18)" }}>
        <div style={{ width: `${(frame / durationInFrames) * 100}%`, height: "100%", borderRadius: 4, background: accent, boxShadow: `0 0 18px ${accent}` }} />
      </div>
    </AbsoluteFill>
  );
};
