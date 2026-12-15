import "./fonts";

import { Composition } from "remotion";

import { Explainer, timeline } from "./Explainer";
import { FaceSheet, FitTest, HandSheet, PropsSheet } from "./intro/FitTest";
import { Intro } from "./intro/Intro";
import { DURATION as INTRO_DURATION, FPS as INTRO_FPS } from "./intro/script";
import { FPS } from "./timeline";

export function Root() {
  return (
    <>
      <Composition
        id="Explainer"
        component={Explainer}
        durationInFrames={Math.round(timeline.duration * FPS)}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="Intro"
        component={Intro}
        durationInFrames={Math.round(INTRO_DURATION * INTRO_FPS)}
        fps={INTRO_FPS}
        width={1080}
        height={1080}
      />
      <Composition id="IntroFit" component={FitTest} durationInFrames={1} fps={30} width={1080} height={1080} />
      <Composition id="IntroFaces" component={FaceSheet} durationInFrames={1} fps={30} width={1080} height={1080} />
      <Composition id="IntroHands" component={HandSheet} durationInFrames={1} fps={30} width={1080} height={1080} />
      <Composition id="IntroProps" component={PropsSheet} durationInFrames={1} fps={30} width={1080} height={1080} />
    </>
  );
}
