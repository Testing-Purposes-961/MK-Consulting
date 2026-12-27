import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {DISCLAIMER, FPS, SECTIONS, SectionId} from './sections';

// Captions are the character's lines. Each one springs in on its own delay (seconds from the
// start of the section). Serif-italic accent words sit over bold sans lead-ins.

const INK = '#2b1606';
const CREAM = '#fff6e6';
const DEEP = '#7a2e0e';
const AMBER = '#ffb347';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Helvetica, Arial, sans-serif';

const Rise: React.FC<{delay?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
  delay = 0,
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay * FPS, fps, config: {damping: 24, stiffness: 180}});
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(p, [0, 1], [26, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Lead: React.FC<{delay?: number; children: React.ReactNode}> = ({delay = 0, children}) => (
  <Rise delay={delay} style={{fontFamily: SANS, fontWeight: 800, fontSize: 40, color: INK, lineHeight: 1.25}}>
    {children}
  </Rise>
);

const Accent: React.FC<{delay?: number; size?: number; children: React.ReactNode}> = ({delay = 0, size = 84, children}) => (
  <Rise
    delay={delay}
    style={{
      fontFamily: SERIF,
      fontStyle: 'italic',
      fontSize: size,
      lineHeight: 1.08,
      color: CREAM,
      textShadow: `0 5px 0 ${DEEP}, 0 0 18px rgba(122,46,14,0.35)`,
    }}
  >
    {children}
  </Rise>
);

const Body: React.FC<{delay?: number; children: React.ReactNode}> = ({delay = 0, children}) => (
  <Rise delay={delay} style={{fontFamily: SANS, fontSize: 30, fontWeight: 700, color: INK, lineHeight: 1.35, maxWidth: 600}}>
    {children}
  </Rise>
);

const Pill: React.FC<{delay?: number; children: React.ReactNode}> = ({delay = 0, children}) => (
  <Rise
    delay={delay}
    style={{
      background: AMBER,
      color: INK,
      fontFamily: SANS,
      fontWeight: 900,
      fontSize: 44,
      padding: '20px 36px',
      borderRadius: 18,
      boxShadow: `0 10px 0 ${DEEP}`,
    }}
  >
    {children}
  </Rise>
);

const Dots: React.FC<{active: number}> = ({active}) => (
  <div style={{position: 'absolute', top: 44, right: 40, display: 'flex', gap: 10}}>
    {[0, 1, 2, 3].map((i) => (
      <div
        key={i}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          border: `3px solid ${i <= active ? INK : 'rgba(43,22,6,0.35)'}`,
          background: i === active ? INK : 'transparent',
          color: i === active ? AMBER : INK,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {i + 1}
      </div>
    ))}
  </div>
);

const Lines: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', textAlign: 'center', padding: '130px 50px 0'}}>
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>{children}</div>
  </AbsoluteFill>
);

const CAPTIONS: Record<SectionId, React.ReactNode> = {
  hook: (
    <>
      <Lead>To evict you, a landlord needed</Lead>
      <Accent delay={0.1} size={118}>12 months</Accent>
      <Lead delay={3}>As of this week, it's</Lead>
      <Accent delay={3.3} size={118}>3 months</Accent>
    </>
  ),
  decree: (
    <>
      <Lead>His Highness</Lead>
      <Accent delay={0.3} size={48}>Sheikh Mohammed bin Rashid Al Maktoum</Accent>
      <Lead delay={2}>issued the new rental law</Lead>
    </>
  ),
  headlines: (
    <>
      <Lead>Every headline is calling it</Lead>
      <Accent delay={0.6} size={84}>a win for landlords</Accent>
    </>
  ),
  half: (
    <>
      <Lead>That's only</Lead>
      <Accent delay={0.4} size={120}>half the story</Accent>
      <Lead delay={2.5}>and the one line</Lead>
      <Accent delay={3} size={68}>most people are missing</Accent>
    </>
  ),
  notice: (
    <>
      <Lead>Notice to leave</Lead>
      <Accent delay={0.3} size={100}>3 months, not 12</Accent>
    </>
  ),
  old: (
    <>
      <Lead>Before, a landlord who wanted to sell had to give you</Lead>
      <Accent delay={1.8} size={70}>a full year's notice</Accent>
    </>
  ),
  new: (
    <>
      <Lead>Now the minimum is</Lead>
      <Accent delay={0.5} size={120}>3 months</Accent>
    </>
  ),
  evict: (
    <>
      <Lead>Immediate eviction</Lead>
      <Accent delay={0.4} size={96}>in one case</Accent>
    </>
  ),
  stay: (
    <>
      <Lead>If you're staying put,</Lead>
      <Accent delay={0.8} size={72}>a judge can order you out</Accent>
      <Body delay={3}>A Rental Disputes Centre judge decides.</Body>
    </>
  ),
  reg1: (
    <>
      <Lead>Every tenancy contract</Lead>
      <Accent delay={0.4} size={84}>must be registered</Accent>
      <Body delay={2.2}>with the Dubai Land Department</Body>
    </>
  ),
  reg2: (
    <>
      <Lead>Register</Lead>
      <Accent delay={0.3} size={96}>within 3 months</Accent>
      <Body delay={1.8}>or you can lose the right to make payment claims.</Body>
    </>
  ),
  centre: (
    <>
      <Lead>Rental disputes now go to</Lead>
      <Accent delay={0.4} size={96}>a centre</Accent>
      <Pill delay={1.8}>Dubai's Judicial Council</Pill>
    </>
  ),
  cta1: (
    <>
      <Lead>Read your</Lead>
      <Accent delay={0.3} size={96}>notice clause</Accent>
      <Body delay={1.6}>Three months' notice, unless otherwise agreed.</Body>
    </>
  ),
  cta2: (
    <>
      <Pill>Comment “RENT”</Pill>
      <Body delay={0.8}>for the one-page breakdown</Body>
    </>
  ),
};

export const Overlay: React.FC<{id: SectionId}> = ({id}) => (
  <AbsoluteFill>
    <Dots active={SECTIONS[id].chapter} />
    <Lines>{CAPTIONS[id]}</Lines>
    {id === 'cta2' && (
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 40}}>
        <div style={{fontFamily: SANS, fontSize: 22, color: INK, opacity: 0.85, textAlign: 'center', maxWidth: 620}}>
          {DISCLAIMER}
        </div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);
