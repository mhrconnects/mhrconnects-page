import { Composition, Folder, Still } from "remotion";
import { CarouselSlide, SLIDES } from "./Carousel";
import { InterviewVideo } from "./InterviewVideo";
import { INTERVIEWS } from "./interviews.generated";
import { FULL_INTERVIEWS } from "./full.generated";
import { RAW_LONG } from "./rawlong.generated";
import { RawLongVideo } from "./RawLong";
import { FullInterviewVideo } from "./FullInterview";
import { INTRO_FRAMES, MhrIntro } from "./Intro";
import { MontageVideo } from "./Montage";
import { MONTAGES } from "./montages.generated";
import { Thumbnail, type ThumbnailSpec } from "./Thumbnail";
import { compositionId, FPS } from "./types";

// One composition per part (<slug>-part1…) or clip (<slug>-clip1…).
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="mhr-intro" component={MhrIntro} durationInFrames={INTRO_FRAMES} fps={30} width={1920} height={1080} />
      {MONTAGES.flatMap((m) => [
        <Composition key={m.id} id={`mhr-${m.id}`} component={MontageVideo} durationInFrames={m.frames} fps={30} width={m.width} height={m.height} defaultProps={{ montageId: m.id, music: true }} />,
        ...(m.hasScore
          ? [<Composition key={`${m.id}-nomusic`} id={`mhr-${m.id}-nomusic`} component={MontageVideo} durationInFrames={m.frames} fps={30} width={m.width} height={m.height} defaultProps={{ montageId: m.id, music: false }} />]
          : []),
      ])}
      {INTERVIEWS.map((interview) => (
        <Folder key={interview.slug} name={interview.slug}>
          {interview.parts.map((part, i) => (
            <Composition
              key={i}
              id={compositionId(interview, i)}
              component={InterviewVideo}
              durationInFrames={part.totalFrames}
              fps={FPS}
              width={1080}
              height={1920}
              defaultProps={{ slug: interview.slug, partIndex: i }}
            />
          ))}
          {/* Instagram versions of clips with a YouTube end card: <id>-ig */}
          {interview.parts.map((part, i) =>
            part.endCard ? (
              <Composition
                key={`ig${i}`}
                id={`${compositionId(interview, i)}-ig`}
                component={InterviewVideo}
                durationInFrames={part.totalFrames}
                fps={FPS}
                width={1080}
                height={1920}
                defaultProps={{ slug: interview.slug, partIndex: i, endCard: false }}
              />
            ) : null,
          )}
        </Folder>
      ))}
      {/* Raw long-form 16:9 for YouTube: <slug>-long */}
      {RAW_LONG.map((data) => (
        <Composition key={`${data.slug}-long`} id={`${data.slug}-long`} component={RawLongVideo} durationInFrames={data.totalFrames} fps={FPS} width={1920} height={1080} defaultProps={{ data }} />
      ))}
      {/* Long-form 16:9 versions for YouTube: <slug>-youtube */}
      {FULL_INTERVIEWS.map((data) => (
        <Composition
          key={data.slug}
          id={`${data.slug}-youtube`}
          component={FullInterviewVideo}
          durationInFrames={data.totalFrames}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ data }}
        />
      ))}
      {FULL_INTERVIEWS.filter((d) => d.thumbnail).map((data) => (
        <Still
          key={`${data.slug}-thumb`}
          id={`${data.slug}-thumbnail`}
          component={Thumbnail}
          width={1280}
          height={720}
          defaultProps={{ data: data as typeof data & { thumbnail: ThumbnailSpec } }}
        />
      ))}
      {SLIDES.map((_, i) => (
        <Still key={i} id={`carousel-${i + 1}`} component={CarouselSlide} width={1080} height={1350} defaultProps={{ index: i }} />
      ))}
    </>
  );
};
