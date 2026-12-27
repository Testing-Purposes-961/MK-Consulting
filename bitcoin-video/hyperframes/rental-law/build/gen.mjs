// Generates the HyperFrames compositions for the rental-law explainer.
// Run from the project folder:  node build/gen.mjs
// Output: index.html (root) and compositions/<scene>.html (one per shot).
// Narration clips are reused from the earlier voiceover (assets/vo/<scene>.mp3); no new voice is generated.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 1080;
const H = 1920;

// Palette and type (fonts are bundled by HyperFrames: Montserrat, Playfair Display).
const INK = '#2b1606';
const CREAM = '#fff6e6';
const ACCENT = '#4a1a06';
const DEEP = '#7a2e0e';
const AMBER = '#ffb347';
const CORAL = '#e0533a';
const TAN = '#f2c48a';
const TERRA = '#d9733a';
const SKIN = '#e0a27a';
const JACKET = '#7a2e0e';
const PANTS = '#2b3a55';
const SANS = `'Montserrat', 'Helvetica', sans-serif`;
const SERIF = `'Playfair Display', 'Georgia', serif`;

// Scene order, length in seconds (matches the narration clip for each scene) and chapter (dot 1–4).
const SCENES = [
  {id: 'hook', sec: 6, chapter: 0},
  {id: 'decree', sec: 5.5, chapter: 0},
  {id: 'headlines', sec: 3.5, chapter: 0},
  {id: 'half', sec: 5, chapter: 1},
  {id: 'notice', sec: 4, chapter: 1},
  {id: 'old', sec: 5.5, chapter: 1},
  {id: 'new', sec: 3, chapter: 1},
  {id: 'evict', sec: 3, chapter: 2},
  {id: 'stay', sec: 5, chapter: 2},
  {id: 'reg1', sec: 5, chapter: 2},
  {id: 'reg2', sec: 5, chapter: 2},
  {id: 'centre', sec: 5, chapter: 3},
  {id: 'cta1', sec: 5.5, chapter: 3},
  {id: 'cta2', sec: 3.5, chapter: 3},
];
// Clip durations of the existing narration (seconds), from the earlier render.
const VO_LEN = {
  hook: 5.72, decree: 4.83, headlines: 2.93, half: 4.13, notice: 3.4, old: 4.68, new: 2.12,
  evict: 2.35, stay: 4.36, reg1: 4.44, reg2: 4.36, centre: 4.44, cta1: 4.83, cta2: 2.59,
};
const TOTAL = SCENES.reduce((s, x) => s + x.sec, 0);

const f = (n) => Number(n.toFixed(3));

// ---------- shared pieces ----------

// Sky, sun, back wall and floor. The sun breathes; everything else is still.
function background(p) {
  return `
  <div id="${p}-sky" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;inset:0;background:linear-gradient(180deg,#e9802a 0%,#f5a548 55%,#ffd28a 100%)"></div>
  <div id="${p}-sun" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 300}px;top:170px;width:600px;height:600px;border-radius:300px;background:radial-gradient(circle,rgba(255,244,210,.95) 0%,rgba(255,244,210,0) 68%)"></div>
  <div id="${p}-wall" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:0;right:0;top:0;height:1500px;background:linear-gradient(180deg,#f7b65c,#f0a44a);"></div>
  <div id="${p}-floor" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:0;right:0;top:1500px;bottom:0;background:linear-gradient(180deg,#a85a26,#7a2e0e)"></div>
  <div id="${p}-line" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:0;right:0;top:1498px;height:6px;background:#8a4515;opacity:.55"></div>`;
}

// Four numbered dots (top right), the active chapter filled.
function dots(p, chapter) {
  const cells = [0, 1, 2, 3]
    .map(
      (i) =>
        `<div style="width:64px;height:64px;border-radius:32px;border:5px solid ${i <= chapter ? INK : 'rgba(43,22,6,.35)'};background:${i === chapter ? INK : 'transparent'};color:${i === chapter ? AMBER : INK};font:800 32px ${SANS};display:flex;align-items:center;justify-content:center">${i + 1}</div>`,
    )
    .join('');
  return `<div id="${p}-dots" data-layout-allow-safe-zone class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;top:120px;right:80px;display:flex;gap:18px">${cells}</div>`;
}

