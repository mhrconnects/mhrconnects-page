import { Composition } from "remotion";
import { BoxerInterview } from "./BoxerInterview";
import { FPS, TOTAL_FRAMES } from "./edit-data";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="BoxerInterview"
      component={BoxerInterview}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
