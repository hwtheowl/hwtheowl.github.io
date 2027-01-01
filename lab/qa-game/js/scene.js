// Runs one stage: state, recent actions, symptom marks and a pausable clock.
//
// How a report is judged:
// - Result areas come from `stage.live(state)`, recomputed after every change, so a symptom that is
//   gone stops being an answer and one that stays keeps being an answer.
// - The input that caused a live symptom (`hit`) is an answer on its button as long as it is live.
//   A bug can occur several times. A stage where the occurrences can end one by one keeps the cause
//   returned by `hit` next to what it broke and lists it in `live`, so the others stay and an undo
//   brings it back. Without that, a cause lives as long as its bug does.
//   A symptom that only ran out of time leaves the button an answer until the next visible change:
//   the player undid nothing (`lapsed`). The result area itself is normal again, so it is not.
// - The recent-input entry that caused it stays an answer even after the symptom is gone. So does the
//   entry of an input that set the bug up (`hit` names it): a tester cannot tell which of them is broken.
// - An entry is one input, so it stands for one bug: the latest it caused, or the one it was
//   already scored for (`claim`).
// - An input that changes nothing on screen changes no verdict either (`held`). Stages only keep their
//   state right; what it says counts from the next visible change on. So choosing the very value a bug
//   had produced must clear the symptom in the state, even though nothing moves.
// No DOM access here, so every stage can be tested in Node.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAX_LOG = 4;

export class Scene {
  constructor(stage, bugs = [], seed = 1) {
    this.stage = stage;
    this.seed = seed;
    this.b = Object.fromEntries(['A', 'B', 'C', 'D'].map((k) => [k, bugs.includes(k)]));
    this.reset();
  }

  // Same seed on purpose: a reset must not reshuffle the scene.
  reset() {
    this.random = seededRandom(this.seed);
    this.entries = [];
    this.marks = new Map(); // target -> the one bug it points at
    this.causes = []; // occurrences: { bug, targets, at }, most recent last
    this.count = 0;
    this.order = []; // bugs by latest occurrence
    this.held = null; // { view, live } while inputs changed nothing
    this.lapsed = []; // causes whose symptom ended by time alone
    this.timers = [];
    this.now = 0;
    this.cur = null;
    this.msg = '';
    this.s = this.stage.init(this);
    this.sync();
  }

  act(name, value) {
    const fn = this.stage.act[name];
    if (!fn) return;
    this.cur = null;
    this.msg = '';
    this.input = value === undefined ? name : `${name}-${value}`;
    const before = { view: this.view(), live: this.live(), count: this.count };
    fn(this.s, value, this);
    this.cur = null;
    this.update(before);
  }

  view() { return this.stage.view(this.s, this); }

  // ----- API used by stages -----

  // Record an input. Equal consecutive inputs are merged for display.
  log(label) {
    this.cur = { label, bugs: [], target: this.input, idle: false, claimed: false };
    this.entries.unshift(this.cur);
    return this.cur;
  }

  // The current input caused the bug. Name other inputs only when they directly set it up (a chosen tool,
  // a switch, the reset that did not hold). Needing an input at all (a coin, a start) is not enough.
  hit(bug, ...setup) { return this.blame(this.cur, bug, ...setup); }

  // Returns the occurrence. Without an entry only the named buttons are blamed.
  blame(entry, bug, ...setup) {
    this.order = [bug, ...this.order.filter((k) => k !== bug)];
    const cause = { bug, targets: [entry?.target, ...setup].filter(Boolean), at: (this.count += 1) };
    this.causes.push(cause);
    if (entry && !entry.claimed) entry.bugs = [bug];
    for (const t of setup) {
      // The latest such entry, with equal ones right before it: choosing red twice in a row is one choice.
      let i = this.entries.findIndex((e) => e.target === t && !e.idle);
      const label = this.entries[i]?.label;
      for (; i >= 0 && this.entries[i]?.target === t && this.entries[i].label === label; i += 1) {
        const by = this.entries[i];
        if (!by.idle && !by.claimed && !by.bugs.length) by.bugs = [bug];
      }
    }
    return cause;
  }