// Captions: each line springs up at its own time (seconds into the scene).
function captions(p, lines) {
  let html = '';
  let js = '';
  let top = 230;
  lines.forEach((ln, i) => {
    const id = `${p}-c${i}`;
    const size = ln.size || (ln.k === 'lead' ? 72 : ln.k === 'accent' ? 150 : 46);
    const family = ln.k === 'accent' ? SERIF : SANS;
    const weight = ln.k === 'accent' ? 700 : 800;
    const style = ln.k === 'accent' ? 'font-style:italic;' : '';
    const color = ln.k === 'accent' ? ACCENT : INK;
    const shadow = ln.k === 'accent' ? `text-shadow:0 4px 0 ${CREAM},0 0 22px rgba(255,246,230,.75);` : '';
    const pill = ln.k === 'pill';
    const bg = pill ? `background:${AMBER};border-radius:26px;box-shadow:0 14px 0 ${DEEP};padding:24px 44px;` : '';
    // Estimated wrapped lines: about 0.56 em per character (sans) or 0.48 em (serif), 960 px wide.
    const perLine = 960 / (size * (ln.k === 'accent' ? 0.48 : 0.56));
    const lines = Math.max(1, Math.ceil(ln.text.replace(/<[^>]+>/g, '').length / perLine));
    const h = lines * size * 1.08 + (pill ? 70 : 30);
    html += `<div id="${id}" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:60px;right:60px;top:${top}px;text-align:center;font-family:${family};font-weight:${weight};font-size:${size}px;line-height:1.08;color:${color};opacity:0;${style}${shadow}${bg}">${ln.text}</div>`;
    js += `tl.fromTo("#${id}",{opacity:0,y:50,scale:.94},{opacity:1,y:0,scale:1,duration:.5,ease:"power4.out"},${f(ln.at)});\n`;
    top += h + (ln.after ?? 0);
  });
  return {html, js};
}

// Stylised character from primitives. Legs, arms and head are separate groups so each can move.
function man(p, {x = 0, y = 0, s = 1} = {}) {
  return `
  <svg id="${p}-man" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" viewBox="0 0 300 480" style="position:absolute;left:330px;top:1140px;width:420px;height:672px;overflow:visible">
    <ellipse cx="150" cy="466" rx="96" ry="13" fill="#5a2a0c" opacity=".3"/>
    <g id="${p}-legL"><rect x="122" y="268" width="34" height="174" rx="12" fill="${PANTS}"/><ellipse cx="136" cy="452" rx="27" ry="11" fill="${INK}"/></g>
    <g id="${p}-legR"><rect x="144" y="268" width="34" height="174" rx="12" fill="${PANTS}"/><ellipse cx="164" cy="452" rx="27" ry="11" fill="${INK}"/></g>
    <rect x="100" y="168" width="100" height="126" rx="22" fill="${JACKET}"/>
    <rect x="137" y="176" width="26" height="106" fill="#fff3dc"/>
    <g id="${p}-armL"><rect x="78" y="176" width="26" height="122" rx="13" fill="${JACKET}"/><circle cx="91" cy="306" r="14" fill="${SKIN}"/></g>
    <g id="${p}-armR"><rect x="196" y="176" width="26" height="122" rx="13" fill="${JACKET}"/><circle cx="209" cy="306" r="14" fill="${SKIN}"/></g>
    <g id="${p}-head"><circle cx="150" cy="128" r="46" fill="${SKIN}"/><path d="M104 118 Q106 64 150 68 Q196 64 196 118 Q186 94 150 96 Q116 94 104 118Z" fill="${INK}"/><circle cx="134" cy="132" r="5" fill="${INK}"/><circle cx="166" cy="132" r="5" fill="${INK}"/></g>
  </svg>`;
}

