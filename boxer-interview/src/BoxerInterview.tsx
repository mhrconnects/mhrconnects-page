import { AbsoluteFill, Sequence } from "remotion";
import { Captions } from "./Captions";
import { Brand, Hook, NameTags, ProgressBar } from "./Overlays";
import { SpeakerShots } from "./SpeakerShots";

export const BoxerInterview: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <SpeakerShots />
      {/* Soft gradients so text stays readable over a bright gym background */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)",
        }}
      />
      <Sequence name="Hook" durationInFrames={125}>
        <Hook />
      </Sequence>
      <Sequence name="Brand" from={125}>
        <Brand />
      </Sequence>
      <NameTags />
      <Captions />
      <ProgressBar />
    </AbsoluteFill>
  );
};
