import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {FPS, PropId, SECTIONS, SectionId} from './sections';

// A small amber room: back wall with a window, a door the character comes through, a table and
// props. Everything is built from primitives so it renders without any external models.

const WALL = '#f7b65c';
const WALL_SIDE = '#e89a3e';
const FLOOR = '#9c5a25';
const TABLE = '#c98b4d';
const CREAM = '#fff6e6';
const INK = '#2b1606';
const CORAL = '#e0533a';
const DEEP = '#7a2e0e';
const AMBER = '#ffb347';
const TAN = '#f2c48a';
const TERRA = '#d9733a';
const DOOR = '#5a2a0c';
const JACKET = '#7a2e0e';
const SHIRT = '#fff3dc';
const PANTS = '#2b3a55';
const SKIN = '#e0a27a';
const HAIR = '#2b1606';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// Prop pop-in over ~0.4 s, starting at frame a.
const pop = (f: number, a = 0) => {
  const t = clamp01((f - a) / 12);
  return Math.max(0.001, 1 - Math.pow(1 - t, 3));
};

const CAMERA = {fov: 36, near: 0.1, far: 100, position: [0, 2.6, 11] as [number, number, number]};

// Canvas textures for labels, drawn once per mount.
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
  let px = 300;
  g.font = `italic ${px}px Georgia, serif`;
  while (g.measureText(text).width > size * 0.84 && px > 60) {
    px -= 10;
    g.font = `italic ${px}px Georgia, serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, size / 2, size / 2 + 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// Window: amber sky with a row of low buildings.
const windowTexture = () => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 200;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createLinearGradient(0, 0, 0, 200);
  grad.addColorStop(0, '#ff9d3a');
  grad.addColorStop(1, '#ffe0a0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 200);
  g.fillStyle = '#c25a1c';
  [
    [10, 110, 40, 90],
    [56, 80, 44, 120],
    [108, 120, 36, 80],
    [150, 70, 50, 130],
    [206, 100, 40, 100],
  ].forEach(([x, y, w, h]) => g.fillRect(x, y, w, h));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ---------- room and character ----------

const Shadow: React.FC<{x: number; z: number; r: number}> = ({x, z, r}) => (
  <mesh position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <circleGeometry args={[r, 32]} />
    <meshBasicMaterial color={DEEP} transparent opacity={0.25} depthWrite={false} />
  </mesh>
);

const Room: React.FC = () => {
  const win = useMemo(() => windowTexture(), []);
  return (
    <group>
      <mesh position={[0, -0.05, 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial color={FLOOR} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.5, -3]}>
        <planeGeometry args={[16, 7]} />
        <meshStandardMaterial color={WALL} roughness={0.95} />
      </mesh>
      <mesh position={[-5, 3.5, 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[14, 7]} />
        <meshStandardMaterial color={WALL_SIDE} roughness={0.95} />
      </mesh>
      {/* window with frame */}
      <mesh position={[2.4, 3.1, -2.96]}>
        <planeGeometry args={[2.2, 1.8]} />
        <meshStandardMaterial map={win} />
      </mesh>
      <mesh position={[2.4, 3.1, -2.95]}>
        <boxGeometry args={[2.4, 2.0, 0.05]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      {/* door the character enters through */}
      <mesh position={[-2.6, 1.2, -2.96]}>
        <boxGeometry args={[1.4, 2.4, 0.06]} />
        <meshStandardMaterial color={DOOR} />
      </mesh>
      {/* table */}
      <mesh position={[1.5, 1.0, -0.4]}>
        <boxGeometry args={[2.8, 0.12, 1.5]} />
        <meshStandardMaterial color={TABLE} roughness={0.7} />
      </mesh>
      {[
        [0.15, -1.05],
        [2.85, -1.05],
        [0.15, 0.25],
        [2.85, 0.25],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.5, z]}>
          <boxGeometry args={[0.12, 1.0, 0.12]} />
          <meshStandardMaterial color={DEEP} />
        </mesh>
      ))}
    </group>
  );
};

// Stylised man built from boxes and spheres with shoulder, hip and elbow pivots.
const Man: React.FC<{walkIn: boolean}> = ({walkIn}) => {
  const f = useCurrentFrame();
  const walkEnd = Math.round(2.6 * FPS);
  const start = {x: -2.6, z: -2.5};
  const stop = {x: -0.2, z: 1.0};
  const t = walkIn ? ease(clamp01(f / walkEnd)) : 1;
  const x = start.x + (stop.x - start.x) * t;
  const z = start.z + (stop.z - start.z) * t;
  const walking = walkIn && f < walkEnd;
  const turnBack = walkIn ? clamp01((f - walkEnd) / 15) : 1;
  const yaw = walkIn ? Math.atan2(stop.x - start.x, stop.z - start.z) * (1 - turnBack) : 0;
  const phase = (f / FPS) * Math.PI * 2 * 1.8;
  const legSwing = walking ? Math.sin(phase) * 0.55 : 0;
  const armSwing = walking ? Math.sin(phase) * 0.45 : 0;
  const bob = walking ? Math.abs(Math.sin(phase)) * 0.04 : 0;
  // Talking gestures: the right hand rises and falls with the speech rhythm.
  const talk = walkIn ? clamp01((f - walkEnd) / 10) : 1;
  const gestureUpper = -0.8 + Math.sin((f / FPS) * 3.4) * 0.3;
  const gestureFore = -0.9 + Math.sin((f / FPS) * 5.2) * 0.45;
  const rightUpper = armSwing * -1 * (1 - talk) + gestureUpper * talk;
  const rightFore = -armSwing * 0.4 * (1 - talk) + gestureFore * talk;
  const head = Math.sin((f / FPS) * 1.6) * 0.06 * talk;

  return (
    <group position={[x, bob, z]} rotation={[0, yaw, 0]}>
      <Shadow x={0} z={0} r={0.55} />
      {/* legs */}
      <group position={[-0.16, 0.95, 0]} rotation={[legSwing, 0, 0]}>
        <mesh position={[0, -0.45, 0]}>
          <boxGeometry args={[0.2, 0.9, 0.22]} />
          <meshStandardMaterial color={PANTS} />
        </mesh>
        <mesh position={[0, -0.95, 0.05]}>
          <boxGeometry args={[0.22, 0.1, 0.32]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      </group>
      <group position={[0.16, 0.95, 0]} rotation={[-legSwing, 0, 0]}>
        <mesh position={[0, -0.45, 0]}>
          <boxGeometry args={[0.2, 0.9, 0.22]} />
          <meshStandardMaterial color={PANTS} />
        </mesh>
        <mesh position={[0, -0.95, 0.05]}>
          <boxGeometry args={[0.22, 0.1, 0.32]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      </group>
      {/* torso and shirt */}
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[0.62, 0.85, 0.32]} />
        <meshStandardMaterial color={JACKET} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.4, 0.165]}>
        <boxGeometry args={[0.2, 0.6, 0.02]} />
        <meshStandardMaterial color={SHIRT} />
      </mesh>
      {/* head and hair */}
      <group position={[0, 2.06 + head * 0.2, 0]} rotation={[head, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.24, 28, 28]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.13, -0.02]}>
          <boxGeometry args={[0.46, 0.14, 0.44]} />
          <meshStandardMaterial color={HAIR} />
        </mesh>
        <mesh position={[-0.08, 0.02, 0.21]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color={INK} />
        </mesh>
        <mesh position={[0.08, 0.02, 0.21]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      </group>
      {/* left arm, hanging by the side */}
      <group position={[-0.42, 1.8, 0]} rotation={[-armSwing, 0, 0.08]}>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[0.18, 0.6, 0.18]} />
          <meshStandardMaterial color={JACKET} />
        </mesh>
        <mesh position={[0, -0.85, 0]}>
          <boxGeometry args={[0.16, 0.5, 0.16]} />
          <meshStandardMaterial color={JACKET} />
        </mesh>
        <mesh position={[0, -1.16, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
      </group>
      {/* right arm, swings while walking and gestures while talking */}
      <group position={[0.42, 1.8, 0]} rotation={[rightUpper, 0, -0.1 * talk - 0.08]}>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[0.18, 0.6, 0.18]} />
          <meshStandardMaterial color={JACKET} />
        </mesh>
        <group position={[0, -0.6, 0]} rotation={[rightFore - rightUpper, 0, 0]}>
          <mesh position={[0, -0.25, 0]}>
            <boxGeometry args={[0.16, 0.5, 0.16]} />
            <meshStandardMaterial color={JACKET} />
          </mesh>
          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial color={SKIN} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

// ---------- props, placed on the table, the floor or the wall ----------

const PropCalendar: React.FC<{mode: 'flip' | 'three'}> = ({mode}) => {
  const f = useCurrentFrame();
  const twelve = useMemo(() => labelTexture('12', CREAM, DEEP, CORAL), []);
  const three = useMemo(() => labelTexture('3', AMBER, INK, CORAL), []);
  const showTwelve = mode === 'flip' && f < 90;
  return (
    <group scale={pop(f) * 0.8} position={[-1.0, 2.4, -2.85]}>
      <mesh>
        <boxGeometry args={[2.2, 2.2, 0.2]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 0, 0.11]} visible={showTwelve}>
        <planeGeometry args={[1.95, 1.95]} />
        <meshStandardMaterial map={twelve} />
      </mesh>
      <mesh position={[0, 0, 0.11]} visible={!showTwelve}>
        <planeGeometry args={[1.95, 1.95]} />
        <meshStandardMaterial map={three} />
      </mesh>
      <mesh position={[0, 1.3, 0.1]}>
        <boxGeometry args={[2.4, 0.3, 0.4]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

const PropDecree: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useMemo(() => labelTexture('Decree', CREAM, DEEP, TAN), []);
  return (
    <group scale={pop(f)} position={[1.0, 1.0, -0.4]}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[1.2, 1.5, 0.06]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 0.9, 0.04]}>
        <planeGeometry args={[1.05, 1.35]} />
        <meshStandardMaterial map={tex} />
      </mesh>
      <mesh position={[0.35, 0.3, 0.1]}>
        <cylinderGeometry args={[0.16, 0.16, 0.06, 24]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

const PropNews: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useMemo(() => labelTexture('News', CREAM, INK), []);
  return (
    <group scale={pop(f)} position={[1.5, 1.0, -0.5]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.07 + i * 0.1, 0]} rotation={[0, i * 0.12, 0]}>
          <boxGeometry args={[1.5, 0.09, 1.0]} />
          <meshStandardMaterial color={i % 2 ? CREAM : TAN} />
        </mesh>
      ))}
      <mesh position={[0, 1.05, 0.1]} rotation={[-0.2, 0, 0]}>
        <boxGeometry args={[1.0, 1.0, 0.04]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 1.05, 0.13]} rotation={[-0.2, 0, 0]}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshStandardMaterial map={tex} />
      </mesh>
    </group>
  );
};

const PropScale: React.FC = () => {
  const f = useCurrentFrame();
  const tilt = Math.sin(f / 18) * 0.12;
  return (
    <group scale={pop(f)} position={[1.0, 1.05, -0.4]}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 1.8, 12]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.45, 0.5, 0.1, 24]} />
        <meshStandardMaterial color={TERRA} />
      </mesh>
      <group position={[0, 1.8, 0]} rotation={[0, 0, tilt]}>
        <mesh>
          <boxGeometry args={[1.8, 0.09, 0.09]} />
          <meshStandardMaterial color={INK} />
        </mesh>
        <mesh position={[-0.85, -0.55, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.08, 24]} />
          <meshStandardMaterial color={AMBER} />
        </mesh>
        <mesh position={[0.85, -0.55 - tilt, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.08, 24]} />
          <meshStandardMaterial color={CORAL} />
        </mesh>
      </group>
    </group>
  );
};

// Twelve pillars in two rows at the back. The first three are lit as the new notice period.
const PropPillars: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group>
      {Array.from({length: 12}, (_, i) => {
        const row = Math.floor(i / 6);
        const col = i % 6;
        const lit = i < 3;
        const grow = clamp01((f - i * 3) / 14);
        const h = (lit ? 2.0 : 0.9) * (1 - Math.pow(1 - grow, 3));
        return (
          <mesh key={i} position={[-1.9 + col * 0.36, Math.max(h, 0.01) / 2, -1.4 - row * 0.6]}>
            <boxGeometry args={[0.28, Math.max(h, 0.01), 0.28]} />
            <meshStandardMaterial color={lit ? AMBER : TAN} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

// Twelve blocks stacked at the front-left; the ones beyond three fall away.
const PropStack: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[-1.5, 0, 0.1]}>
      {Array.from({length: 12}, (_, i) => {
        const gone = i >= 3 ? clamp01((f - 18 - (i - 3) * 4) / 12) : 0;
        const sc = Math.max(0.001, 1 - gone);
        return (
          <mesh key={i} position={[0, 0.16 + i * 0.3, 0]} scale={[sc, sc, sc]}>
            <boxGeometry args={[1.1, 0.26, 1.1]} />
            <meshStandardMaterial color={i < 3 ? AMBER : TERRA} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

const PropHouse: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group scale={pop(f) * 0.9} position={[1.5, 1.06, -0.4]}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.1, 0.9, 0.9]} />
        <meshStandardMaterial color={TAN} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.95, 0.7, 4]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
      <mesh position={[0, 0.3, 0.46]}>
        <boxGeometry args={[0.3, 0.5, 0.04]} />
        <meshStandardMaterial color={INK} />
      </mesh>
    </group>
  );
};

const PropGavel: React.FC = () => {
  const f = useCurrentFrame();
  const strike = Math.max(0, Math.sin((f - 10) / 8)) * 0.9;
  return (
    <group scale={pop(f)} position={[1.5, 1.06, -0.4]}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.7, 0.75, 0.1, 32]} />
        <meshStandardMaterial color={DEEP} />
      </mesh>
      <group position={[0.2, 0.8, 0]} rotation={[0, 0, -strike]}>
        <mesh position={[0, -0.55, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 1.1, 10]} />
          <meshStandardMaterial color={TAN} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.7, 0.34, 0.34]} />
          <meshStandardMaterial color={DEEP} />
        </mesh>
      </group>
    </group>
  );
};

const PropContract: React.FC<{stamp: boolean}> = ({stamp}) => {
  const f = useCurrentFrame();
  const tex = useMemo(() => labelTexture('Contract', CREAM, DEEP, TAN), []);
  const stampTex = useMemo(() => labelTexture('Not registered', CREAM, CORAL, CORAL), []);
  return (
    <group scale={pop(f)} position={[1.5, 1.06, -0.4]}>
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[1.3, 1.6, 0.06]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 0.85, 0.04]}>
        <planeGeometry args={[1.1, 1.4]} />
        <meshStandardMaterial map={tex} />
      </mesh>
      {stamp && (
        <mesh position={[0.25, 0.6, 0.12]} rotation={[0, 0, -0.3]}>
          <planeGeometry args={[1.0, 0.5]} />
          <meshStandardMaterial map={stampTex} transparent />
        </mesh>
      )}
    </group>
  );
};

const PropCouncil: React.FC = () => {
  const f = useCurrentFrame();
  const flag = Math.sin(f / 6) * 0.1;
  return (
    <group scale={pop(f)} position={[1.5, 1.06, -0.4]}>
      <mesh position={[0, 0.7, 0]}>
        <boxGeometry args={[1.4, 1.4, 1.1]} />
        <meshStandardMaterial color={TERRA} />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.7, 8]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0.25, 1.8 + flag, 0]} rotation={[0, 0, flag]}>
        <boxGeometry args={[0.5, 0.3, 0.03]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

const PropClause: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useMemo(() => labelTexture('Clause', CREAM, DEEP, TAN), []);
  return (
    <group scale={pop(f) * 0.8} position={[-1.0, 2.4, -2.85]}>
      <mesh>
        <boxGeometry args={[2.0, 2.0, 0.12]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 0, 0.07]}>
        <planeGeometry args={[1.8, 1.8]} />
        <meshStandardMaterial map={tex} />
      </mesh>
    </group>
  );
};

const PropRent: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useMemo(() => labelTexture('RENT', AMBER, INK, CREAM), []);
  const bob = Math.sin(f / 12) * 0.08;
  return (
    <group scale={pop(f) * 0.8} position={[-1.0, 2.4 + bob, -2.85]}>
      <mesh>
        <boxGeometry args={[2.2, 1.8, 0.14]} />
        <meshStandardMaterial color={CREAM} />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <planeGeometry args={[2.0, 1.6]} />
        <meshStandardMaterial map={tex} />
      </mesh>
      <mesh position={[1.4, 1.5, 0.1]}>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshStandardMaterial color={CORAL} />
      </mesh>
    </group>
  );
};

const PROPS: Record<PropId, (p: {stamp: boolean}) => React.ReactElement> = {
  calendar: () => <PropCalendar mode="flip" />,
  calendar3: () => <PropCalendar mode="three" />,
  decree: () => <PropDecree />,
  news: () => <PropNews />,
  scale: () => <PropScale />,
  pillars: () => <PropPillars />,
  stack: () => <PropStack />,
  house: () => <PropHouse />,
  gavel: () => <PropGavel />,
  contract: ({stamp}) => <PropContract stamp={stamp} />,
  council: () => <PropCouncil />,
  clause: () => <PropClause />,
  rent: () => <PropRent />,
};

// ---------- scene ----------

const CameraRig: React.FC = () => {
  const camera = useThree((st) => st.camera);
  camera.position.set(CAMERA.position[0], CAMERA.position[1], CAMERA.position[2]);
  camera.lookAt(0, 2.6, 0);
  return null;
};

export const StoryScene: React.FC<{id: SectionId}> = ({id}) => {
  const section = SECTIONS[id];
  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#ffe2b0', '#b5652a', 1.0]} />
      <directionalLight position={[3, 8, 6]} intensity={1.2} color="#fff1d6" />
      <Room />
      <Man walkIn={Boolean(section.walkIn)} />
      {PROPS[section.prop]({stamp: Boolean(section.stamp)})}
    </>
  );
};

export const CAMERA_SETUP = CAMERA;