// Walk cycle and talking gestures for the character. `walkFrom`/`walkTo` in seconds; `talk` after the walk.
function manMotion(p, {walkFrom = null, walkTo = null, talkFrom = 0, talkTo = null} = {}) {
  let js = '';
  const end = talkTo ?? SCENE_SEC[p];
  if (walkFrom !== null) {
    const n = Math.max(1, Math.floor((walkTo - walkFrom) / 0.6));
    js += `tl.fromTo("#${p}-legL",{rotation:-22},{rotation:22,duration:.3,ease:"sine.inOut",yoyo:true,repeat:${n - 1},transformOrigin:"50% 0%"},${f(walkFrom)});\n`;
    js += `tl.fromTo("#${p}-legR",{rotation:22},{rotation:-22,duration:.3,ease:"sine.inOut",yoyo:true,repeat:${n - 1},transformOrigin:"50% 0%"},${f(walkFrom)});\n`;
    js += `tl.fromTo("#${p}-armL",{rotation:14},{rotation:-14,duration:.3,ease:"sine.inOut",yoyo:true,repeat:${n - 1},transformOrigin:"50% 0%"},${f(walkFrom)});\n`;
    js += `tl.fromTo("#${p}-armR",{rotation:-14},{rotation:14,duration:.3,ease:"sine.inOut",yoyo:true,repeat:${n - 1},transformOrigin:"50% 0%"},${f(walkFrom)});\n`;
    js += `tl.fromTo("#${p}-man",{x:-260,y:-620,scale:.42},{x:0,y:0,scale:1,duration:${f(walkTo - walkFrom)},ease:"power1.inOut"},${f(walkFrom)});\n`;
    js += `tl.to("#${p}-legL,#${p}-legR,#${p}-armL,#${p}-armR",{rotation:0,duration:.25,ease:"power2.out"},${f(walkTo)});\n`;
    js += `tl.to("#${p}-man",{y:-6,duration:.25,yoyo:true,repeat:1,ease:"sine.inOut"},${f(walkTo)});\n`;
  }
  // Talking: the right arm lifts and falls with the speech rhythm; the head nods.
  const beats = Math.max(1, Math.floor((end - talkFrom) / 0.9));
  js += `tl.fromTo("#${p}-armR",{rotation:0},{rotation:-62,duration:.45,ease:"sine.inOut",yoyo:true,repeat:${beats * 2 - 1},transformOrigin:"50% 0%"},${f(talkFrom)});\n`;
  js += `tl.fromTo("#${p}-head",{rotation:-2},{rotation:3,duration:.9,ease:"sine.inOut",yoyo:true,repeat:${Math.max(0, Math.floor((end - talkFrom) / 0.9) - 1)},transformOrigin:"50% 100%"},${f(talkFrom)});\n`;
  return js;
}

// Grid of scene slot lengths, filled in before rendering each scene.
const SCENE_SEC = {};
const SCENE_DUR = {};
SCENES.forEach((s) => {
  SCENE_SEC[s.id] = s.sec;
  SCENE_DUR[s.id] = s.sec;
});

// Scene document wrapper.
function sceneFile(p, bodyHtml, js) {
  return `<template>
  <style>
    #root { position: absolute; inset: 0; width: ${W}px; height: ${H}px; overflow: hidden; font-family: ${SANS}; }
    #root svg { overflow: visible; }
  </style>
  <div id="root" data-composition-id="${p}" data-width="${W}" data-height="${H}">
${bodyHtml}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const FT = (s, a, b, t) => tl.fromTo(s, a, Object.assign({ immediateRender: false }, b), t);
${js.replace(/tl\.fromTo\(/g, 'FT(')}
    window.__timelines["${p}"] = tl;
  </script>
</template>
`;
}

// ---------- the scenes ----------

// Calendar card with a flip between two faces.
function calendar(p, x, y, faces) {
  return `
  <div id="${p}-cal" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${x}px;top:${y}px;width:380px;height:380px;perspective:900px">
    <div id="${p}-calA" style="position:absolute;inset:0;background:${CREAM};border-radius:30px;box-shadow:0 18px 0 ${DEEP};display:flex;flex-direction:column;align-items:center;justify-content:center;backface-visibility:hidden">
      <div style="width:100%;height:96px;background:${CORAL};border-radius:30px 30px 0 0"></div>
      <div style="font:italic 700 200px ${SERIF};color:${INK};margin-top:-30px">${faces[0]}</div>
    </div>
    <div id="${p}-calB" style="position:absolute;inset:0;background:${AMBER};border-radius:30px;box-shadow:0 18px 0 ${DEEP};display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;backface-visibility:hidden">
      <div style="width:100%;height:96px;background:${CORAL};border-radius:30px 30px 0 0"></div>
      <div style="font:italic 700 200px ${SERIF};color:${INK};margin-top:-30px">${faces[1]}</div>
    </div>
  </div>`;
}

