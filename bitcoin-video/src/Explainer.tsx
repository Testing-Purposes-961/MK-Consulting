import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// 1080x1920, 30 fps, 60 seconds. Visual language follows the reference explainer:
// warm amber sky, miniature 3D-style blocks, serif-italic accent words over bold sans captions,
// numbered progress dots, and a comment call to action.
const FPS = 30;
const s = (sec: number) => Math.round(sec * FPS);
export const EXPLAINER_FRAMES = s(60);

const SKY_TOP = '#2a1608';
const SKY_MID = '#7a3d12';
const SKY_BOT = '#c96a1e';
const AMBER = '#ffb347';
const CREAM = '#fbe3c2';
const BLOCK = '#ffd9a0';
const BLOCK_DARK = '#c77a2e';
const INK = '#2b1606';
const CORAL = '#ff6b4a';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Helvetica, Arial, sans-serif';

const useIn = (delay: number, damping = 200) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping}});
};

const Rise: React.FC<{delay?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
  delay = 0,
  style,
  children,
}) => {
  const p = useIn(delay);
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(p, [0, 1], [36, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// Caption in the reference style: small sans lead-in, then a big serif-italic accent word.
const Caption: React.FC<{lead: string; accent: string; delay?: number; color?: string}> = ({
  lead,
  accent,
  delay = 0,
  color = CREAM,
}) => (
  <Rise delay={delay} style={{textAlign: 'center', color, marginTop: 20}}>
    <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 64, lineHeight: 1.1}}>{lead}</div>
    <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 96, lineHeight: 1.1, color: AMBER}}>
      {accent}
    </div>
  </Rise>
);

// Progress dots (top right), like the reference's 1-2-3-4 indicator.
const Dots: React.FC<{active: number; total?: number}> = ({active, total = 4}) => (
  <div style={{position: 'absolute', top: 70, right: 80, display: 'flex', gap: 14}}>
    {Array.from({length: total}).map((_, i) => (
      <div
        key={i}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          border: `3px solid ${i <= active ? AMBER : CREAM}`,
          background: i === active ? AMBER : 'transparent',
          color: i === active ? INK : CREAM,
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 22,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: i <= active ? 1 : 0.45,
        }}
      >
        {i + 1}
      </div>
    ))}
  </div>
);

