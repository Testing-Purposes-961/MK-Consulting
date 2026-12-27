import React, {useMemo} from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

// 720x1280, 30 fps, 96 seconds. Topic: Dubai's new rental law (notice periods, registration,
// disputes centre). The script is reconstructed from the reference's on-screen captions, not a
// transcript; legal details are unverified. Visuals: amber sky, a 3D miniature city built with
// three.js (via @remotion/three), props and stylised characters, serif-italic accent words over
// bold sans captions, numbered progress dots, and a "Comment RENT" call to action.

const FPS = 30;
const W = 720;
const H = 1280;
const s = (sec: number) => Math.round(sec * FPS);
export const EXPLAINER_FRAMES = s(96);

// Palette
const SKY_TOP = '#e9802a';
const SKY_MID = '#f5a548';
const SKY_BOT = '#ffd28a';
const CREAM = '#fff6e6';
const INK = '#2b1606';
const DEEP = '#7a2e0e';
const AMBER = '#ffb347';
const CORAL = '#e0533a';
const TAN = '#f2c48a';
const TERRA = '#d9733a';
const GROUND = '#c77a2e';
const SHADOW = '#5a2a0c';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Helvetica, Arial, sans-serif';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Pop-in / pop-out envelope for a 3D prop shown between frames a and b (absolute frames).
const env = (f: number, a: number, b: number) => {
  const e = Math.min(clamp01((f - a) / 14), clamp01((b - f) / 10));
  return 1 - Math.pow(1 - e, 3);
};

// ---------- canvas textures for labels and windows (drawn once per mount) ----------

const labelTexture = (text: string, bg: string, fg: string, ring?: string) => {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);
  if (ring) {
    g.strokeStyle = ring;
    g.lineWidth = 34;
    g.strokeRect(26, 26, size - 52, size - 52);
  }
  g.fillStyle = fg;
  // Shrink long words so they fit inside the label, e.g. "Not registered" or "RENT".
  let px = 300;
  g.font = `italic ${px}px ${SERIF}`;
  while (g.measureText(text).width > size * 0.84 && px > 60) {
    px -= 10;
    g.font = `italic ${px}px ${SERIF}`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, size / 2, size / 2 + 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const windowTexture = (seed: number, base: string) => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 256);
  let r = seed * 9301 + 49297;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 3; col++) {
      r = (r * 9301 + 49297) % 233280;
      g.fillStyle = r / 233280 > 0.45 ? '#ffe2a0' : '#7a3d12';
      g.fillRect(14 + col * 38, 16 + row * 30, 24, 16);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ---------- 3D building blocks ----------

const Ground: React.FC = () => (
  <group>
    <mesh position={[0, -0.45, 0]}>
      <cylinderGeometry args={[6.2, 6.6, 0.9, 64]} />
      <meshStandardMaterial color={SHADOW} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[6, 64]} />
      <meshStandardMaterial color={GROUND} roughness={0.95} />
    </mesh>
  </group>
);

const Shadow: React.FC<{x: number; z: number; r: number}> = ({x, z, r}) => (
  <mesh position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <circleGeometry args={[r, 32]} />
    <meshBasicMaterial color={SHADOW} transparent opacity={0.28} depthWrite={false} />
  </mesh>
);

const Block: React.FC<{x: number; y: number; z: number; w: number; h: number; d: number; color: string; seed?: number}> = ({
  x,
  y,
  z,
  w,
  h,
  d,
  color,
  seed = 1,
}) => {
  const map = useMemo(() => windowTexture(seed, color), [seed, color]);
  return (
    <mesh position={[x, y + h / 2, z]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} map={map} roughness={0.8} />
    </mesh>
  );
};

// Stylised character: capsule body, round head, hat. Bobs gently so it reads as alive.
const Person: React.FC<{x: number; z: number; body: string; hat: string; rot?: number; phase?: number; scale?: number}> = ({
  x,
  z,
  body,
  hat,
  rot = 0,
  phase = 0,
  scale = 1,
}) => {
  const f = useCurrentFrame();
  const bob = Math.abs(Math.sin((f + phase) / 10)) * 0.05;
  return (
    <group position={[x, bob, z]} rotation={[0, rot, 0]} scale={scale}>
      <Shadow x={0} z={0} r={0.45} />
      <mesh position={[-0.13, 0.22, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.44, 12]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0.13, 0.22, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.44, 12]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0, 0.82, 0]}>
        <capsuleGeometry args={[0.28, 0.5, 8, 16]} />
        <meshStandardMaterial color={body} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.36, 0]}>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial color="#f2b38a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.06, 24]} />
        <meshStandardMaterial color={hat} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.26, 24]} />
        <meshStandardMaterial color={hat} />
      </mesh>
    </group>
  );
};