function sceneHook() {
  const p = 'hook';
  const cap = captions(p, [
    {k: 'lead', text: 'To evict you, a landlord needed', at: .2, size: 64, gap: 90},
    {k: 'accent', text: '12 months', at: .6, size: 170, gap: 190},
    {k: 'lead', text: "As of this week, it's", at: 3.0, size: 64, gap: 90},
    {k: 'accent', text: '3 months', at: 3.4, size: 170, gap: 190},
  ]);
  const body = `${background(p)}
    ${dots(p, 0)}
    ${cap.html}
    ${calendar(p, 350, 1000, ['12', '3'])}
    ${man(p)}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-cal",{rotationY:-14,scale:.9},{rotationY:0,scale:1,duration:.7,ease:"power3.out"},0);
    tl.fromTo("#${p}-calA",{rotationX:0},{rotationX:-90,duration:.5,ease:"power2.in"},3.0);
    tl.fromTo("#${p}-calB",{rotationX:90,opacity:1},{rotationX:0,opacity:1,duration:.5,ease:"power2.out"},3.0);
    tl.to("#${p}-calB",{opacity:1,duration:.01},3.0);
    ${manMotion(p, {walkFrom: .2, walkTo: 2.6})}`;
  return {id: p, body, js};
}

function sceneDecree() {
  const p = 'decree';
  const cap = captions(p, [
    {k: 'lead', text: 'His Highness', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'Sheikh Mohammed bin Rashid Al Maktoum', at: .5, size: 76, gap: 110},
    {k: 'lead', text: 'issued the new rental law', at: 2.2, size: 60, gap: 90},
  ]);
  const body = `${background(p)}
    ${dots(p, 0)}
    ${cap.html}
    <div id="${p}-scroll" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:200px;top:1000px;width:480px;height:520px;background:${CREAM};border-radius:14px;box-shadow:0 22px 0 ${DEEP};transform-origin:50% 0%">
      <div style="font:italic 700 110px ${SERIF};color:${DEEP};text-align:center;margin-top:60px">Decree</div>
      ${[0, 1, 2, 3].map((i) => `<div style="height:22px;background:#e7c9a0;border-radius:11px;margin:44px 56px 0 ${i === 2 ? 120 : 56}px;width:${i === 2 ? 300 : 368}px"></div>`).join('')}
    </div>
    <div id="${p}-seal" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:740px;top:1380px;width:240px;height:240px;border-radius:120px;background:${CORAL};box-shadow:0 12px 0 ${DEEP};display:flex;align-items:center;justify-content:center;font:900 34px ${SANS};color:${CREAM};letter-spacing:1px">OFFICIAL</div>
    ${man(p)}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-scroll",{scaleY:.04},{scaleY:1,duration:1.1,ease:"power3.out"},.3);
    tl.fromTo("#${p}-seal",{scale:2.6,opacity:0,rotation:-20},{scale:1,opacity:1,rotation:-8,duration:.28,ease:"back.out(2.4)"},2.3);
    tl.fromTo("#${p}-seal",{x:0},{x:10,duration:.05,yoyo:true,repeat:3,ease:"none"},2.6);
    ${manMotion(p, {talkFrom: 0})}`;
  return {id: p, body, js};
}

function sceneHeadlines() {
  const p = 'headlines';
  const cap = captions(p, [
    {k: 'lead', text: 'Every headline is calling it', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'a win for landlords', at: .6, size: 120, gap: 240},
  ]);
  const papers = [0, 1, 2].map((i) => `<div id="${p}-paper${i}" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:520px;top:${1290 - i * 26}px;width:500px;height:150px;background:${i % 2 ? CREAM : TAN};border-radius:8px;box-shadow:0 6px 0 ${DEEP};"></div>`).join('');
  const body = `${background(p)}
    ${dots(p, 0)}
    ${cap.html}
    ${papers}
    <div id="${p}-news" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:520px;top:1000px;width:500px;height:300px;background:${CREAM};border-radius:12px;box-shadow:0 14px 0 ${DEEP};display:flex;align-items:center;justify-content:center;font:italic 700 110px ${SERIF};color:${INK}">News</div>
    ${man(p)}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-news",{x:700,rotation:12},{x:0,rotation:0,duration:.6,ease:"back.out(1.6)"},.1);
    tl.fromTo("#${p}-paper0",{x:900},{x:0,duration:.5,ease:"power3.out"},.25);
    tl.fromTo("#${p}-paper1",{x:900},{x:0,duration:.5,ease:"power3.out"},.4);
    tl.fromTo("#${p}-paper2",{x:900},{x:0,duration:.5,ease:"power3.out"},.55);
    ${manMotion(p, {talkFrom: 0})}`;
  return {id: p, body, js};
}

