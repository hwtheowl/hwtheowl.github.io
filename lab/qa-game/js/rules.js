// Question picking and scoring. Pure functions over a plain `run` object.
export const ROUNDS = 10;
export const DIFFS = {
  easy: { name: 'EASY', desc: '힌트 있음 · 버그 1~2개 · 기회 5번', tries: 5, cols: 'AB', counts: [1, 2] },
  normal: { name: 'NORMAL', desc: '힌트 없음 · 버그 1~2개 · 기회 5번', tries: 5, cols: 'ABC', counts: [1, 2] },
  hard: { name: 'HARD', desc: '버그 2~3개 · 기회 3번 · 멀쩡한 화면도 나와요', tries: 3, cols: 'ABCD', counts: [2, 3], clean: 0.5 },
};

const pick = (list, random) => list[Math.floor(random() * list.length)];

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function combosFor(stage, diff, count) {
  const { cols } = DIFFS[diff];
  const all = [...'ABCD', ...stage.combos];
  return all.filter((c) => c.length === count && [...c].every((k) => cols.includes(k)));
}

export function pickBugs(stage, diff, found, random) {
  for (const count of shuffle(DIFFS[diff].counts, random)) {
    const combos = combosFor(stage, diff, count);
    if (!combos.length) continue;
    // Undiscovered bugs make a combination a little more likely.
    const weights = combos.map((c) => 1 + [...c].filter((k) => !found.has(stage.id + k)).length);
    let r = random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < combos.length; i++) {
      r -= weights[i];
      if (r < 0) return [...combos[i]];
    }
    return [...combos[combos.length - 1]];
  }
  throw new Error(`no combination for stage ${stage.id}`);
}

const threeInRow = (list) => list.some((s, i) => i > 1 && s.type === list[i - 1].type && s.type === list[i - 2].type);

export function pickStages(stages, random, firstId = null) {
  const first = stages.filter((s) => s.id === firstId);
  const rest = stages.filter((s) => s.id !== firstId);
  const size = Math.min(ROUNDS, stages.length);
  let list;
  for (let i = 0; i < 1000; i++) {
    list = [...first, ...shuffle(rest, random)].slice(0, size);
    if (!threeInRow(list)) break;
  }
  return list;
}

export function createRun(stages, diff, found, { random = Math.random, firstId = null } = {}) {
  const items = pickStages(stages, random, firstId).map((stage) => ({ stage, bugs: pickBugs(stage, diff, found, random) }));
  const { clean } = DIFFS[diff];
  if (clean && random() < clean) pick(items.slice(1), random).bugs = [];
  return makeRun(diff, items);
}

export function makeRun(diff, items) {
  return {
    diff,
    items: items.map((it) => ({ ...it, seed: 1 + Math.floor(Math.random() * 1e9), found: [], wrong: 0, hitPoints: 0, ms: 0, result: null })),
    index: 0, score: 0, combo: 0, maxCombo: 0, newIds: [],
  };
}

export const current = (run) => run.items[run.index];

// Chances left on the current stage. Every wrong report uses one up; nothing gives one back.
export const triesLeft = (run) => DIFFS[run.diff].tries - current(run).wrong;

function gain(run) {
  const points = 100 + Math.min(run.combo, 3) * 10;
  run.combo += 1;
  run.maxCombo = Math.max(run.maxCombo, run.combo);
  run.score += points;
  return points;
}

// Judge one report. `candidates` are the bugs the selection points at.
export function judge(run, candidates) {
  const it = current(run);
  const fresh = candidates.find((k) => !it.found.includes(k));
  if (fresh) {
    it.found.push(fresh);
    const points = gain(run);
    it.hitPoints += points;
    return { kind: 'correct', bug: fresh, points };
  }
  if (candidates.length) return { kind: 'dup', bug: candidates[0], points: 0 };
  it.wrong += 1;
  run.combo = 0;
  return { kind: 'wrong', points: 0 };
}

// Close the current stage. Safe to call twice: points are added once.
export function finishStage(run) {
  const it = current(run);
  if (it.result) return it.result;
  const clean = it.bugs.length === 0;
  const missed = it.bugs.filter((k) => !it.found.includes(k));
  const perfect = missed.length === 0 && it.wrong === 0;
  let cleanPoints = 0;
  let timePoints = 0;
  if (clean && perfect) cleanPoints = gain(run);
  if (!clean && perfect) timePoints = it.ms <= 30000 ? 20 : it.ms <= 60000 ? 10 : 0;
  if (missed.length) run.combo = 0;
  run.score += timePoints;
  it.result = { clean, missed, perfect, cleanPoints, timePoints, hitPoints: it.hitPoints, wrong: it.wrong, total: cleanPoints + timePoints + it.hitPoints };
  return it.result;
}

export function summary(run) {
  return {
    score: run.score,
    found: run.items.reduce((n, it) => n + it.found.length, 0),
    total: run.items.reduce((n, it) => n + it.bugs.length, 0),
    perfect: run.items.filter((it) => it.result?.perfect).length,
    maxCombo: run.maxCombo,
    fresh: run.newIds.length,
  };
}