// Camera orbits slowly and aims a little above the diorama so it sits in the lower half of the frame.
const CameraRig: React.FC = () => {
  const f = useCurrentFrame();
  const camera = useThree((st) => st.camera);
  const a = -0.35 + (f / FPS) * 0.012;
  camera.position.set(Math.sin(a) * 21, 11, Math.cos(a) * 21);
  camera.lookAt(0, 4.6, 0);
  return null;
};

// ---------- scene props, each shown for its own window of the 96 seconds ----------

// 0–10s: 12 months, then 3 months on the calendar.
const CalendarProps: React.FC = () => {
  const f = useCurrentFrame();
  const a = s(0);
  const b = s(10);
  const twelve = useMemo(() => labelTexture('12', CREAM, DEEP, CORAL), []);
  const three = useMemo(() => labelTexture('3', AMBER, INK, CORAL), []);
  const k = env(f, a, b);
  const show12 = f < s(5.5) ? 1 : 0;
  return (
    <group scale={Math.max(k, 0.0001)} position={[0, 0, 0]}>
      <Shadow x={0} z={0.2} r={1.5} />
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[2.6, 2.6, 0.4]} />
        <meshStandardMaterial color={CREAM} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.6, 0.21]} visible={show12 === 1}>
        <planeGeometry args={[2.2, 2.2]} />
        <meshStandardMaterial map={twelve} />
      </mesh>
      <mesh position={[0, 1.6, 0.21]} visible={show12 === 0}>
        <planeGeometry args={[2.2, 2.2]} />
        <meshStandardMaterial map={three} />
      </mesh>
      <mesh position={[0, 3.0, 0.1]}>
        <boxGeometry args={[2.8, 0.35, 0.5]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

// 10–22s: the decree (a scroll with a stamp) between a landlord and a tenant.
const DecreeProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(10), s(22));
  const paper = useMemo(() => labelTexture('Decree', CREAM, DEEP, TAN), []);
  return (
    <group scale={Math.max(k, 0.0001)}>
      <Person x={-2.3} z={0.4} body={CORAL} hat={DEEP} rot={0.5} />
      <Person x={2.3} z={0.4} body={INK} hat={CREAM} rot={-0.5} phase={6} />
      <mesh position={[0, 1.3, 0.2]} rotation={[0, 0, 0]}>
        <boxGeometry args={[1.8, 2.4, 0.12]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 1.3, 0.27]}>
        <planeGeometry args={[1.6, 2.2]} />
        <meshStandardMaterial map={paper} />
      </mesh>
    </group>
  );
};

// 22–32s: a balance scale that tips between "half" and the missing line.
const ScaleProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(22), s(32));
  const tilt = Math.sin((f - s(22)) / 18) * 0.12;
  return (
    <group scale={Math.max(k, 0.0001)}>
      <Shadow x={0} z={0} r={1.8} />
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 3.2, 12]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <group rotation={[0, 0, tilt]} position={[0, 3.1, 0]}>
        <mesh>
          <boxGeometry args={[4.2, 0.14, 0.14]} />
          <meshStandardMaterial color={INK} />
        </mesh>
        <mesh position={[-2, -0.9, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.12, 32]} />
          <meshStandardMaterial color={AMBER} />
        </mesh>
        <mesh position={[2, -0.9, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.12, 32]} />
          <meshStandardMaterial color={CORAL} />
        </mesh>
      </group>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.1, 1.4, 0.4, 32]} />
        <meshStandardMaterial color={TERRA} />
      </mesh>
    </group>
  );
};

