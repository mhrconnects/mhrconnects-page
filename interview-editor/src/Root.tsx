import { Composition, Folder } from "remotion";
import { InterviewVideo } from "./InterviewVideo";
import { INTERVIEWS } from "./interviews.generated";
import { compositionId, FPS } from "./types";

// One composition per part (<slug>-part1…) or clip (<slug>-clip1…).
export const RemotionRoot: React.FC = () => {
  return (
    <>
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
        </Folder>
      ))}
    </>
  );
};
