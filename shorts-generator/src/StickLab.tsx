import { AbsoluteFill, Composition } from "remotion";
import { Background } from "./components/Background";
import { SCENES, type SceneName } from "./stick/scenes";
import { StickScene } from "./stick/StickScene";
import { THEMES, type ShortProps } from "./types";

type Props = { scene: SceneName; theme: ShortProps["theme"] };

/** Preview one stick-figure scene on its own (Studio: pick "StickLab"). */
const StickLab: React.FC<Props> = ({ scene, theme }) => (
  <AbsoluteFill>
    <Background theme={theme} />
    <StickScene scene={scene} frames={120} accent={THEMES[theme].accent} />
  </AbsoluteFill>
);

export const StickLabComposition = () => (
  <Composition
    id="StickLab"
    component={StickLab}
    durationInFrames={120}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ scene: SCENES[0], theme: "ember" } as Props}
  />
);