// 32–44s: twelve pillars, three lit as the new notice period.
const NoticeProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(32), s(44));
  const pillars = Array.from({length: 12}, (_, i) => i);
  return (
    <group scale={Math.max(k, 0.0001)}>
      {pillars.map((i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const x = (col - 2.5) * 0.9;
        const z = row * 1.2 - 0.6;
        const lit = i < 3;
        const grow = clamp01((f - s(33) - i * 3) / 14);
        const h = (lit ? 2.4 : 1.1) * (1 - Math.pow(1 - grow, 3));
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, Math.max(h, 0.01) / 2, 0]}>
              <boxGeometry args={[0.66, Math.max(h, 0.01), 0.66]} />
              <meshStandardMaterial color={lit ? AMBER : TAN} roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// 44–58s: a tall stack of twelve blocks; all but three fall away (a year's notice drops to three months).
const StackProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(44), s(58));
  const blocks = Array.from({length: 12}, (_, i) => i);
  return (
    <group scale={Math.max(k, 0.0001)} position={[0, 0, 0]}>
      <Shadow x={0} z={0} r={1.2} />
      {blocks.map((i) => {
        const gone = i >= 3 ? clamp01((f - s(50) - (i - 3) * 2.5) / 12) : 0;
        const sc = 1 - gone;
        return (
          <mesh key={i} position={[0, 0.3 + i * 0.5, 0]} scale={[sc, sc, sc]}>
            <boxGeometry args={[1.5, 0.46, 1.5]} />
            <meshStandardMaterial color={i < 3 ? AMBER : TERRA} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

// 58–68s: a house, a judge's gavel that strikes, and a tenant outside the door.
const EvictionProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(58), s(68));
  const strike = Math.max(0, Math.sin((f - s(60)) / 8)) * 0.8;
  return (
    <group scale={Math.max(k, 0.0001)}>
      <Block x={-0.6} y={0} z={0} w={2.4} h={2} d={2} color={TAN} seed={3} />
      <mesh position={[-0.6, 2.6, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.9, 1.2, 4]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
      <mesh position={[-0.6, 0.5, 1.02]}>
        <boxGeometry args={[0.6, 1, 0.08]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <group position={[2.3, 2.1, 0.2]} rotation={[0, 0, -strike]}>
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 1.8, 10]} />
          <meshStandardMaterial color={INK} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.9, 0.5, 0.5]} />
          <meshStandardMaterial color={DEEP} />
        </mesh>
      </group>
      <Person x={2.6} z={1.1} body={CORAL} hat={DEEP} rot={-0.4} phase={3} />
    </group>
  );
};

// 68–82s: a contract marked NOT REGISTERED, next to the Dubai Land Department building.
const RegistrationProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(68), s(82));
  const card = useMemo(() => labelTexture('Not registered', CREAM, CORAL, CORAL), []);
  return (
    <group scale={Math.max(k, 0.0001)}>
      <Block x={1.6} y={0} z={-0.4} w={2.2} h={3.4} d={2} color={TERRA} seed={5} />
      <mesh position={[1.6, 3.6, -0.4]}>
        <boxGeometry args={[1.4, 0.3, 1.4]} />
        <meshStandardMaterial color={DEEP} />
      </mesh>
      <mesh position={[-1.4, 1.5, 0.6]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[1.5, 2, 0.1]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[-1.4, 1.5, 0.66]} rotation={[0, 0.3, 0]}>
        <planeGeometry args={[1.3, 1.8]} />
        <meshStandardMaterial map={card} />
      </mesh>
    </group>
  );
};

