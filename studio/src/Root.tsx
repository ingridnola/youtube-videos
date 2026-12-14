import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/tiga-jenderal/Bridge";

// Compositions. TigaJenderal = the skill's Javanese palace template, used as the test bed for the local drama look.
export const Root: React.FC = () => (
  <>
    <Composition id="TigaJenderal" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