// Balance scale tips between the two halves of the story.
function sceneHalf() {
  const p = 'half';
  const cap = captions(p, [
    {k: 'lead', text: "That's only", at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'half the story', at: .5, size: 150, gap: 180},
    {k: 'lead', text: 'and the one line', at: 2.6, size: 60, gap: 90},
    {k: 'accent', text: 'most people are missing', at: 3.0, size: 92, gap: 210},
  ]);
  const body = `${background(p)}
    ${dots(p, 1)}
    ${cap.html}
    <div id="${p}-scale" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px">
      <div style="position:absolute;left:${W / 2 - 14}px;top:1050px;width:28px;height:400px;background:${INK};border-radius:14px"></div>
      <div id="${p}-beam" data-layout-allow-overflow style="position:absolute;left:${W / 2 - 380}px;top:1050px;width:760px;height:24px;background:${INK};border-radius:12px;transform-origin:50% 50%">
        <div style="position:absolute;left:-40px;top:24px;width:200px;height:24px;background:${AMBER};border-radius:0 0 100px 100px;box-shadow:0 8px 0 ${DEEP}"></div>
        <div style="position:absolute;right:-40px;top:24px;width:200px;height:24px;background:${CORAL};border-radius:0 0 100px 100px;box-shadow:0 8px 0 ${DEEP}"></div>
      </div>
      <div style="position:absolute;left:${W / 2 - 150}px;top:1440px;width:300px;height:60px;background:${TERRA};border-radius:30px;box-shadow:0 10px 0 ${DEEP}"></div>
    </div>`;
  const js = `${cap.js}
    tl.fromTo("#${p}-beam",{rotation:-12},{rotation:10,duration:.9,ease:"power2.inOut"},.4);
    tl.to("#${p}-beam",{rotation:-6,duration:.8,ease:"sine.inOut"},1.3);
    tl.to("#${p}-beam",{rotation:4,duration:.8,ease:"sine.inOut"},2.1);
    tl.to("#${p}-beam",{rotation:0,duration:.7,ease:"back.out(1.5)"},2.9);`;
  return {id: p, body, js};
}

// Twelve pillars, three lit as the new notice period.
function sceneNotice() {
  const p = 'notice';
  const cap = captions(p, [
    {k: 'lead', text: 'Notice to leave', at: .2, size: 64, gap: 90},
    {k: 'accent', text: '3 months, not 12', at: .5, size: 128, gap: 260},
  ]);
  const bars = Array.from({length: 12}, (_, i) => {
    const lit = i < 3;
    return `<div id="${p}-b${i}" style="position:absolute;left:${110 + (i % 6) * 150}px;top:${1460 - (i >= 6 ? 0 : 0)}px;width:110px;height:${lit ? 520 : 260}px;margin-top:${-(lit ? 520 : 260)}px;background:${lit ? AMBER : TAN};border-radius:18px 18px 0 0;box-shadow:0 10px 0 ${DEEP};transform-origin:50% 100%"></div>`;
  }).join('');
  const body = `${background(p)}
    ${dots(p, 1)}
    ${cap.html}
    <div id="${p}-row" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px">${bars}</div>`;
  const js = `${cap.js}
    ${Array.from({length: 12}, (_, i) => `tl.fromTo("#${p}-b${i}",{scaleY:0},{scaleY:1,duration:.5,ease:"back.out(1.4)"},${f(0.6 + (i % 6) * 0.12 + (i >= 6 ? 0.5 : 0))});`).join('\n')}`;
  return {id: p, body, js};
}

