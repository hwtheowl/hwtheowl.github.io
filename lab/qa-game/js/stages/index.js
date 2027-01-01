import compare from './compare.js';
import calc from './calc.js';
import play1 from './play1.js';
import play2 from './play2.js';

// Stage ids and bug letters are saved in players' browsers: never reuse or renumber them.
export const STAGES = [...compare, ...calc, ...play1, ...play2].sort((a, b) => a.id.localeCompare(b.id));
export const BUG_IDS = new Set(STAGES.flatMap((s) => Object.keys(s.bugs).map((k) => s.id + k)));
export const stageById = (id) => STAGES.find((s) => s.id === id);