// 82–88s: a council building with a flag on top.
const CentreProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(82), s(88));
  const flag = Math.sin(f / 6) * 0.1;
  return (
    <group scale={Math.max(k, 0.0001)}>
      <Block x={0} y={0} z={0} w={3} h={3} d={2.2} color={CREAM} seed={7} />
      <mesh position={[0, 3.4, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.4, 8]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0.45, 3.9 + flag, 0]} rotation={[0, 0, flag]}>
        <boxGeometry args={[0.9, 0.5, 0.04]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

// 88–96s: the notice clause card with RENT, and a comment bubble above it.
const CtaProps: React.FC = () => {
  const f = useCurrentFrame();
  const k = env(f, s(88), s(96));
  const rent = useMemo(() => labelTexture('RENT', AMBER, INK, CREAM), []);
  const bob = Math.sin(f / 12) * 0.12;
  return (
    <group scale={Math.max(k, 0.0001)} position={[0, bob, 0]}>
      <Shadow x={0} z={0} r={1.6} />
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[2.8, 2.2, 0.2]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 1.6, 0.12]}>
        <planeGeometry args={[2.5, 1.9]} />
        <meshStandardMaterial map={rent} />
      </mesh>
      <mesh position={[1.9, 3.4, 0]}>
        <sphereGeometry args={[0.5, 24, 24]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
      <mesh position={[1.5, 2.6, 0]} rotation={[0, 0, -0.4]}>
        <coneGeometry args={[0.25, 0.5, 16]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

// Shared city around the diorama: buildings in the back ring, persistent across scenes.
const City: React.FC = () => {
  const blocks = [
    {x: -3.6, z: -2.4, w: 1.4, h: 2.6, c: TAN, seed: 11},
    {x: -2.0, z: -3.1, w: 1.2, h: 3.8, c: CREAM, seed: 12},
    {x: 2.8, z: -3.0, w: 1.5, h: 3.2, c: TAN, seed: 13},
    {x: 4.2, z: -1.6, w: 1.2, h: 2.2, c: AMBER, seed: 14},
    {x: -4.4, z: 0.8, w: 1.1, h: 1.8, c: AMBER, seed: 15},
    {x: 4.6, z: 1.4, w: 1.1, h: 1.6, c: CREAM, seed: 16},
  ];
  return (
    <group>
      {blocks.map((b, i) => (
        <Block key={i} x={b.x - b.w / 2} y={0} z={b.z} w={b.w} h={b.h} d={1.2} color={b.c} seed={b.seed} />
      ))}
    </group>
  );
};

const Diorama: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <CameraRig />
      <hemisphereLight args={['#ffe2b0', '#8a4515', 0.9]} />
      <directionalLight position={[5, 9, 6]} intensity={1.1} color="#fff1d6" />
      <Ground />
      <City />
      {f < s(10) && <CalendarProps />}
      {f >= s(10) && f < s(22) && <DecreeProps />}
      {f >= s(22) && f < s(32) && <ScaleProps />}
      {f >= s(32) && f < s(44) && <NoticeProps />}
      {f >= s(44) && f < s(58) && <StackProps />}
      {f >= s(58) && f < s(68) && <EvictionProps />}
      {f >= s(68) && f < s(82) && <RegistrationProps />}
      {f >= s(82) && f < s(88) && <CentreProps />}
      {f >= s(88) && <CtaProps />}
    </>
  );
};

// ---------- HTML overlay: captions, numbered dots, CTA ----------

// Small sans lead-in, then a big serif-italic accent line.
const Rise: React.FC<{delay?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
  delay = 0,
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - s(delay), fps, config: {damping: 200}});
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Lead: React.FC<{delay?: number; children: React.ReactNode}> = ({delay = 0, children}) => (
  <Rise delay={delay} style={{fontFamily: SANS, fontWeight: 800, fontSize: 40, color: INK, lineHeight: 1.25, textShadow: `0 2px 0 ${CREAM}`}}>
    {children}
  </Rise>
);

const Accent: React.FC<{delay?: number; size?: number; color?: string; children: React.ReactNode}> = ({
  delay = 0,
  size = 84,
  color = CREAM,
  children,
}) => (
  <Rise
    delay={delay}
    style={{
      fontFamily: SERIF,
      fontStyle: 'italic',
      fontSize: size,
      lineHeight: 1.08,
      color,
      textShadow: `0 5px 0 ${DEEP}, 0 0 18px rgba(122,46,14,0.35)`,
    }}
  >
    {children}
  </Rise>
);

const Body: React.FC<{delay?: number; children: React.ReactNode}> = ({delay = 0, children}) => (
  <Rise delay={delay} style={{fontFamily: SANS, fontSize: 30, fontWeight: 600, color: INK, lineHeight: 1.4, maxWidth: 580}}>
    {children}
  </Rise>
);

// Four numbered progress dots, top right. Dot i lights for chapter i.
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

// Caption block sits in the upper part of the frame; the diorama fills the lower part.
const Caption: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-start', textAlign: 'center', padding: '150px 56px 0'}}>
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>{children}</div>
  </AbsoluteFill>
);

