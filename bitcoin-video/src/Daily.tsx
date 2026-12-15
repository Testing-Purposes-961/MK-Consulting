import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const DAILY_FRAMES = 30 * 45;

// Morning BTC/USD prices, 2026. Dec 12 is from secondary sites (weaker).
export const PRICES: {label: string; price: number; note?: string}[] = [
  {label: 'Dec 1', price: 61000},
  {label: 'Dec 2', price: 59818},
  {label: 'Dec 4', price: 51156},
  {label: 'Dec 7', price: 46478},
  {label: 'Dec 8', price: 47442},
  {label: 'Dec 9', price: 48740},
  {label: 'Dec 10', price: 48235},
  {label: 'Dec 11', price: 46685},
  {label: 'Dec 12', price: 47400, note: 'secondary source'},
  {label: 'Dec 15', price: 45800},
];

const BG = '#0b0f19';
const GOLD = '#f7b500';
const RED = '#ff5c5c';
const GREEN = '#4ade80';
const MUTED = '#9aa4b2';

const W = 1080;
const H = 1920;
const PAD_X = 110;
const CHART_TOP = 620;
const CHART_H = 680;
const MIN = 44000;
const MAX = 62000;

const xFor = (i: number) => PAD_X + (i * (W - 2 * PAD_X)) / (PRICES.length - 1);
const yFor = (p: number) => CHART_TOP + CHART_H - ((p - MIN) / (MAX - MIN)) * CHART_H;

export const DailyChart: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const drawFrames = 30 * 20;
  const progress = interpolate(frame, [30, 30 + drawFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pts = PRICES.map((p, i) => `${xFor(i)},${yFor(p.price)}`);
  const path = 'M ' + pts.join(' L ');
  // Approximate path length for the draw-on effect.
  let len = 0;
  for (let i = 1; i < PRICES.length; i++) {
    len += Math.hypot(xFor(i) - xFor(i - 1), yFor(PRICES[i].price) - yFor(PRICES[i - 1].price));
  }
  const title = spring({frame, fps, config: {damping: 200}});
  const visibleCount = Math.floor(progress * (PRICES.length - 1)) + 1;

  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, #16203a 0%, ${BG} 70%)`, color: '#f5f7fa', fontFamily: 'Helvetica, Arial, sans-serif'}}>
      <div style={{position: 'absolute', top: 160, width: '100%', textAlign: 'center', opacity: title, transform: `translateY(${(1 - title) * 30}px)`}}>
        <div style={{fontSize: 60, fontWeight: 800}}>Bitcoin, daily</div>
        <div style={{fontSize: 40, color: MUTED, marginTop: 16}}>Morning price, USD</div>
      </div>

      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* grid */}
        {[50000, 55000, 60000].map((v) => (
          <g key={v}>
            <line x1={PAD_X} x2={W - PAD_X} y1={yFor(v)} y2={yFor(v)} stroke="#1f2a40" strokeWidth={2} />
          </g>
        ))}

        {/* line */}
        <path
          d={path}
          fill="none"
          stroke={GOLD}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#glow)"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - progress)}
        />

        {/* points + labels */}
        {PRICES.map((p, i) => {
          if (i >= visibleCount) return null;
          const prev = i > 0 ? PRICES[i - 1].price : p.price;
          const up = p.price >= prev;
          const pop = spring({frame: frame - (30 + (i / (PRICES.length - 1)) * drawFrames), fps, config: {damping: 12}});
          return (
            <g key={p.label} transform={`translate(${xFor(i)}, ${yFor(p.price)})`} opacity={interpolate(pop, [0, 1], [0, 1])}>
              <circle r={18 * pop} fill={up ? GREEN : RED} />
              <text y={i % 2 === 0 ? -38 : 62} fill="#f5f7fa" fontSize={34} fontWeight={700} textAnchor="middle">
                ${Math.round(p.price / 100) / 10}k
              </text>
              <text y={CHART_TOP + CHART_H + S(i) - yFor(p.price)} fill={MUTED} fontSize={28} textAnchor="middle">
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{position: 'absolute', top: 1500, width: '100%', textAlign: 'center', fontSize: 26, color: '#6b7280'}}>
        Dec 12 figure from secondary sources. Morning prices, not closes.
      </div>

      <OrbitCoins />
    </AbsoluteFill>
  );
};

// Labels sit below the chart; stagger so they don't collide with the notes.
const S = (i: number) => (i % 2 === 0 ? 50 : 100);

// Decorative orbiting coins (no photos available here).
const OrbitCoins: React.FC = () => {
  const frame = useCurrentFrame();
  const coins = [0, 1, 2, 3, 4, 5];
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {coins.map((c) => {
        const angle = (frame / 60) * 2 * Math.PI + (c * 2 * Math.PI) / coins.length;
        const r = 380;
        const cx = W / 2 + Math.cos(angle) * r;
        const cy = 1690 + Math.sin(angle) * 90;
        return (
          <g key={c} transform={`translate(${cx}, ${cy})`} opacity={0.9}>
            <circle r={44} fill={GOLD} />
            <text y={14} fontSize={44} fontWeight={800} textAnchor="middle" fill="#0b0f19">
              ₿
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame, fps, config: {damping: 200}});
  return (
    <AbsoluteFill style={{background: BG, color: '#f5f7fa', justifyContent: 'center', alignItems: 'center', padding: 90, textAlign: 'center', fontFamily: 'Helvetica, Arial, sans-serif'}}>
      <div style={{opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
        <div style={{fontSize: 60, lineHeight: 1.3}}>Bitcoin moves by the minute.</div>
        <div style={{fontSize: 60, lineHeight: 1.3, color: GREEN, marginTop: 40, fontWeight: 700}}>
          Real estate is a place you can live in, rent, and pass on.
        </div>
        <div style={{fontSize: 34, color: MUTED, marginTop: 80, lineHeight: 1.4}}>
          Not financial advice. Talk to a qualified advisor before you decide.
        </div>
      </div>
    </AbsoluteFill>
  );
};
