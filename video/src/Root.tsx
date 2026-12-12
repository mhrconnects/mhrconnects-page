import { Composition } from "remotion";
import { RoyalBagel, totalFrames, FPS, VariantId } from "./Composition";
import { SocialCut, SOCIAL_TOTAL } from "./SocialCut";
import { HardKnocks, HARDKNOCKS_TOTAL } from "./HardKnocks";

const VERSIONS: { id: string; variant: VariantId }[] = [
  { id: "RoyalBagel-A-WarmCinematic", variant: "A" },
  { id: "RoyalBagel-B-FastSocial", variant: "B" },
  { id: "RoyalBagel-C-MoodyLuxury", variant: "C" },
];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {VERSIONS.map((v) => (
        <Composition
          key={v.id}
          id={v.id}
          component={RoyalBagel}
          durationInFrames={totalFrames(v.variant)}
          fps={FPS}
          width={1080}
          height={1920}
          defaultProps={{ variant: v.variant }}
        />
      ))}
      <Composition
        id="RoyalBagel-D-SocialHook"
        component={SocialCut}
        durationInFrames={SOCIAL_TOTAL}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="RoyalBagel-E-HardKnocks"
        component={HardKnocks}
        durationInFrames={HARDKNOCKS_TOTAL}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
