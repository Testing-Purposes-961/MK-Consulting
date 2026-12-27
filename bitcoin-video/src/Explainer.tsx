import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// 1080x1920, 30 fps, 90 seconds. Topic: Dubai's new rental law (notice periods,
// registration, disputes centre). Script is reconstructed from the reference's on-screen
// captions, not a transcript. Visual language: amber sky, block 3D-style scenes,
// serif-italic accent words over bold sans captions, numbered progress dots, comment CTA.
const FPS = 30;
const s = (sec: number) => Math.round(sec * FPS);
export const EXPLAINER_FRAMES = s(90);

const SKY_TOP = '#2a1608';
const SKY_MID = '#7a3d12';
const SKY_BOT = '#c96a1e';
const AMBER = '#ffb347';
const CREAM = '#fbe3c2';
const INK = '#2b1606';
const CORAL = '#ff6b4a';
const SOFT = '#f7c99a';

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

// Small sans lead-in, then a big serif-italic accent line.
const Head: React.FC<{lead: string; accent: string; delay?: number}> = ({lead, accent, delay = 0}) => (
  <div style={{textAlign: 'center'}}>
    <Rise delay={delay} style={{fontFamily: SANS, fontWeight: 700, fontSize: 56, color: CREAM}}>{lead}</Rise>
    <Rise delay={delay + s(0.4)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 100, lineHeight: 1.1, color: AMBER}}>
      {accent}
    </Rise>
  </div>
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

// Warm sky with a drifting skyline of block shapes and a ground band.
const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, EXPLAINER_FRAMES], [0, -80]);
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
              boxShadow: 'inset -18px 0 0 rgba(0,0,0,0.12)',
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// A card that looks like a printed page, used for the decree, the news and the contract.
const Paper: React.FC<{title: string; lines?: number; accentLine?: string; width?: number}> = ({
  title,
  lines = 5,
  accentLine,
  width = 620,
}) => (
  <div
    style={{
      width,
      minHeight: 520,
      background: CREAM,
      borderRadius: 14,
      boxShadow: '0 22px 0 #8a4515',
      padding: 56,
      textAlign: 'left',
      fontFamily: SERIF,
      color: INK,
    }}
  >
    <div style={{fontSize: 50, fontStyle: 'italic', marginBottom: 36}}>{title}</div>
    {Array.from({length: lines}).map((_, i) => (
      <div key={i} style={{height: 20, background: '#e7c9a0', borderRadius: 10, marginBottom: 24, width: i === lines - 2 ? '60%' : '100%'}} />
    ))}
    {accentLine && (
      <div style={{marginTop: 24, fontFamily: SANS, fontWeight: 800, fontSize: 38, color: CORAL}}>{accentLine}</div>
    )}
  </div>
);

// Scene 1: 12 months vs 3 months (0–12s)
const Hook: React.FC = () => {
  const months = Array.from({length: 12}, (_, i) => i + 1);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 80, textAlign: 'center'}}>
      <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 54, color: CREAM}}>To evict you, a landlord needed</Rise>
      <Rise delay={s(0.6)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 170, color: AMBER, lineHeight: 1.1}}>
        12 months
      </Rise>
      <Rise delay={s(4)} style={{fontFamily: SANS, fontWeight: 700, fontSize: 54, color: CREAM, marginTop: 40}}>
        As of this week, it's
      </Rise>
      <Rise delay={s(5.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 170, color: AMBER, lineHeight: 1.1}}>
        3 months
      </Rise>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, width: 820, marginTop: 60}}>
        {months.map((m) => {
          const p = useIn(s(7) + m * s(0.08), 120);
          return (
            <div
              key={m}
              style={{
                width: 120,
                height: 80,
                borderRadius: 12,
                background: m <= 3 ? AMBER : '#c77a2e',
                opacity: interpolate(p, [0, 1], [0, 1]),
                color: INK,
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: 30,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 0 #6b3510',
              }}
            >
              {m}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// Scene 2: the decree and the headlines (12–30s)
const Decree: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 80, textAlign: 'center'}}>
    <Dots active={0} />
    <Rise style={{fontFamily: SANS, fontSize: 46, color: CREAM}}>His Highness</Rise>
    <Rise delay={s(0.3)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 58, color: SOFT}}>
      Sheikh Mohammed bin Rashid Al Maktoum
    </Rise>
    <Rise delay={s(1)} style={{marginTop: 40}}>
      <Paper title="New rental law" lines={4} />
    </Rise>
    <Rise delay={s(7)} style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM, marginTop: 40}}>
      Every headline is calling it
    </Rise>
    <Rise delay={s(9)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 90, color: AMBER}}>
      a win for landlords
    </Rise>
  </AbsoluteFill>
);

