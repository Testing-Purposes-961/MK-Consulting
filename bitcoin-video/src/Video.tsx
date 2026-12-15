import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Timing (30 fps): total 75 seconds.
const FPS = 30;
const s = (sec: number) => Math.round(sec * FPS);
export const TOTAL_FRAMES = s(75);

const BG = '#0b0f19';
const TEXT = '#f5f7fa';
const MUTED = '#9aa4b2';
const RED = '#ff5c5c';
const GREEN = '#4ade80';
const GOLD = '#f7b500';

const FadeUp: React.FC<{children: React.ReactNode; delay?: number; style?: React.CSSProperties}> = ({
  children,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: {damping: 200}});
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Scene: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill
    style={{
      background: BG,
      color: TEXT,
      fontFamily: 'Helvetica, Arial, sans-serif',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 90,
      textAlign: 'center',
    }}
  >
    {children}
  </AbsoluteFill>
);

const Big: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = TEXT}) => (
  <div style={{fontSize: 120, fontWeight: 800, lineHeight: 1.05, color}}>{children}</div>
);
const Line: React.FC<{children: React.ReactNode; delay?: number}> = ({children, delay = 0}) => (
  <FadeUp delay={delay} style={{fontSize: 56, lineHeight: 1.3, color: MUTED, marginTop: 40, maxWidth: 880}}>
    {children}
  </FadeUp>
);

// Scene 1: hook (0–8s)
const Hook: React.FC = () => (
  <Scene>
    <FadeUp style={{fontSize: 52, color: MUTED}}>Bitcoin, December 1, 2026</FadeUp>
    <FadeUp delay={s(0.5)}>
      <Big>$61,000</Big>
    </FadeUp>
    <FadeUp delay={s(3)} style={{fontSize: 52, color: MUTED, marginTop: 60}}>
      Bitcoin, December 15, 2026
    </FadeUp>
    <FadeUp delay={s(3.5)}>
      <Big color={RED}>~$45,800</Big>
    </FadeUp>
  </Scene>
);

// Scene 2: the drop (8–18s)
const Drop: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const grow = spring({frame: frame - s(1), fps, config: {damping: 200}});
  const h1 = 900 * 1;
  const h2 = 900 * (45800 / 61000);
  return (
    <Scene>
      <FadeUp style={{fontSize: 56, color: MUTED}}>Price change</FadeUp>
      <div style={{display: 'flex', alignItems: 'flex-end', gap: 120, height: 1000, marginTop: 40}}>
        <div style={{textAlign: 'center'}}>
          <div style={{width: 220, height: h1 * grow, background: GOLD, borderRadius: 12}} />
          <div style={{fontSize: 44, marginTop: 20}}>Dec 1</div>
          <div style={{fontSize: 44, color: MUTED}}>$61,000</div>
        </div>
        <div style={{textAlign: 'center'}}>
          <div style={{width: 220, height: h2 * grow, background: RED, borderRadius: 12}} />
          <div style={{fontSize: 44, marginTop: 20}}>Dec 15</div>
          <div style={{fontSize: 44, color: MUTED}}>$45,800</div>
        </div>
      </div>
      <FadeUp delay={s(4)}>
        <Big color={RED}>−25%</Big>
      </FadeUp>
    </Scene>
  );
};

// Scene 3: the $1,000 example (18–30s)
const Example: React.FC = () => (
  <Scene>
    <FadeUp style={{fontSize: 56, color: MUTED}}>If you put in $1,000 on December 1</FadeUp>
    <FadeUp delay={s(3)}>
      <Big>≈ $750</Big>
    </FadeUp>
    <FadeUp delay={s(3)} style={{fontSize: 56, color: MUTED, marginTop: 30}}>
      today
    </FadeUp>
    <FadeUp delay={s(6)}>
      <Big color={RED}>−$250</Big>
    </FadeUp>
    <Line delay={s(8)}>Bitcoin fell 23.1% in November alone.</Line>
  </Scene>
);

// Scene 4: the contrast (30–50s)
const Contrast: React.FC = () => (
  <Scene>
    <FadeUp style={{fontSize: 56, color: MUTED}}>Bitcoin</FadeUp>
    <Line delay={s(1.5)}>A number on a screen. It can move 20% in a month.</Line>
    <FadeUp delay={s(6)} style={{fontSize: 56, color: MUTED, marginTop: 100}}>
      Real estate
    </FadeUp>
    <Line delay={s(8)}>A physical place. You can live in it, rent it, and pass it to your children.</Line>
    <FadeUp delay={s(14)} style={{fontSize: 56, color: GREEN, marginTop: 60, fontWeight: 700}}>
      It moves more slowly. And people always need a place to live.
    </FadeUp>
  </Scene>
);

// Scene 5: the close (50–70s)
const Close: React.FC = () => (
  <Scene>
    <FadeUp style={{fontSize: 60, lineHeight: 1.3}}>
      If you're thinking about your future, and your children's future, ask yourself:
    </FadeUp>
    <FadeUp delay={s(6)} style={{fontSize: 66, fontWeight: 700, marginTop: 60, lineHeight: 1.3}}>
      Would you rather hold something you can see and touch, or something that drops 25% in two weeks?
    </FadeUp>
  </Scene>
);

// Scene 6: disclaimer (70–75s)
const Disclaimer: React.FC = () => (
  <Scene>
    <FadeUp style={{fontSize: 52, color: MUTED, lineHeight: 1.4}}>
      This is not financial advice. Prices change daily. Talk to a qualified advisor before you decide.
    </FadeUp>
  </Scene>
);

export const BitcoinVsProperty: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={s(8)}><Hook /></Sequence>
    <Sequence from={s(8)} durationInFrames={s(10)}><Drop /></Sequence>
    <Sequence from={s(18)} durationInFrames={s(12)}><Example /></Sequence>
    <Sequence from={s(30)} durationInFrames={s(20)}><Contrast /></Sequence>
    <Sequence from={s(50)} durationInFrames={s(20)}><Close /></Sequence>
    <Sequence from={s(70)} durationInFrames={s(5)}><Disclaimer /></Sequence>
  </AbsoluteFill>
);
