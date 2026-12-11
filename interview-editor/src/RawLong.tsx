// Raw long-form for YouTube (16:9): the original wide shot, hard cuts only, plain white captions
// and a plain name tag. No hooks, badges, stickers or pop-ups.
import { Video } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { RawCaptions, rawTextStyle } from "./RawStyle";
import type { Word } from "./types";

export type RawLongData = {
  slug: string;
  source: string;
  guest: { name: string; role: string };
  teaserFrames: number;
  totalFrames: number;
  nameTagFrom: number;
  segments: { kind: "teaser" | "main"; from: number; durationInFrames: number; trimBefore: number }[];
  words: Word[];
  chapters: [number, string][];
};

export const RawLongVideo: React.FC<{ data: RawLongData }> = ({ data }) => {
  const src = staticFile(`interviews/${data.source}.mp4`);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {data.segments.map((s, i) => (
        <Sequence key={i} name={`${s.kind} @ ${(s.trimBefore / 30).toFixed(1)}s`} from={s.from} durationInFrames={s.durationInFrames} premountFor={30}>
          <Video src={src} trimBefore={s.trimBefore} style={{ width: 1920, height: 1080 }} />
        </Sequence>
      ))}
      <Sequence name="Name tag" from={data.nameTagFrom} durationInFrames={110}>
        <AbsoluteFill style={{ top: 70, left: 90 }}>
          <div style={{ ...rawTextStyle, textAlign: "left", textTransform: "none", fontSize: 46, fontWeight: 700, WebkitTextStroke: "2px rgba(0,0,0,0.7)" }}>
            {data.guest.name} · {data.guest.role}
          </div>
        </AbsoluteFill>
      </Sequence>
      <RawCaptions words={data.words} box={{ top: 880, left: 260, width: 1400, fontSize: 60 }} />
    </AbsoluteFill>
  );
};