const Overlay: React.FC = () => (
  <>
    <Sequence from={s(0)} durationInFrames={s(10)}>
      <Caption>
        <Lead>To evict you, a landlord needed</Lead>
        <Accent delay={0.6} size={150}>12 months</Accent>
        <Lead delay={4}>As of this week, it's</Lead>
        <Accent delay={5.5} size={150}>3 months</Accent>
      </Caption>
    </Sequence>
    <Sequence from={s(10)} durationInFrames={s(12)}>
      <Dots active={0} />
      <Caption>
        <Lead>His Highness</Lead>
        <Accent delay={0.3} size={46}>Sheikh Mohammed bin Rashid Al Maktoum</Accent>
        <Lead delay={3}>Every headline is calling it</Lead>
        <Accent delay={4.2} size={80}>a win for landlords</Accent>
      </Caption>
    </Sequence>
    <Sequence from={s(22)} durationInFrames={s(10)}>
      <Dots active={0} />
      <Caption>
        <Lead>That's only</Lead>
        <Accent delay={0.5} size={120}>half the story</Accent>
        <Lead delay={4}>and the one line</Lead>
        <Accent delay={5} size={68}>most people are missing</Accent>
      </Caption>
    </Sequence>
    <Sequence from={s(32)} durationInFrames={s(12)}>
      <Dots active={1} />
      <Caption>
        <Lead>Notice to leave</Lead>
        <Accent delay={0.4} size={100}>3 months, not 12</Accent>
      </Caption>
    </Sequence>
    <Sequence from={s(44)} durationInFrames={s(14)}>
      <Dots active={1} />
      <Caption>
        <Lead>Before, a landlord who wanted to sell had to give you</Lead>
        <Accent delay={1.2} size={70}>a full year's notice</Accent>
        <Lead delay={6}>Now the minimum is</Lead>
        <Accent delay={7} size={110}>3 months</Accent>
      </Caption>
    </Sequence>
    <Sequence from={s(58)} durationInFrames={s(10)}>
      <Dots active={2} />
      <Caption>
        <Lead>Immediate eviction</Lead>
        <Accent delay={0.4} size={90}>in one case</Accent>
        <Body delay={2.5}>If you're staying put, a Rental Disputes Centre judge can order you out.</Body>
      </Caption>
    </Sequence>
    <Sequence from={s(68)} durationInFrames={s(14)}>
      <Dots active={2} />
      <Caption>
        <Lead>Every tenancy contract</Lead>
        <Accent delay={0.4} size={84}>must be registered</Accent>
        <Body delay={1.5}>with the Dubai Land Department</Body>
        <Lead delay={4}>Register within 3 months, or you can lose the right to make payment claims.</Lead>
      </Caption>
    </Sequence>
    <Sequence from={s(82)} durationInFrames={s(6)}>
      <Dots active={3} />
      <Caption>
        <Lead>Rental disputes now go to</Lead>
        <Accent delay={0.4} size={96}>a centre</Accent>
        <Body delay={1.8}>Dubai's Judicial Council</Body>
      </Caption>
    </Sequence>
    <Sequence from={s(88)} durationInFrames={s(8)}>
      <Dots active={3} />
      <Caption>
        <Lead>Read your</Lead>
        <Accent delay={0.3} size={96}>notice clause</Accent>
        <Body delay={1.2}>Three months' notice, unless otherwise agreed.</Body>
        <Rise delay={2.2} style={{fontFamily: SANS, fontWeight: 900, fontSize: 52, color: INK, marginTop: 6}}>
          Comment “RENT”
        </Rise>
        <Body delay={3}>and I'll send you the one-page breakdown.</Body>
      </Caption>
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 40}}>
        <div style={{fontFamily: SANS, fontSize: 20, color: INK, opacity: 0.8}}>
          General information, not legal advice. Check the decree text.
        </div>
      </AbsoluteFill>
    </Sequence>
  </>
);

// ---------- composition ----------

export const Explainer: React.FC = () => (
  <AbsoluteFill>
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${SKY_TOP} 0%, ${SKY_MID} 55%, ${SKY_BOT} 100%)`}} />
    <div
      style={{
        position: 'absolute',
        left: W / 2 - 140,
        top: 720,
        width: 280,
        height: 280,
        borderRadius: 140,
        background: 'radial-gradient(circle, rgba(255,240,200,0.9) 0%, rgba(255,240,200,0) 70%)',
      }}
    />
    <AbsoluteFill>
      <ThreeCanvas
        width={W}
        height={H}
        camera={{fov: 34, near: 0.1, far: 100}}
        gl={{alpha: true, antialias: true}}
      >
        <Diorama />
      </ThreeCanvas>
    </AbsoluteFill>
    <Overlay />
  </AbsoluteFill>
);