// Warm sky with a low skyline of isometric-looking blocks.
const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, EXPLAINER_FRAMES], [0, -60]);
  const towers = [
    {x: 40, w: 150, h: 180, c: '#e9a35a'},
    {x: 210, w: 190, h: 130, c: '#f5b874'},
    {x: 420, w: 140, h: 215, c: '#d98b43'},
    {x: 580, w: 200, h: 150, c: '#f0ad66'},
    {x: 800, w: 170, h: 190, c: '#e59a4e'},
  ];
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${SKY_TOP} 0%, ${SKY_MID} 45%, ${SKY_BOT} 100%)`}}>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 380, background: 'linear-gradient(180deg, #8a4515, #5a2a0c)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 300, height: 560, transform: `translateX(${drift}px)`}}>
        {towers.map((t, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: t.x,
              bottom: 0,
              width: t.w,
              height: t.h,
              background: t.c,
              borderRadius: '10px 10px 0 0',
              boxShadow: `inset -18px 0 0 rgba(0,0,0,0.12)`,
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// A miniature stack of blocks, one per payment instalment.
const BlockStack: React.FC<{rows: {label: string; pct: number; color: string}[]}> = ({rows}) => (
  <div style={{display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: 10}}>
    {rows.map((r, i) => {
      const p = useIn(s(0.5) + i * s(0.6), 120);
      return (
        <div
          key={i}
          style={{
            width: 620,
            height: 130,
            transform: `scaleX(${interpolate(p, [0, 1], [0.6, 1])})`,
            opacity: interpolate(p, [0, 1], [0, 1]),
            background: `linear-gradient(180deg, ${r.color}, ${BLOCK_DARK})`,
            borderRadius: 18,
            boxShadow: '0 18px 0 #6b3510',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 40px',
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: 44,
            color: INK,
          }}
        >
          <span>{r.label}</span>
          <span>{r.pct}%</span>
        </div>
      );
    })}
  </div>
);

// Scene 1: hook (0–6s)
const Hook: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 80, textAlign: 'center'}}>
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 56, color: CREAM}}>Off-plan, you pay</Rise>
    <Rise delay={s(0.6)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 260, lineHeight: 1, color: AMBER, marginTop: 30}}>
      over time
    </Rise>
    <Rise delay={s(2.6)} style={{fontFamily: SANS, fontWeight: 700, fontSize: 56, color: CREAM, marginTop: 50}}>
      so the payment plan
    </Rise>
    <Rise delay={s(3.4)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 110, color: AMBER}}>
      matters more
    </Rise>
  </AbsoluteFill>
);

// Scene 2: the blocks (6–16s)
const Blocks: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 80}}>
    <Dots active={0} />
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM, textAlign: 'center'}}>
      A typical plan is split into
    </Rise>
    <Rise delay={s(0.4)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 96, color: AMBER, textAlign: 'center', marginBottom: 60}}>
      three blocks
    </Rise>
    <BlockStack
      rows={[
        {label: 'Booking', pct: 10, color: '#ffe0b0'},
        {label: 'During construction', pct: 50, color: '#ffc97a'},
        {label: 'On handover', pct: 40, color: '#ffb347'},
      ]}
    />
    <Rise delay={s(6)} style={{fontFamily: SANS, fontSize: 40, color: CREAM, marginTop: 70, textAlign: 'center', lineHeight: 1.4}}>
      Illustrative split only. Every developer sets its own.
    </Rise>
  </AbsoluteFill>
);

// Scene 3: four numbered checks (16–30s)
const Steps: React.FC = () => {
  const items = [
    {n: '1', t: 'Read the schedule', d: 'Dates and amounts for each instalment'},
    {n: '2', t: 'Check the trigger', d: 'What event makes each payment due'},
    {n: '3', t: 'Look for fees', d: 'Late payment and admin charges'},
    {n: '4', t: 'Keep the receipts', d: 'Every payment in writing'},
  ];
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90}}>
      <Dots active={1} />
      <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM}}>Four things to check</Rise>
      <div style={{marginTop: 60, display: 'flex', flexDirection: 'column', gap: 36, width: 860}}>
        {items.map((it, i) => (
          <Rise key={i} delay={s(0.8 + i * 1.6)} style={{display: 'flex', alignItems: 'center', gap: 36}}>
            <div
              style={{
                width: 130,
                height: 130,
                borderRadius: 22,
                background: i % 2 ? '#ffb347' : '#fbe3c2',
                boxShadow: '0 14px 0 #8a4515',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: SERIF,
                fontStyle: 'italic',
                fontSize: 96,
                color: INK,
                flexShrink: 0,
              }}
            >
              {it.n}
            </div>
            <div>
              <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 48, color: CREAM}}>{it.t}</div>
              <div style={{fontFamily: SANS, fontSize: 36, color: '#f7c99a', marginTop: 6}}>{it.d}</div>
            </div>
          </Rise>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// Scene 4: worked example (30–44s)
const Example: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={2} />
    <Rise style={{fontFamily: SANS, fontSize: 48, color: CREAM}}>Example, not a quote:</Rise>
    <Rise delay={s(1)} style={{fontFamily: SANS, fontWeight: 800, fontSize: 84, color: CREAM, marginTop: 30}}>
      AED 1,000,000
    </Rise>
    <Rise delay={s(3)} style={{fontFamily: SANS, fontSize: 44, color: '#f7c99a', marginTop: 20}}>
      10% at booking = AED 100,000
    </Rise>
    <Rise delay={s(5)} style={{fontFamily: SANS, fontSize: 44, color: '#f7c99a', marginTop: 10}}>
      50% during build = AED 500,000
    </Rise>
    <Rise delay={s(7)} style={{fontFamily: SANS, fontSize: 44, color: '#f7c99a', marginTop: 10}}>
      40% on handover = AED 400,000
    </Rise>
    <Rise delay={s(9.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 110, color: AMBER, marginTop: 60}}>
      Know the dates.
    </Rise>
  </AbsoluteFill>
);

// Scene 5: the document (44–54s)
const Document: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={3} />
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 56, color: CREAM}}>Before you sign,</Rise>
    <Rise delay={s(0.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 110, color: AMBER}}>
      read the clause
    </Rise>
    <Rise delay={s(1.5)} style={{marginTop: 50}}>
      <div
        style={{
          width: 640,
          height: 760,
          background: CREAM,
          borderRadius: 14,
          boxShadow: '0 22px 0 #8a4515',
          padding: 60,
          textAlign: 'left',
          fontFamily: SERIF,
          color: INK,
        }}
      >
        <div style={{fontSize: 56, fontStyle: 'italic', marginBottom: 40}}>Payment schedule</div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{height: 22, background: '#e7c9a0', borderRadius: 11, marginBottom: 26, width: i === 3 ? '60%' : '100%'}} />
        ))}
        <div style={{marginTop: 30, fontFamily: SANS, fontWeight: 800, fontSize: 40, color: CORAL}}>
          Check what triggers each payment
        </div>
      </div>
    </Rise>
  </AbsoluteFill>
);

// Scene 6: call to action (54–60s)
const Cta: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 56, color: CREAM}}>Comment</Rise>
    <Rise delay={s(0.4)} style={{fontFamily: SANS, fontWeight: 900, fontSize: 200, color: AMBER, letterSpacing: 8, marginTop: 20}}>
      PLAN
    </Rise>
    <Rise delay={s(1.2)} style={{fontFamily: SANS, fontSize: 44, color: CREAM, marginTop: 40, lineHeight: 1.4}}>
      and I'll send you the one-page payment plan checklist
    </Rise>
    <Rise delay={s(2)} style={{marginTop: 60, background: AMBER, color: INK, fontFamily: SANS, fontWeight: 800, fontSize: 40, padding: '28px 56px', borderRadius: 18, boxShadow: '0 14px 0 #8a4515'}}>
      Comment “PLAN”
    </Rise>
    <Rise delay={s(2.6)} style={{fontFamily: SANS, fontSize: 34, color: '#f7c99a', marginTop: 70, lineHeight: 1.4}}>
      General information, not financial or legal advice.
    </Rise>
  </AbsoluteFill>
);

export const Explainer: React.FC = () => (
  <AbsoluteFill>
    <Backdrop />
    <Sequence from={0} durationInFrames={s(6)}><Hook /></Sequence>
    <Sequence from={s(6)} durationInFrames={s(10)}><Blocks /></Sequence>
    <Sequence from={s(16)} durationInFrames={s(14)}><Steps /></Sequence>
    <Sequence from={s(30)} durationInFrames={s(14)}><Example /></Sequence>
    <Sequence from={s(44)} durationInFrames={s(10)}><Document /></Sequence>
    <Sequence from={s(54)} durationInFrames={s(6)}><Cta /></Sequence>
  </AbsoluteFill>
);
