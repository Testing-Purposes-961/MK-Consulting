import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {HEIGHT, LINEAR, SectionId, WIDTH, framesOf} from './sections';
import {StoryScene} from './Scene3D';
import {Overlay} from './Overlay';

// One short shot: the 3D room with the character and props, plus its captions.
// Used by the MP4 timeline below and by the interactive web player (one section at a time).
export const StorySection: React.FC<{id: SectionId}> = ({id}) => (
  <AbsoluteFill style={{background: '#f5a548'}}>
    <AbsoluteFill>
      <ThreeCanvas width={WIDTH} height={HEIGHT} camera={{fov: 36, near: 0.1, far: 100, position: [0, 2.6, 11]}} dpr={[1, 1.5]} gl={{antialias: true}}>
        <StoryScene id={id} />
      </ThreeCanvas>
    </AbsoluteFill>
    <Overlay id={id} />
  </AbsoluteFill>
);

// The MP4 plays the full tenant path in order, with the intro first.
export const StoryLinear: React.FC = () => {
  let from = 0;
  return (
    <AbsoluteFill>
      {LINEAR.map((id) => {
        const dur = framesOf(id);
        const node = (
          <Sequence key={id} from={from} durationInFrames={dur}>
            <StorySection id={id} />
          </Sequence>
        );
        from += dur;
        return node;
      })}
    </AbsoluteFill>
  );
};
