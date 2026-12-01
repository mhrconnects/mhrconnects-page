import { Composition } from "remotion";
import { RoyalBagel, TOTAL_FRAMES, FPS } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="RoyalBagel"
      component={RoyalBagel}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
