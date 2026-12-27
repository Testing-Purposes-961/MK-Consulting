// One table drives both the MP4 composition and the interactive web player.
// Each section is a short shot (3–6 s) with one narration clip (public/audio/<id>.mp3).
// Timings are set from the narration clip lengths plus a short pad.

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;

export type SectionId =
  | 'hook'
  | 'decree'
  | 'headlines'
  | 'half'
  | 'notice'
  | 'old'
  | 'new'
  | 'evict'
  | 'stay'
  | 'reg1'
  | 'reg2'
  | 'centre'
  | 'cta1'
  | 'cta2';

export type PropId =
  | 'calendar'
  | 'calendar3'
  | 'decree'
  | 'news'
  | 'scale'
  | 'pillars'
  | 'stack'
  | 'house'
  | 'gavel'
  | 'contract'
  | 'council'
  | 'clause'
  | 'rent';

export type Section = {
  sec: number; // length in seconds
  chapter: number; // progress dot 0–3
  prop: PropId;
  walkIn?: boolean; // the character walks in through the door
  stamp?: boolean; // contract prop shows the NOT REGISTERED stamp
};

export const SECTIONS: Record<SectionId, Section> = {
  hook: {sec: 6, chapter: 0, prop: 'calendar', walkIn: true},
  decree: {sec: 5.5, chapter: 0, prop: 'decree'},
  headlines: {sec: 3.5, chapter: 0, prop: 'news'},
  half: {sec: 5, chapter: 1, prop: 'scale'},
  notice: {sec: 4, chapter: 1, prop: 'pillars'},
  old: {sec: 5.5, chapter: 1, prop: 'stack'},
  new: {sec: 3, chapter: 1, prop: 'calendar3'},
  evict: {sec: 3, chapter: 2, prop: 'house'},
  stay: {sec: 5, chapter: 2, prop: 'gavel'},
  reg1: {sec: 5, chapter: 2, prop: 'contract'},
  reg2: {sec: 5, chapter: 2, prop: 'contract', stamp: true},
  centre: {sec: 5, chapter: 3, prop: 'council'},
  cta1: {sec: 5.5, chapter: 3, prop: 'clause'},
  cta2: {sec: 3.5, chapter: 3, prop: 'rent'},
};

// Shared opening: hook, decree, headlines. The web player stops after these and asks the viewer.
export const INTRO: SectionId[] = ['hook', 'decree', 'headlines'];

// Branches after the question. Both start with the half-story, notice period and old/new rule.
export const LANDLORD_PATH: SectionId[] = ['half', 'notice', 'old', 'new', 'reg1', 'reg2', 'centre', 'cta1', 'cta2'];
export const TENANT_PATH: SectionId[] = [
  'half',
  'notice',
  'old',
  'new',
  'evict',
  'stay',
  'reg1',
  'reg2',
  'centre',
  'cta1',
  'cta2',
];

// The MP4 has no question, so it plays the full tenant path (a superset of the landlord path).
export const LINEAR: SectionId[] = [...INTRO, ...TENANT_PATH];

export const framesOf = (id: SectionId) => Math.round(SECTIONS[id].sec * FPS);

export const LINEAR_FRAMES = LINEAR.reduce((sum, id) => sum + framesOf(id), 0);

export const MAX_SECTION_FRAMES = Math.max(...(Object.keys(SECTIONS) as SectionId[]).map(framesOf));

export const DISCLAIMER = 'General information, not legal advice. Check the decree text.';