  // The previous occurrence was overwritten, so its buttons no longer explain what is on screen.
  clear(...bugs) {
    this.causes = this.causes.filter((c) => !bugs.includes(c.bug));
  }

  live() { return this.held?.live ?? this.stage.live(this.s, this); }

  update(before, timed = false) {
    this.held = this.count === before.count && this.view() === before.view ? before : null;
    if (this.held) return;
    if (!timed) this.lapsed = [];
    this.sync(timed);
  }

  // What `live` lists right now: { bug: [targets and causes] }.
  present() {
    const out = {};
    for (const [k, items] of Object.entries(this.live())) {
      const list = this.b[k] && items ? [...new Set(items.filter(Boolean))] : [];
      if (list.length) out[k] = list;
    }
    return out;
  }

  // Visible symptoms right now: { bug: [targets] }.
  symptoms() {
    return Object.fromEntries(Object.entries(this.present()).map(([k, list]) => [k, list.filter((t) => typeof t === 'string')]));
  }

  // One target never points at two bugs: the latest occurrence wins, and results win over buttons.
  sync(timed = false) {
    const live = this.present();
    if (timed) this.lapsed.push(...this.causes.filter((c) => !live[c.bug]));
    this.clear(...Object.keys(this.b).filter((k) => !live[k]));
    this.marks = new Map();
    for (const k of [...this.order, ...Object.keys(live).filter((b) => !this.order.includes(b))]) {
      for (const t of live[k] || []) if (typeof t === 'string' && !this.marks.has(t)) this.marks.set(t, [k]);
    }
    const causes = Object.entries(live).flatMap(([k, list]) => {
      const own = list.filter((t) => typeof t !== 'string');
      return own.length ? own : this.causes.filter((c) => c.bug === k);
    });
    const byTime = (list) => list.sort((a, b) => b.at - a.at);
    for (const c of [...byTime(causes), ...byTime(this.lapsed)]) {
      for (const t of c.targets) if (!this.marks.has(t)) this.marks.set(t, [c.bug]);
    }
  }

  say(text) { this.msg = text; }

  // The current input did nothing, as it should. The entry says so, because an equal label may stand
  // right next to it for an input that did cause a bug. Never use it where a bug is the reason.
  idle() { if (this.cur) this.cur.idle = true; }

  refuse(text) { this.say(text); this.idle(); }

  after(ms, fn) {
    const timer = { at: this.now + ms, fn, cur: this.cur };
    this.timers.push(timer);
    return timer;
  }

  cancel(timer) { this.timers = this.timers.filter((t) => t !== timer); }

  // ----- used by the app -----

  // Advance the scene clock. Returns true when something happened.
  advance(ms) {
    const end = this.now + ms;
    let fired = false;
    for (;;) {
      const next = this.timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      this.cancel(next);
      this.now = next.at;
      this.cur = next.cur;
      const { held, count } = this;
      next.fn();
      this.cur = null;
      if (held) this.update({ ...held, count }, true); else this.sync(true);
      fired = true;
    }
    this.now = end;
    return fired;
  }

  // A report through this entry scored. A timer may still link a later bug to the same input (08CD),
  // but one entry must not score twice.
  claim(log) { for (const e of this.groups()[log].entries) e.claimed = true; }

  // Latest groups, newest first. Inputs merge only when label and outcome are equal.
  groups() {
    const out = [];
    for (const e of this.entries) {
      const top = out[out.length - 1];
      if (top && top.label === e.label && top.idle === e.idle && top.bugs.join() === e.bugs.join()) { top.count += 1; top.entries.push(e); }
      else if (out.length === MAX_LOG) break;
      else out.push({ label: e.label, idle: e.idle, bugs: e.bugs, count: 1, entries: [e] });
    }
    return out;
  }

  // Bugs that a selection points at. Only the selected element counts, not the area around it.
  candidates({ target = null, log = null }) {
    if (log !== null) return this.groups()[log]?.bugs ?? [];
    return this.marks.get(target) ?? [];
  }
}
