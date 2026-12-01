import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { Captions } from "./Captions";
import { Quotes, Stickers } from "./MotionGraphics";
import { PARTS } from "./edit-data";
import { Brand, Hook, NameTags, NextPart, SafeZoneGuide } from "./Overlays";
import { SpeakerShots } from "./SpeakerShots";

export type BoxerInterviewProps = {
  part: keyof typeof PARTS;
  label: string;
  hookLine1: string;
  hookLine2: string;
  nextPartText: string | null;
  showSafeZone?: boolean;
  motionGraphics?: boolean;
};

export const BoxerInterview: React.FC<BoxerInterviewProps> = ({ part, label, hookLine1, hookLine2, nextPartText, showSafeZone = false, motionGraphics = false }) => {
  const data = PARTS[part];
  const { clips: rawClips, words } = data;
  const quotes = motionGraphics ? data.quotes : [];
  const stickers = motionGraphics ? data.stickers : [];
  const clips = motionGraphics ? rawClips : rawClips.map((c) => ({ ...c, punch: false }));
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <SpeakerShots clips={clips} />
      {/* Soft gradients so text stays readable over a bright gym background */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)",
        }}
      />
      <Sequence name="Hook" durationInFrames={125}>
        <Hook line1={hookLine1} line2={hookLine2} animated={motionGraphics} />
      </Sequence>
      <Sequence name="Brand" from={125}>
        <Brand label={label} />
      </Sequence>
      <NameTags clips={clips} />
      <Captions words={words} quotes={quotes} />
      <Quotes quotes={quotes} />
      <Stickers stickers={stickers} />
      {nextPartText ? (
        <Sequence name="Next part" from={durationInFrames - Math.round(2.5 * fps)}>
          <NextPart text={nextPartText} />
        </Sequence>
      ) : null}
      {showSafeZone ? <SafeZoneGuide /> : null}
    </AbsoluteFill>
  );
};
