import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Player, PlayerRef} from '@remotion/player';
import {StorySection} from '../src/story/Story';
import {
  DISCLAIMER,
  FPS,
  HEIGHT,
  INTRO,
  LANDLORD_PATH,
  MAX_SECTION_FRAMES,
  SectionId,
  TENANT_PATH,
  WIDTH,
  framesOf,
} from '../src/story/sections';

// Interactive version. The viewer taps to start (this also allows narration to play), watches the
// shared intro, answers "landlord or tenant?", and the story runs down that branch. Each section is
// one short shot; the player moves to the next section when the current one reaches its last frame.

type Stage = 'start' | 'intro' | 'question' | 'path' | 'end';

const INK = '#2b1606';
const AMBER = '#ffb347';
const CREAM = '#fff6e6';
const DEEP = '#7a2e0e';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Helvetica, Arial, sans-serif';

const button: React.CSSProperties = {
  background: AMBER,
  color: INK,
  fontFamily: SANS,
  fontWeight: 900,
  fontSize: 26,
  border: 'none',
  borderRadius: 16,
  padding: '18px 30px',
  boxShadow: `0 8px 0 ${DEEP}`,
  cursor: 'pointer',
};

export const App: React.FC = () => {
  const playerRef = useRef<PlayerRef>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<SectionId[]>([]);
  const currentRef = useRef<SectionId>(INTRO[0]);
  const advancingRef = useRef(false);
  const stageRef = useRef<Stage>('start');
  const mutedRef = useRef(false);
  const choiceRef = useRef<'landlord' | 'tenant'>('landlord');

  const [stage, setStage] = useState<Stage>('start');
  const [current, setCurrent] = useState<SectionId>(INTRO[0]);
  const [muted, setMuted] = useState(false);

  const inputProps = useMemo(() => ({id: current}), [current]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  };

  // Seek to the start of a section, play it, and start its narration clip.
  const playSection = (id: SectionId) => {
    advancingRef.current = false;
    currentRef.current = id;
    const p = playerRef.current;
    if (p) {
      p.seekTo(0);
      p.play();
    }
    stopAudio();
    if (!mutedRef.current) {
      const a = new Audio(`audio/${id}.mp3`);
      audioRef.current = a;
      a.play().catch(() => undefined);
    }
    setCurrent(id);
  };

  const finishSection = () => {
    const p = playerRef.current;
    if (queueRef.current.length > 0) {
      playSection(queueRef.current.shift() as SectionId);
      return;
    }
    p?.pause();
    stopAudio();
    if (stageRef.current === 'intro') {
      stageRef.current = 'question';
      setStage('question');
    } else {
      stageRef.current = 'end';
      setStage('end');
    }
  };

  // Move on when the current section reaches its last frame.
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return undefined;
    const onFrame = (e: {detail: {frame: number}}) => {
      if (advancingRef.current) return;
      if (e.detail.frame >= framesOf(currentRef.current) - 1) {
        advancingRef.current = true;
        finishSection();
      }
    };
    p.addEventListener('frameupdate', onFrame);
    return () => p.removeEventListener('frameupdate', onFrame);
    // finishSection reads refs only, so registering once is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => stopAudio(), []);

  // Keep the player paused while the question or end card is on screen. Pausing right at the
  // section end is not enough: playback resumed after the re-render, so the pause is repeated here.
  useEffect(() => {
    if (stage === 'question' || stage === 'end') {
      playerRef.current?.pause();
    }
  }, [stage]);

  const begin = (queue: SectionId[], stage: Stage) => {
    stageRef.current = stage;
    setStage(stage);
    queueRef.current = queue.slice(1);
    playSection(queue[0]);
  };

  const onStart = () => begin([...INTRO], 'intro');

  const onChoose = (role: 'landlord' | 'tenant') => {
    choiceRef.current = role;
    begin(role === 'landlord' ? [...LANDLORD_PATH] : [...TENANT_PATH], 'path');
  };

  const onToggleMute = () => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    if (audioRef.current) audioRef.current.muted = mutedRef.current;
  };

  return (
    <div
      style={{
        position: 'relative',
        height: '100vh',
        maxWidth: `calc(100vh * ${WIDTH} / ${HEIGHT})`,
        width: '100%',
        aspectRatio: `${WIDTH} / ${HEIGHT}`,
        overflow: 'hidden',
        background: '#f5a548',
        boxShadow: '0 0 40px rgba(0,0,0,0.4)',
      }}
    >
      <Player
        ref={playerRef}
        component={StorySection}
        inputProps={inputProps}
        durationInFrames={MAX_SECTION_FRAMES}
        compositionWidth={WIDTH}
        compositionHeight={HEIGHT}
        fps={FPS}
        loop={false}
        controls={false}
        clickToPlay={false}
        acknowledgeRemotionLicense
        style={{width: '100%', height: '100%'}}
      />

      {stage !== 'start' && (
        <button
          onClick={onToggleMute}
          style={{position: 'absolute', left: 20, bottom: 20, ...button, padding: '10px 16px', fontSize: 18, boxShadow: `0 5px 0 ${DEEP}`}}
        >
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      )}

      {stage === 'start' && (
        <Card>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 30, color: INK, textAlign: 'center'}}>Dubai's new rental law</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 58, color: CREAM, textAlign: 'center', textShadow: `0 5px 0 ${DEEP}`, lineHeight: 1.1}}>
            explained in 60 seconds
          </div>
          <button style={button} onClick={onStart}>
            Tap to start
          </button>
        </Card>
      )}

      {stage === 'question' && (
        <Card>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 34, color: INK, textAlign: 'center', lineHeight: 1.2}}>Are you a</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 60, color: CREAM, textAlign: 'center', textShadow: `0 5px 0 ${DEEP}`, lineHeight: 1.05}}>
            landlord or a tenant?
          </div>
          <div style={{display: 'flex', gap: 18, marginTop: 10}}>
            <button style={button} onClick={() => onChoose('landlord')}>
              Landlord
            </button>
            <button style={button} onClick={() => onChoose('tenant')}>
              Tenant
            </button>
          </div>
        </Card>
      )}

      {stage === 'end' && (
        <Card>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 24, color: INK, textAlign: 'center', maxWidth: 560, lineHeight: 1.4}}>
            {DISCLAIMER}
          </div>
          <button style={button} onClick={() => onChoose(choiceRef.current === 'landlord' ? 'tenant' : 'landlord')}>
            Watch the other path
          </button>
          <button style={{...button, background: CREAM}} onClick={onStart}>
            Start again
          </button>
        </Card>
      )}
    </div>
  );
};

const Card: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      top: '34%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 22,
      padding: '0 40px',
      background: 'linear-gradient(180deg, rgba(255,179,71,0) 0%, rgba(255,179,71,0.92) 30%, rgba(255,179,71,0.92) 100%)',
    }}
  >
    {children}
  </div>
);
