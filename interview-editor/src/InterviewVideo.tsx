import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { Captions } from "./Captions";
import { INTERVIEWS } from "./interviews.generated";
import { Beats } from "./Beats";
import { Quotes, Stickers } from "./MotionGraphics";
import { Brand, BrandUnderCaptions, ComingUp, EndCard, EpisodePill, PinnedTitle, QuestionCard, Flash, Hook, NameTags, NextPart, SafeZoneGuide } from "./Overlays";
import { NativeCaptions, PolishOverlay, PremiumTitle, TopLabels } from "./NativeStyle";
import { SpeakerShots } from "./SpeakerShots";
import { RawCaptions, RawNameTag } from "./RawStyle";

export type InterviewVideoProps = {
  slug: string;
  partIndex: number;
  showSafeZone?: boolean;
  // false = Instagram version (no YouTube end card)
  endCard?: boolean;
};

export const InterviewVideo: React.FC<InterviewVideoProps> = ({ slug, partIndex, showSafeZone = false, endCard = true }) => {
  const interview = INTERVIEWS.find((i) => i.slug === slug)!;
  const part = interview.parts[partIndex];
  const multiPart = interview.format === "parts" && interview.parts.length > 1;
  const isLast = partIndex === interview.parts.length - 1;
  const { fps, durationInFrames } = useVideoConfig();

  if (part.raw) {
    return (
      <AbsoluteFill style={{ backgroundColor: "black" }}>
        <SpeakerShots clips={part.clips} slug={slug} srcWidth={interview.srcWidth} srcHeight={interview.srcHeight} layout={interview.layout} />
        <RawNameTag from={part.nameTagFrom} name={interview.guest.name} role={interview.guest.role} />
        <RawCaptions words={part.words} />
        {showSafeZone ? <SafeZoneGuide /> : null}
      </AbsoluteFill>
    );
  }
  if (interview.style === "native") {
    return (
      <AbsoluteFill style={{ backgroundColor: "black" }}>
        <AbsoluteFill style={{ filter: interview.polish ? "contrast(1.08) saturate(1.15) brightness(1.03)" : undefined }}>
          <SpeakerShots
            clips={part.clips}
            slug={slug}
            srcWidth={interview.srcWidth}
            srcHeight={interview.srcHeight}
            layout={interview.layout}
          />
        </AbsoluteFill>
        {interview.polish ? <PolishOverlay /> : null}
        {part.labels.length ? (
          interview.polish ? <PremiumTitle labels={part.labels} /> : <TopLabels labels={part.labels} />
        ) : null}
        <NativeCaptions words={part.words} polish={interview.polish} />
        {showSafeZone ? <SafeZoneGuide /> : null}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <SpeakerShots
        clips={part.clips}
        slug={slug}
        srcWidth={interview.srcWidth}
        srcHeight={interview.srcHeight}
        layout={interview.layout}
        offsetY={part.pinTitle ? 250 : 0}
      />
      {/* Soft gradients so text stays readable over a bright background */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)",
        }}
      />
      {part.teaserFrames ? (
        <>
          <Sequence name="Coming up" durationInFrames={part.teaserFrames}>
            <ComingUp />
          </Sequence>
          <Sequence name="Flash" from={part.teaserFrames} durationInFrames={8}>
            <Flash />
          </Sequence>
        </>
      ) : null}
      {part.hookStyle === "question" ? (
        <Sequence name="Question" from={part.teaserFrames} durationInFrames={part.questionFrames ?? 125}>
          <QuestionCard text={part.hook[0]} sub={part.hook[1]} />
        </Sequence>
      ) : part.hookStyle === "text" && part.hook?.length ? (
        <Sequence name="Hook" from={part.teaserFrames} durationInFrames={125}>
          <Hook line1={part.hook[0]} line2={part.hook[1]} animated={part.motionGraphics} />
        </Sequence>
      ) : null}
      {part.episodeLabel ? (
        <Sequence name="Episode" from={part.teaserFrames + 125}>
          <EpisodePill label={part.episodeLabel} />
        </Sequence>
      ) : interview.brandPosition === "top" ? (
        <Sequence name="Brand" from={part.teaserFrames + 125}>
          <Brand label={multiPart ? `PART ${partIndex + 1}` : null} host={interview.host} />
        </Sequence>
      ) : null}
      {interview.brandPosition === "under-captions" ? (
        <Sequence name="Brand under captions" from={part.teaserFrames} durationInFrames={durationInFrames - part.teaserFrames - (endCard && part.endCard ? Math.round(1.8 * fps) : 0)}>
          <BrandUnderCaptions host={interview.host} />
        </Sequence>
      ) : null}
      {part.pinTitle ? <PinnedTitle line1={part.pinTitle[0]} line2={part.pinTitle[1]} /> : null}
      <NameTags from={part.nameTagFrom} name={interview.guest.name} role={interview.guest.role} />
      <Beats beats={part.beats} />
      <Captions words={part.words} quotes={part.quotes} />
      <Quotes quotes={part.quotes} />
      <Stickers stickers={part.stickers} />
      {multiPart && !isLast ? (
        <Sequence name="Next part" from={durationInFrames - Math.round(2.5 * fps)}>
          <NextPart text={`Watch part ${partIndex + 2}`} />
        </Sequence>
      ) : null}
      {endCard && part.endCard ? (
        <Sequence name="End card" from={durationInFrames - Math.round(1.8 * fps)}>
          <EndCard line1={part.endCard[0]} line2={part.endCard[1]} />
        </Sequence>
      ) : null}
      {showSafeZone ? <SafeZoneGuide /> : null}
    </AbsoluteFill>
  );
};