// Scene 3: half the story (30–42s)
const HalfStory: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={1} />
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM}}>That's only</Rise>
    <Rise delay={s(0.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 150, color: AMBER}}>
      half the story
    </Rise>
    <Rise delay={s(5)} style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM, marginTop: 60}}>
      and the one line
    </Rise>
    <Rise delay={s(6.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 110, color: CORAL}}>
      most people are missing
    </Rise>
  </AbsoluteFill>
);

// Scene 4: 3 months, not 12 (42–54s)
const NoticeMonths: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={1} />
    <Head lead="Notice to leave" accent="3 months, not 12" />
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, width: 860, marginTop: 60}}>
      {Array.from({length: 12}, (_, i) => i + 1).map((m) => {
        const p = useIn(s(2) + m * s(0.1), 120);
        return (
          <div
            key={m}
            style={{
              height: 150,
              borderRadius: 14,
              background: m <= 3 ? AMBER : '#e9a35a',
              opacity: interpolate(p, [0, 1], [0.2, 1]),
              transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})`,
              boxShadow: '0 12px 0 #8a4515',
              color: INK,
              fontFamily: SERIF,
              fontStyle: 'italic',
              fontSize: 80,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {m}
          </div>
        );
      })}
    </div>
  </AbsoluteFill>
);

// Scene 5: the old rule and the new minimum (54–70s)
const OldAndNew: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={2} />
    <Rise style={{fontFamily: SANS, fontSize: 46, color: CREAM, lineHeight: 1.4}}>
      Before, a landlord who wanted to sell
    </Rise>
    <Rise delay={s(1.5)} style={{fontFamily: SANS, fontSize: 46, color: CREAM, lineHeight: 1.4}}>
      had to give you
    </Rise>
    <Rise delay={s(2.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 96, color: AMBER}}>
      a full year's notice
    </Rise>
    <Rise delay={s(7)} style={{fontFamily: SANS, fontSize: 46, color: CREAM, marginTop: 70}}>
      Now the minimum is
    </Rise>
    <Rise delay={s(8.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 120, color: AMBER}}>
      3 months
    </Rise>
  </AbsoluteFill>
);

// Scene 6: when eviction is immediate, and the stay-put case (70–80s)
const Eviction: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={3} />
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM}}>Immediate eviction</Rise>
    <Rise delay={s(0.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 96, color: AMBER}}>
      in one case
    </Rise>
    <Rise delay={s(2.5)} style={{fontFamily: SANS, fontSize: 44, color: SOFT, marginTop: 50, lineHeight: 1.4}}>
      If you're staying put, a Rental Disputes Centre judge can order you out.
    </Rise>
    <Rise delay={s(5)} style={{marginTop: 60}}>
      <Paper title="Judgment" lines={4} accentLine="Immediate eviction" width={560} />
    </Rise>
  </AbsoluteFill>
);

// Scene 7: registration (80–100s)
const Registration: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Dots active={3} />
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 48, color: CREAM}}>Every tenancy contract</Rise>
    <Rise delay={s(0.4)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 80, color: AMBER}}>
      must be registered
    </Rise>
    <Rise delay={s(1.5)} style={{fontFamily: SANS, fontSize: 40, color: SOFT, marginTop: 20}}>
      with the Dubai Land Department
    </Rise>
    <Rise delay={s(3)} style={{marginTop: 50}}>
      <Paper title="Tenancy contract" lines={5} accentLine="NOT REGISTERED" width={560} />
    </Rise>
    <Rise delay={s(6)} style={{fontFamily: SANS, fontWeight: 800, fontSize: 46, color: CREAM, marginTop: 50, lineHeight: 1.4}}>
      Register within 3 months, or you can lose the right to make payment claims.
    </Rise>
  </AbsoluteFill>
);

// Scene 8: disputes centre (100–110s)
const Centre: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 48, color: CREAM}}>Rental disputes now go to</Rise>
    <Rise delay={s(0.5)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 84, color: AMBER}}>
      a centre
    </Rise>
    <Rise delay={s(2)} style={{marginTop: 50, background: AMBER, color: INK, fontFamily: SANS, fontWeight: 800, fontSize: 40, padding: '30px 50px', borderRadius: 18, boxShadow: '0 14px 0 #8a4515'}}>
      Dubai's Judicial Council
    </Rise>
    <Rise delay={s(3)} style={{fontFamily: SANS, fontSize: 40, color: SOFT, marginTop: 40, lineHeight: 1.4}}>
      The Dubai Land Department replaces RERA on everything between landlords and tenants.
    </Rise>
  </AbsoluteFill>
);

// Scene 9: the clause and the call to action (110–120s)
const Cta: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
    <Rise style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: CREAM}}>Read your</Rise>
    <Rise delay={s(0.4)} style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 100, color: AMBER}}>
      notice clause
    </Rise>
    <Rise delay={s(1.5)} style={{fontFamily: SANS, fontSize: 44, color: SOFT, marginTop: 30, lineHeight: 1.4}}>
      Three months' notice, unless otherwise agreed.
    </Rise>
    <Rise delay={s(3)} style={{fontFamily: SANS, fontWeight: 900, fontSize: 150, color: AMBER, marginTop: 60, letterSpacing: 6}}>
      RENT
    </Rise>
    <Rise delay={s(4)} style={{background: AMBER, color: INK, fontFamily: SANS, fontWeight: 800, fontSize: 40, padding: '28px 56px', borderRadius: 18, marginTop: 50, boxShadow: '0 14px 0 #8a4515'}}>
      Comment “RENT”
    </Rise>
    <Rise delay={s(4.6)} style={{fontFamily: SANS, fontSize: 36, color: SOFT, marginTop: 30}}>
      and I'll send you the one-page breakdown
    </Rise>
    <Rise delay={s(5.4)} style={{fontFamily: SANS, fontSize: 30, color: SOFT, marginTop: 60}}>
      General information, not legal advice. Check the decree text.
    </Rise>
  </AbsoluteFill>
);

export const Explainer: React.FC = () => (
  <AbsoluteFill>
    <Backdrop />
    <Sequence from={0} durationInFrames={s(12)}><Hook /></Sequence>
    <Sequence from={s(12)} durationInFrames={s(18)}><Decree /></Sequence>
    <Sequence from={s(30)} durationInFrames={s(12)}><HalfStory /></Sequence>
    <Sequence from={s(42)} durationInFrames={s(12)}><NoticeMonths /></Sequence>
    <Sequence from={s(54)} durationInFrames={s(16)}><OldAndNew /></Sequence>
    <Sequence from={s(70)} durationInFrames={s(10)}><Eviction /></Sequence>
    <Sequence from={s(80)} durationInFrames={s(20)}><Registration /></Sequence>
    <Sequence from={s(100)} durationInFrames={s(10)}><Centre /></Sequence>
    <Sequence from={s(110)} durationInFrames={s(10)}><Cta /></Sequence>
  </AbsoluteFill>
);
