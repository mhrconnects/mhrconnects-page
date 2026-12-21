import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Background } from "./components/Background";
import { Caption } from "./components/Caption";
import { FPS, OUTRO_SECONDS, lineFrames, totalFrames } from "./timing";
import { THEMES, type ShortProps } from "./types";
import sample from "../scripts/discipline.json";

const calculateMetadata: CalculateMetadataFunction<ShortProps> = ({ props }) => ({
  durationInFrames: totalFrames(props.lines, Boolean(props.cta)),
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
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const accent = THEMES[theme].accent;
  let start = 0;

  const volume = (f: number) =>
    interpolate(f, [0, 20, durationInFrames - 30, durationInFrames], [0, 0.6, 0.6, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const progress = frame / durationInFrames;

  return (
    <AbsoluteFill>
      <Background theme={theme} src={background} />
      {music ? <Audio src={staticFile(music)} volume={volume} /> : null}

      {lines.map((line, i) => {
        const frames = lineFrames(line);
        const from = start;
        start += frames;
        return (
          <Sequence key={i} from={from} durationInFrames={frames}>
            <Caption text={line.text} accent={accent} frames={frames} />
          </Sequence>
        );
      })}

      {cta ? (
        <Sequence from={start} durationInFrames={Math.round(OUTRO_SECONDS * FPS)}>
          <Caption text={cta} accent={accent} frames={Math.round(OUTRO_SECONDS * FPS) + 8} />
        </Sequence>
      ) : null}

      {/* Channel label + progress bar, kept inside the safe area */}
      <div
        style={{
          position: "absolute",
          top: 140,
          width: "100%",
          textAlign: "center",
          color: "rgba(255,255,255,0.85)",
          fontFamily: "'Montserrat', 'Arial', sans-serif",
          fontWeight: 700,
          fontSize: 44,
          letterSpacing: 6,
          textTransform: "uppercase",
        }}
      >
        {channel}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 260,
          left: 140,
          right: 140,
          height: 8,
          borderRadius: 4,
          background: "rgba(255,255,255,0.2)",
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            borderRadius: 4,
            background: accent,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
