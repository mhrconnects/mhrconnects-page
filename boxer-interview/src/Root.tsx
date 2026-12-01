import { Composition } from "remotion";
import { BoxerInterview, type BoxerInterviewProps } from "./BoxerInterview";
import { FPS, PARTS } from "./edit-data";

const parts: { id: string; props: BoxerInterviewProps }[] = [
  {
    id: "BoxerInterview-Part1",
    props: {
      part: "Part1",
      label: "PART 1",
      hookLine1: "Bullied as a kid.",
      hookLine2: "Now he fights.",
      nextPartText: "Watch part 2",
    },
  },
  {
    id: "BoxerInterview-Part2",
    props: {
      part: "Part2",
      label: "PART 2",
      hookLine1: "His advice to me",
      hookLine2: "on my 18th birthday",
      nextPartText: null,
      motionGraphics: true,
    },
  },
];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {parts.map(({ id, props }) => (
        <Composition
          key={id}
          id={id}
          component={BoxerInterview}
          durationInFrames={PARTS[props.part].totalFrames}
          fps={FPS}
          width={1080}
          height={1920}
          defaultProps={props}
        />
      ))}
    </>
  );
};