// A tall stack that drops away, leaving three blocks.
function sceneOld() {
  const p = 'old';
  const cap = captions(p, [
    {k: 'lead', text: 'Before, a landlord who wanted to sell had to give you', at: .2, size: 56, gap: 66},
    {k: 'accent', text: "a full year's notice", at: 2.0, size: 96, gap: 150},
  ]);
  const blocks = Array.from({length: 12}, (_, i) => {
    const lit = i < 3;
    return `<div id="${p}-k${i}" style="position:absolute;left:${W / 2 - 230}px;top:${1560 - (i + 1) * 80}px;width:460px;height:72px;background:${lit ? AMBER : TERRA};border-radius:14px;box-shadow:0 8px 0 ${DEEP}"></div>`;
  }).join('');
  const body = `${background(p)}
    ${dots(p, 1)}
    ${cap.html}
    <div id="${p}-stack" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px">${blocks}</div>`;
  const js = `${cap.js}
    ${Array.from({length: 9}, (_, k) => {
      const i = k + 3;
      return `tl.to("#${p}-k${i}",{y:1400,x:${(k % 2 ? 1 : -1) * 220},rotation:${(k % 2 ? 1 : -1) * 28},opacity:0,duration:.9,ease:"power2.in"},${f(2.6 + (8 - k) * 0.12)});`;
    }).join('\n')}`;
  return {id: p, body, js};
}

function sceneNew() {
  const p = 'new';
  const cap = captions(p, [
    {k: 'lead', text: 'Now the minimum is', at: .2, size: 64, gap: 90},
    {k: 'accent', text: '3 months', at: .5, size: 170, gap: 190},
  ]);
  const body = `${background(p)}
    ${dots(p, 1)}
    ${cap.html}
    ${calendar(p, 350, 1000, ['3', '3'])}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-cal",{scale:.6,rotation:-6},{scale:1,rotation:0,duration:.6,ease:"back.out(1.8)"},0);
    tl.fromTo("#${p}-cal",{x:0},{x:12,duration:.05,yoyo:true,repeat:5,ease:"none"},.6);`;
  return {id: p, body, js};
}

// A house whose door swings open.
function sceneEvict() {
  const p = 'evict';
  const cap = captions(p, [
    {k: 'lead', text: 'Immediate eviction', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'in one case', at: .5, size: 140, gap: 180},
  ]);
  const body = `${background(p)}
    ${dots(p, 2)}
    ${cap.html}
    <div id="${p}-house" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 260}px;top:1000px;width:520px;height:460px">
      <div style="position:absolute;left:0;top:200px;width:520px;height:260px;background:${TAN};box-shadow:0 14px 0 ${DEEP};border-radius:6px"></div>
      <div style="position:absolute;left:-40px;top:20px;width:600px;height:260px;background:${CORAL};clip-path:polygon(50% 0,100% 100%,0 100%);box-shadow:0 14px 0 ${DEEP}"></div>
      <div id="${p}-door" style="position:absolute;left:190px;top:330px;width:140px;height:130px;background:${INK};border-radius:8px 8px 0 0;transform-origin:0% 50%"></div>
    </div>
    ${man(p)}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-house",{y:200,opacity:0},{y:0,opacity:1,duration:.6,ease:"power3.out"},.1);
    tl.fromTo("#${p}-door",{scaleX:1},{scaleX:.15,duration:.7,ease:"power2.inOut"},1.6);
    ${manMotion(p, {walkFrom: 0, walkTo: 1.2, talkFrom: 1.2})}`;
  return {id: p, body, js};
}

// A gavel strikes the bench, the table jolts.
function sceneStay() {
  const p = 'stay';
  const cap = captions(p, [
    {k: 'lead', text: "If you're staying put,", at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'a judge can order you out', at: .8, size: 96, gap: 260},
    {k: 'lead', text: 'A Rental Disputes Centre judge decides.', at: 3.0, size: 40, gap: 60},
  ]);
  const body = `${background(p)}
    ${dots(p, 2)}
    ${cap.html}
    <div id="${p}-bench" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 340}px;top:1280px;width:680px;height:200px;background:${DEEP};border-radius:18px;box-shadow:0 14px 0 #4a1a06"></div>
    <div id="${p}-gavel" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 + 40}px;top:880px;width:380px;height:380px;transform-origin:100% 100%">
      <div style="position:absolute;left:120px;top:0;width:90px;height:300px;background:${TAN};border-radius:20px"></div>
      <div style="position:absolute;left:40px;top:-40px;width:250px;height:110px;background:${INK};border-radius:18px"></div>
    </div>`;
  const js = `${cap.js}
    tl.fromTo("#${p}-gavel",{rotation:-70},{rotation:0,duration:.35,ease:"power4.in"},2.2);
    tl.fromTo("#${p}-bench",{y:0},{y:14,duration:.08,yoyo:true,repeat:1,ease:"none"},2.55);
    tl.fromTo("#${p}-gavel",{rotation:0},{rotation:-50,duration:.5,ease:"power2.out"},3.2);`;
  return {id: p, body, js};
}

