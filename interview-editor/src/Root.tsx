import { Composition, Folder } from "remotion";
import { InterviewVideo } from "./InterviewVideo";
import { INTERVIEWS } from "./interviews.generated";
import { FPS } from "./types";

// One composition per interview part: <slug>-part1, <slug>-part2, ...
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {INTERVIEWS.map((interview) => (
        <Folder key={interview.slug} name={interview.slug}>
          {interview.parts.map((part, i) => (
            <Composition
              key={i}
              id={`${interview.slug}-part${i + 1}`}
              component={InterviewVideo}
              durationInFrames={part.totalFrames}
              fps={FPS}
              width={1080}
              height={1920}
              defaultProps={{ slug: interview.slug, partIndex: i }}
            />
          ))}
        </Folder>
      ))}
    </>
  );
};
