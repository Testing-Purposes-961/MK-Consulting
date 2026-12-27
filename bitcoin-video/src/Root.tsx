import React from 'react';
import {Composition, Sequence} from 'remotion';
import {BitcoinVsProperty, TOTAL_FRAMES} from './Video';
import {DailyChart, Closing, DAILY_FRAMES} from './Daily';
import {StoryLinear} from './story/Story';
import {LINEAR_FRAMES, WIDTH, HEIGHT} from './story/sections';

const CLOSING_FRAMES = 30 * 8;

const DailyComposition: React.FC = () => (
  <>
    <Sequence from={0} durationInFrames={DAILY_FRAMES}>
      <DailyChart />
    </Sequence>
    <Sequence from={DAILY_FRAMES} durationInFrames={CLOSING_FRAMES}>
      <Closing />
    </Sequence>
  </>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BitcoinVsProperty" component={BitcoinVsProperty} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RentalLawExplainer" component={StoryLinear} durationInFrames={LINEAR_FRAMES} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="BitcoinDaily" component={DailyComposition} durationInFrames={DAILY_FRAMES + CLOSING_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