// Contract card with a NOT REGISTERED stamp.
function sceneReg(p, lines, stamp) {
  const cap = captions(p, lines);
  const stampHtml = stamp
    ? `<div id="${p}-stamp" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:250px;top:1180px;width:580px;height:150px;border:12px solid ${CORAL};border-radius:14px;color:${CORAL};font:900 56px ${SANS};letter-spacing:2px;white-space:nowrap;display:flex;align-items:center;justify-content:center;transform-origin:50% 50%;background:rgba(255,246,230,.92)">NOT REGISTERED</div>`
    : '';
  const body = `${background(p)}
    ${dots(p, 2)}
    ${cap.html}
    <div id="${p}-card" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 280}px;top:960px;width:560px;height:440px;background:${CREAM};border-radius:14px;box-shadow:0 20px 0 ${DEEP};transform-origin:50% 50%">
      <div style="font:italic 700 100px ${SERIF};color:${DEEP};text-align:center;margin-top:60px">Contract</div>
      ${[0, 1, 2].map((i) => `<div style="height:20px;background:#e7c9a0;border-radius:10px;margin:40px 60px 0 60px;width:${i === 2 ? 260 : 440}px"></div>`).join('')}
    </div>
    ${stampHtml}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-card",{x:-500,rotation:-10},{x:0,rotation:0,duration:.7,ease:"back.out(1.4)"},.2);
    ${stamp ? `tl.fromTo("#${p}-stamp",{scale:2.8,opacity:0,rotation:-18},{scale:1,opacity:1,rotation:-10,duration:.3,ease:"back.out(2.2)"},2.0);
    tl.fromTo("#${p}-card",{x:0},{x:12,duration:.05,yoyo:true,repeat:3,ease:"none"},2.3);` : ''}`;
  return {id: p, body, js};
}

// Council building rises, its flag waves.
function sceneCentre() {
  const p = 'centre';
  const cap = captions(p, [
    {k: 'lead', text: 'Rental disputes now go to', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'a centre', at: .5, size: 150, gap: 180},
    {k: 'pill', text: "Dubai's Judicial Council", at: 1.9, size: 48, gap: 110},
  ]);
  const body = `${background(p)}
    ${dots(p, 3)}
    ${cap.html}
    <div id="${p}-bld" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 300}px;top:1000px;width:600px;height:500px;background:${TERRA};border-radius:10px 10px 0 0;box-shadow:0 18px 0 ${DEEP};transform-origin:50% 100%">
      ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => `<div style="position:absolute;left:${60 + c * 125}px;top:${50 + r * 110}px;width:70px;height:60px;background:${CREAM};border-radius:6px;opacity:.85"></div>`).join('')).join('')}
    </div>
    <div id="${p}-pole" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 4}px;top:820px;width:8px;height:200px;background:${INK}"></div>
    <div id="${p}-flag" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 + 4}px;top:820px;width:150px;height:90px;background:${CORAL};border-radius:0 8px 8px 0;transform-origin:0% 50%"></div>`;
  const js = `${cap.js}
    tl.fromTo("#${p}-bld",{scaleY:0},{scaleY:1,duration:1.0,ease:"power3.out"},.3);
    tl.fromTo("#${p}-pole",{scaleY:0},{scaleY:1,duration:.5,ease:"power2.out",transformOrigin:"50% 100%"},1.1);
    tl.fromTo("#${p}-flag",{scaleX:0},{scaleX:1,duration:.4,ease:"back.out(1.6)"},1.5);
    tl.to("#${p}-flag",{skewY:8,duration:.5,yoyo:true,repeat:5,ease:"sine.inOut"},2.0);`;
  return {id: p, body, js};
}

// The clause card and the comment button.
function sceneCta1() {
  const p = 'cta1';
  const cap = captions(p, [
    {k: 'lead', text: 'Read your', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'notice clause', at: .5, size: 130, gap: 220},
    {k: 'lead', text: "Three months' notice, unless otherwise agreed.", at: 2.0, size: 46, gap: 100},
  ]);
  const body = `${background(p)}
    ${dots(p, 3)}
    ${cap.html}
    <div id="${p}-clause" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 280}px;top:720px;width:560px;height:400px;background:${CREAM};border-radius:14px;box-shadow:0 20px 0 ${DEEP};display:flex;align-items:center;justify-content:center;font:italic 700 96px ${SERIF};color:${DEEP}">Clause</div>
    ${man(p)}`;
  const js = `${cap.js}
    tl.fromTo("#${p}-clause",{y:-420,rotation:-8,opacity:0},{y:0,rotation:0,opacity:1,duration:.7,ease:"bounce.out"},.2);
    ${manMotion(p, {talkFrom: 0})}`;
  return {id: p, body, js};
}

// The comment call to action, with the disclaimer.
function sceneCta2() {
  const p = 'cta2';
  const cap = captions(p, [
    {k: 'pill', text: 'Comment “RENT”', at: .2, size: 64, gap: 150},
    {k: 'lead', text: 'for the one-page breakdown', at: 1.0, size: 48, gap: 100},
  ]);
  const body = `${background(p)}
    ${dots(p, 3)}
    ${cap.html}
    <div id="${p}-rent" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:${W / 2 - 320}px;top:1000px;width:640px;height:360px;background:${AMBER};border-radius:24px;box-shadow:0 20px 0 ${DEEP};display:flex;align-items:center;justify-content:center;font:900 150px ${SANS};color:${INK};letter-spacing:8px">RENT</div>
    <div id="${p}-disc" class="clip" data-start="0" data-duration="${SCENE_DUR[p]}" style="position:absolute;left:80px;right:80px;bottom:160px;text-align:center;font:700 34px ${SANS};color:${INK};opacity:.9">General information, not legal advice. Check the decree text.</div>`;
  const js = `${cap.js}
    tl.fromTo("#${p}-rent",{scale:.5,opacity:0},{scale:1,opacity:1,duration:.6,ease:"back.out(2)"},.5);
    tl.to("#${p}-rent",{scale:1.04,duration:.4,yoyo:true,repeat:3,ease:"sine.inOut"},1.4);
    tl.fromTo("#${p}-disc",{opacity:0},{opacity:.9,duration:.6,ease:"power1.out"},0.6);`;
  return {id: p, body, js};
}

const BUILD = {
  hook: sceneHook,
  decree: sceneDecree,
  headlines: sceneHeadlines,
  half: sceneHalf,
  notice: sceneNotice,
  old: sceneOld,
  new: sceneNew,
  evict: sceneEvict,
  stay: sceneStay,
  reg1: () => sceneReg('reg1', [
    {k: 'lead', text: 'Every tenancy contract', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'must be registered', at: .5, size: 120, gap: 200},
    {k: 'lead', text: 'with the Dubai Land Department', at: 2.2, size: 46, gap: 80},
  ], false),
  reg2: () => sceneReg('reg2', [
    {k: 'lead', text: 'Register', at: .2, size: 64, gap: 90},
    {k: 'accent', text: 'within 3 months', at: .5, size: 130, gap: 200},
    {k: 'lead', text: 'or you can lose the right to make payment claims.', at: 1.3, size: 46, gap: 100},
  ], true),
  centre: sceneCentre,
  cta1: sceneCta1,
  cta2: sceneCta2,
};

// ---------- write files ----------

mkdirSync(join(ROOT, 'compositions'), {recursive: true});
let start = 0;
const hosts = [];
const audios = [];
const scenesOut = [];
for (const s of SCENES) {
  const scene = BUILD[s.id]();
  scenesOut.push(scene);
  writeFileSync(join(ROOT, 'compositions', `${s.id}.html`), sceneFile(s.id, scene.body, scene.js));
  hosts.push(
    `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${f(start)}" data-duration="${f(s.sec)}" data-track-index="1" data-width="${W}" data-height="${H}" class="clip"></div>`,
  );
  audios.push(
    `      <audio id="vo-${s.id}" src="assets/vo/${s.id}.mp3" data-start="${f(start + 0.1)}" data-duration="${f(VO_LEN[s.id])}" data-volume="1"></audio>`,
  );
  start += s.sec;
}

const index = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="assets/gsap.min.js"></script>
    <style>
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #f5a548; }
      #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${f(TOTAL)}" data-width="${W}" data-height="${H}">
${hosts.join('\n')}
${audios.join('\n')}
      <audio id="music" src="assets/music.m4a" data-start="0" data-duration="${f(TOTAL)}" data-volume="0.22"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
writeFileSync(join(ROOT, 'index.html'), index);
console.log('scenes', SCENES.length, 'total seconds', TOTAL);
