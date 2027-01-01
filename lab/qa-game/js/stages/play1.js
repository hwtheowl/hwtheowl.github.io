// Hands-on stages, part 1.
import { btn, out, kv, row, bug } from './kit.js';

const DOOR = ['닫힘', '열림', '활짝 열림'];
const floorKey = (s, n) => btn('floor', n, `<span class="dot" aria-hidden="true"></span>${n}`, { cls: `key${n < 3 ? ' key--wide' : ''}${s.lit[n] ? ' is-lit' : ''}`, on: !!s.lit[n], aria: `${n}층` });

const elevator = {
  id: '07', name: '엘리베이터', icon: '🛗', type: '조작', rule: '누른 층에 불, 다시 누르면 취소', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('옆 층 손님', '3층을 눌렀는데 4층에 불이 켜졌어요.', '누른 층에 불이 켜져요.', '3층 사는데 4층 분들과 친해졌어요.', '3층을 눌러 보세요.'),
    B: bug('열린 결말', '닫힘을 눌렀는데 문이 더 열렸어요.', '닫힘을 누르면 문이 닫혀요.', '닫힘을 누를수록 바깥이 잘 보여요.', '닫힘 버튼을 눌러 보세요.'),
    C: bug('끈질긴 예약', '2층을 다시 눌러도 불이 꺼지지 않아요.', '다시 누르면 예약이 취소돼요.', '2층에 안 내린다니까요. 세 번 말했어요.'),
    D: bug('목적지 실종', '1층과 5층 중 하나를 취소하면 나머지도 꺼져요.', '취소한 층만 꺼져요.', '한 층 취소했더니 저만 엘리베이터에 남았어요.'),
  },
  init: () => ({ lit: {}, door: 0, next: false, wider: false, stuck: false, dropped: null }),
  live: (s) => ({
    A: s.next && ['floor-4'],
    B: s.wider && ['door'],
    C: s.stuck && ['floor-2'],
    D: s.dropped && !s.lit[s.dropped] && [`floor-${s.dropped}`],
  }),
  view: (s) => `
    <div class="led">
      <div class="led-floor"><span class="arr" aria-hidden="true">▲</span><span class="num">1F</span></div>
      ${out('door', `<span class="doorpic d${s.door}" aria-hidden="true"><i></i><i></i></span><b>문 ${DOOR[s.door]}</b>`, 'doorout')}
    </div>
    <div class="hint">↺ 다시 누르면 취소</div>
    <div class="keys" role="group" aria-label="층 버튼">${[5, 4, 3, 2, 1].map((n) => floorKey(s, n)).join('')}</div>
    <div class="door-row">${btn('door', 'open', '◀▶ 열림', { cls: 'doorkey' })}${btn('door', 'close', '▶◀ 닫힘', { cls: 'doorkey' })}</div>`,
  act: {
    floor(s, v, x) {
      if (x.b.A && v === '3') {
        x.log('3층 누름');
        s.lit[4] = true;
        s.next = true;
        x.hit('A');
        return;
      }
      if (!s.lit[v]) {
        x.log(`${v}층 누름`);
        s.lit[v] = true;
        if (s.dropped === Number(v)) s.dropped = null; // lit again, so a later cancel is a normal one
        return;
      }
      x.log(`${v}층 다시 누름`);
      if (x.b.C && v === '2') { s.stuck = true; x.hit('C'); return; }
      s.lit[v] = false;
      if (v === '4') s.next = false;
      const other = { 1: 5, 5: 1 }[v];
      if (x.b.D && other && s.lit[other]) { s.lit[other] = false; s.dropped = other; x.hit('D'); }
    },
    door(s, v, x) {
      x.log(v === 'open' ? '열림 누름' : '닫힘 누름');
      if (v === 'open' && s.door === 1) x.idle();
      s.wider = false;
      if (v === 'open') { s.door = 1; return; }
      if (x.b.B) { s.door = Math.min(2, s.door + 1); s.wider = true; x.hit('B'); } else s.door = 0;
    },
  },
};


const COLOR = { red: '빨강', blue: '파랑', eraser: '지우개' };
const canvas = {
  id: '06', name: '그림판', icon: '🎨', type: '조작', rule: '고른 색으로 누른 칸만 칠하고, 되돌리기는 한 번씩', needsAction: true,
  combos: ['AB', 'BC', 'BD', 'CD'],
  bugs: {
    A: bug('딴색 붓', '빨강을 골랐는데 초록으로 칠해져요.', '고른 색으로 칠해져요.', '사과를 그렸는데 다들 피망이냐고 물어요.', '빨강으로 칸을 칠해 보세요.'),
    B: bug('먹물 지우개', '지웠는데 칸이 검게 변해요.', '지우면 빈칸이 돼요.', '실수를 지웠더니 더 큰 실수가 됐어요.', '칠한 칸을 지우개로 지워 보세요.'),
    C: bug('옆집 페인트', '파랑으로 한 칸을 칠하면 오른쪽 칸도 칠해져요.', '누른 칸만 칠해져요.', '제 벽만 칠했는데 옆집에서 고맙대요.'),
    D: bug('시간 역행', '되돌리기를 한 번 눌렀는데 두 칸이 사라져요.', '마지막으로 한 일만 되돌려요.', '한 번만 되돌렸는데 어제로 왔어요.'),
  },
  init: () => ({ tool: 'red', cells: Array.from({ length: 16 }, () => ({})), past: [], gone: null }),
  live(s) {
    // Every wrong cell carries its own cause, so painting over one or undoing that is judged cell by cell.
    const cells = (k) => s.cells.flatMap((c, i) => (c.bug === k ? [`cell-${i}`, c.by] : []));
    // D: a cell shows the second undo until something else happens to it. One that is back to an older
    // bug shows that bug instead.
    const g = s.gone;
    const left = (i) => s.cells[i] === g.cells[i];
    return {
      A: cells('A'),
      B: cells('B'),
      C: cells('C'),
      D: g && g.extra.some(left) && ['undo', ...g.changed.filter((i) => left(i) && !s.cells[i].bug).map((i) => `cell-${i}`)],
    };
  },
  view: (s) => `
    <div class="canvas">${s.cells.map((c, i) => btn('cell', i, '', { cls: `px ${c.c || ''}`, aria: `${Math.floor(i / 4) + 1}줄 ${(i % 4) + 1}칸 ${{ red: '빨강', blue: '파랑', green: '초록', black: '검정' }[c.c] || '빈칸'}` })).join('')}</div>
    ${row(...Object.entries(COLOR).map(([k, v]) => btn('tool', k, `<i class="ink ${k}" aria-hidden="true"></i>${v}`, { cls: 'sm', on: s.tool === k })))}
    ${btn('undo', null, '↶ 되돌리기', { cls: 'wide' })}`,
  act: {
    tool(s, v, x) { s.tool = v; x.log(`${COLOR[v]} 고름`); },
    cell(s, v, x) {
      const i = Number(v);
      const erase = s.tool === 'eraser';
      x.log(erase ? `${i + 1}번 칸 지우기` : `${i + 1}번 칸 ${COLOR[s.tool]}`);
      if (erase && !s.cells[i].c) { x.refuse('이미 빈칸이에요.'); return; }
      s.past.push({ cells: s.cells, i, paint: !erase });
      s.cells = [...s.cells];
      const wrong = (at, c, bug) => { s.cells[at] = { c, bug, by: x.hit(bug, `tool-${s.tool}`) }; };
      if (erase) { if (x.b.B) wrong(i, 'black', 'B'); else s.cells[i] = {}; return; }
      if (x.b.A && s.tool === 'red') { wrong(i, 'green', 'A'); return; }
      // What the player painted is right, even where the same colour had spilled before.
      if (s.cells[i].c !== s.tool || s.cells[i].bug) s.cells[i] = { c: s.tool };
      if (x.b.C && s.tool === 'blue' && i % 4 < 3 && s.cells[i + 1].c !== 'blue') wrong(i + 1, 'blue', 'C');
    },
    undo(s, _, x) {
      x.log('되돌리기');
      const last = s.past.pop();
      if (!last) { x.refuse('되돌릴 것이 없어요.'); return; }
      const prev = s.past[s.past.length - 1];
      const twice = x.b.D && last.paint && prev?.paint && last.cells[prev.i].c !== prev.cells[prev.i].c && prev.i !== last.i;
      const from = s.cells;
      const differs = (a, b) => a.flatMap((c, i) => (c.c === b[i].c ? [] : [i]));
      s.cells = (twice ? s.past.pop() : last).cells;
      if (!twice) return;
      // `extra` differs from a single undo. The player sees all of `changed` move at once.
      const extra = differs(last.cells, s.cells);
      s.gone = { cells: s.cells, extra, changed: [...new Set([...extra, ...differs(from, s.cells)])] };
      x.hit('D');
    },
  },
};

const MAX_TIME = 99;
const timer = {
  id: '08', name: '타이머', icon: '⏱️', type: '조작', rule: '5초에서 0초까지 세고 멈춰요. 초기화하면 다시 5초', needsAction: true,
  combos: ['AC', 'CD'],
  bugs: {
    A: bug('시간 부자', '+1초를 눌렀는데 10초가 늘어요.', '+1초는 1초만 늘어요.', '컵라면 타이머가 이제 죽을 끓이래요.', '+1초 버튼을 눌러 보세요.'),
    B: bug('잠깐만요', '일시정지했는데 숫자가 계속 줄어요.', '일시정지하면 숫자가 멈춰요.', '시간을 멈췄는데 저만 멈췄어요.', '시작한 뒤 일시정지를 누르고 잠깐 지켜보세요.'),
    C: bug('끝없는 0초', '0초가 지나도 음수로 계속 세요.', '0초가 되면 멈춰요.', '계란이 −3초 만에 익었어요. 미래의 맛이에요.'),
    D: bug('되살아난 시간', '초기화하고 시작했는데 아까 남은 시간부터 세요.', '초기화하면 5초부터 다시 세요.', '초기화했는데 타이머가 뒤끝이 있네요.'),
  },
  init: () => ({ t: 5, mode: 'idle', jump: '', saved: null, tick: null, extra: false, slid: false, revived: false }),
  live: (s) => ({
    A: s.extra && s.t > 0 && ['time'],
    B: s.slid && ['time', 'mode'],
    C: s.t < 0 ? ['time', 'mode'] : s.t === 0 && s.mode === 'run' && ['mode'], // still counting at zero
    D: s.revived && s.t > 0 && ['time'],
  }),
  view: (s) => `
    <div class="clock">${out('time', `<b>${s.t < 0 ? `−${-s.t}` : s.t}</b><span>초</span>`, 'bigtime')}${out('mode', { idle: '대기 중', run: '세는 중', pause: '일시정지', end: '⏰ 끝!' }[s.mode], 'modebar')}<p class="memo">${s.jump || '직전 변화가 여기에 나와요'}</p></div>
    ${row(btn('start', null, '시작', { cls: 'main' }), btn('pause', null, '일시정지'))}
    ${row(btn('plus', null, '+1초'), btn('reset', null, '초기화'))}`,
  act: {
    start(s, _, x) {
      x.log('시작');
      if (s.mode === 'run') { x.refuse('이미 세는 중이에요.'); return; }
      if (s.mode === 'end' || (s.mode === 'pause' && s.t <= 0)) { x.refuse('초기화한 다음 시작해 주세요.'); return; }
      if (x.b.D && s.saved) { s.jump = `직전 ${s.t}초 → ${s.saved}초`; s.t = s.saved; s.revived = true; x.hit('D', 'reset'); }
      s.saved = null;
      s.slid = false;
      s.mode = 'run';
      startTick(s, x);
    },
    pause(s, _, x) {
      x.log('일시정지');
      if (s.mode !== 'run') { x.refuse('세는 중일 때만 멈출 수 있어요.'); return; }
      s.mode = 'pause';
      if (x.b.B) startTick(s, x); else x.cancel(s.tick);
    },
    plus(s, _, x) {
      x.log('+1초');
      if (s.mode === 'end' || s.t < 0) { x.refuse('초기화한 다음 눌러 주세요.'); return; }
      if (s.t === MAX_TIME) { x.refuse(`${MAX_TIME}초까지만 늘릴 수 있어요.`); return; }
      const before = s.t;
      s.t = Math.min(MAX_TIME, s.t + (x.b.A ? 10 : 1));
      s.jump = `직전 ${before}초 → ${s.t}초`;
      s.saved = null;
      if (s.t - before > 1) { s.extra = true; x.hit('A'); }
    },
    reset(s, _, x) {
      x.log('초기화');
      x.cancel(s.tick);
      if (s.t >= 1 && s.t <= 4) s.saved = s.t;
      if (s.t <= 0) s.saved = null;
      s.jump = `직전 ${s.t < 0 ? `−${-s.t}` : s.t}초 → 5초`;
      Object.assign(s, { t: 5, mode: 'idle', extra: false, slid: false, revived: false });
    },
  },
};
function startTick(s, x) {
  x.cancel(s.tick);
  s.tick = x.after(1000, () => {
    s.t -= 1;
    if (s.mode === 'pause') { s.slid = true; x.hit('B'); }
    if (x.b.C && s.mode === 'run' && s.t <= 0) x.hit('C');
    const stop = x.b.C && s.mode === 'run' ? s.t <= -9 : s.t <= 0;
    if (stop) s.mode = 'end'; else startTick(s, x);
  });
}

const FRUIT = ['🍎', '🍌', '🍇'];
const NAME = { '🍎': '사과', '🍌': '바나나', '🍇': '포도' };
const cards = {
  id: '10', name: '카드 짝 맞추기', icon: '🃏', type: '조작', rule: '누른 카드가 열리고, 같은 그림 두 장만 짝이에요', needsAction: true,
  combos: ['AB', 'AC', 'AD', 'BC', 'BD'],
  bugs: {
    A: bug('억지 인연', '다른 그림인데 짝으로 맞춰져요.', '같은 그림일 때만 짝이 돼요.', '사과랑 바나나가 결혼했대요. 축의금 냈어요.', '서로 다른 그림 두 장을 골라 보세요.'),
    B: bug('수줍은 카드', '왼쪽 위 카드를 눌렀는데 옆 카드가 열려요.', '누른 카드가 열려요.', '불렀는데 옆 사람이 대답했어요.', '새로 짝을 고를 때 왼쪽 위 카드부터 눌러 보세요.'),
    C: bug('두 장의 값', '한 쌍을 맞췄는데 두 쌍으로 세요.', '한 쌍을 맞추면 하나만 늘어요.', '한 번 맞추고 이미 이겼습니다. 천재인가요?'),
    D: bug('혼자 남은 친구', '맞춘 카드 한 장이 다시 엎어져요.', '맞춘 카드는 둘 다 열려 있어요.', '짝을 찾았는데 얼굴을 안 보여 줘요.'),
  },
  init(x) {
    const deck = [...FRUIT, ...FRUIT];
    for (let i = 5; i > 0; i--) { const j = Math.floor(x.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return { deck, ready: false, up: [], done: [], hidden: [], count: 0, first: null, odd: false, lastTwo: '', verdict: '', wrong: null, forced: [], doubled: false, lonely: [] };
  },
  // `wrong` is the bug behind the verdict of the last two cards.
  live: (s) => ({
    A: s.forced.length > 0 && [...s.forced, s.wrong === 'A' && 'match'],
    B: s.odd && ['card-1'],
    C: s.doubled && ['count', s.wrong === 'C' && 'match'],
    D: s.lonely.length > 0 && [...s.lonely, s.wrong === 'D' && 'match'],
  }),
  view: (s) => `
    ${row(kv('count', '맞춘 짝', `${s.count} / 3`), out('match', `<span>마지막 두 장</span><b>${s.lastTwo || '–'} ${s.verdict}</b>`, 'slot'))}
    <div class="cards">${s.deck.map((f, i) => {
    const open = !s.ready || ((s.up.includes(i) || s.done.includes(i)) && !s.hidden.includes(i));
    return btn('card', i, `<span class="big" aria-hidden="true">${open ? f : '?'}</span>${s.done.includes(i) ? '<small>✓ 맞춤</small>' : ''}`, { cls: `tall card${open ? '' : ' back'}${s.done.includes(i) ? ' done' : ''}`, aria: `${i + 1}번 카드 ${open ? NAME[f] : '뒷면'}${s.done.includes(i) ? ' 맞춤' : ''}` });
  }).join('')}</div>
    ${s.ready ? '<p class="memo">두 장을 골라 주세요. 틀려도 감점은 없어요.</p>' : '<button type="button" class="b wide main" data-a="ready">외웠어요!</button>'}`,
  act: {
    ready(s) { s.ready = true; },
    card(s, v, x) {
      let i = Number(v);
      if (!s.ready) { x.refuse('다 외웠으면 ‘외웠어요!’를 눌러 주세요.'); return; }
      if (s.done.includes(i) || i === s.first) { x.log(`${i + 1}번 카드`); x.refuse('이미 열린 카드예요.'); return; }
      x.log(`${i + 1}번 카드`);
      const closed = (k) => !s.done.includes(k);
      if (s.first === null) {
        s.up = [];
        s.verdict = '';
        s.lastTwo = '';
        s.odd = false;
        s.wrong = null;
        if (x.b.B && i === 0 && closed(1)) { i = 1; s.odd = true; x.hit('B'); }
        s.first = i;
        s.up = [i];
        return;
      }
      const a = s.first;
      s.first = null;
      s.up = [a, i];
      const same = s.deck[a] === s.deck[i];
      const forced = !same && x.b.A && !s.odd;
      s.lastTwo = `${s.deck[a]} ${s.deck[i]}`;
      s.verdict = same || forced ? '일치!' : '다름';
      if (!same && !forced) return;
      s.done = [...s.done, a, i];
      s.count += 1;
      const both = [`card-${a}`, `card-${i}`];
      if (forced) { s.wrong = 'A'; s.forced = [...s.forced, ...both]; x.hit('A', both[0]); return; }
      if (s.odd) return;
      if (x.b.C) { s.count += 1; s.wrong = 'C'; s.doubled = true; x.hit('C', both[0]); }
      if (x.b.D) { s.hidden = [...s.hidden, i]; s.wrong = 'D'; s.lonely = [...s.lonely, ...both]; x.hit('D', both[0]); }
    },
  },
};

const STICKER = { glasses: ['👓', '안경'], hat: ['🎩', '모자'] };
const face = (stickers, live) => `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="#E9F5FF"/><path d="M18 120q0-34 42-34t42 34Z" fill="#8CE3CC" stroke="#1E1B18" stroke-width="3"/><circle cx="60" cy="62" r="30" fill="#FFE3C2" stroke="#1E1B18" stroke-width="3"/><circle cx="49" cy="60" r="3.5"/><circle cx="71" cy="60" r="3.5"/><path d="M50 75q10 8 20 0" fill="none" stroke="#1E1B18" stroke-width="3" stroke-linecap="round"/></svg>
  ${Object.entries(stickers).filter(([, k]) => k.on).map(([id, k]) => {
    const style = `style="transform:translate(-50%,-50%) rotate(${k.deg}deg) scale(${k.size});--size:${k.size}"`;
    return live ? `<button type="button" class="stk stk-${id}${live === id ? ' sel' : ''}" data-a="pick" data-v="${id}" data-t="stk-${id}" aria-label="${STICKER[id][1]} 스티커" ${style}>${STICKER[id][0]}</button>` : `<span class="stk stk-${id}" ${style}>${STICKER[id][0]}</span>`;
  }).join('')}`;
const photo = {
  id: '11', name: '스티커 사진관', icon: '📸', type: '조작', rule: '고른 스티커만 돌리고, 줄이고, 지워요', needsAction: true,
  combos: ['AC', 'BD'],
  bugs: {
    A: bug('거꾸로 회전', '오른쪽 회전인데 왼쪽으로 돌아요.', '오른쪽으로 기울어져요.', '모자를 바로 쓰려다 물구나무섰어요.', '스티커를 회전해 보세요.'),
    B: bug('대왕 안경', '축소를 눌렀는데 더 커져요.', '축소하면 작아져요.', '안경이 아니라 창문이 됐어요.', '스티커를 축소해 보세요.'),
    C: bug('동반 삭제', '하나만 지웠는데 다른 스티커도 사라져요.', '고른 스티커만 지워져요.', '안경 벗었더니 모자도 따라 나갔어요.'),
    D: bug('유령 스티커', '지운 스티커가 저장한 사진에 다시 나와요.', '저장한 사진은 지금 화면과 같아요.', '분명 지웠는데 사진 속에서 저를 보고 있어요.'),
  },
  init: () => ({ sel: 'glasses', st: { glasses: { on: true, deg: 0, size: 1 }, hat: { on: true, deg: 0, size: 1 } }, ghost: {}, saved: null, lost: null, haunted: false }),
  live(s) {
    const shown = (test) => Object.keys(s.st).filter((k) => s.st[k].on && test(s.st[k])).map((k) => `stk-${k}`);
    const turned = shown((k) => k.turned);
    const grown = shown((k) => k.grown);
    return {
      A: turned.length > 0 && [...turned, 'photo'],
      B: grown.length > 0 && [...grown, 'photo'],
      C: s.lost && ['photo', `tab-${s.lost}`],
      D: s.haunted && ['saved'],
    };
  },
  view: (s) => `
    <div class="studio">${out('photo', face(s.st, s.sel), 'photo')}${out('saved', s.saved ? `<div class="photo mini">${face(s.saved, null)}</div><small>저장한 사진</small>` : '<small>저장하면<br>여기에 나와요</small>', 'savedbox')}</div>
    ${row(...Object.entries(STICKER).map(([k, [icon, name]]) => btn('pick', k, `${icon} ${name}${s.st[k].on ? '' : ' <small>지움</small>'}`, { cls: 'sm', on: s.sel === k && s.st[k].on, t: `tab-${k}` })))}
    ${row(btn('turn', null, '↻ 오른쪽', { cls: 'sm' }), btn('shrink', null, '축소', { cls: 'sm' }), btn('del', null, '삭제', { cls: 'sm' }), btn('save', null, '저장', { cls: 'sm' }))}`,
  act: {
    pick(s, v, x) { x.log(`${STICKER[v][1]} 고름`); if (!s.st[v].on) { x.refuse('이미 지운 스티커예요.'); return; } s.sel = v; },
    turn(s, _, x) {
      x.log('오른쪽 회전');
      const k = s.st[s.sel];
      if (!k.on) { x.refuse('스티커를 먼저 골라 주세요.'); return; }
      k.deg += x.b.A ? -25 : 25;
      if (x.b.A) { k.turned = true; x.hit('A'); }
    },
    shrink(s, _, x) {
      x.log('축소');
      const k = s.st[s.sel];
      if (!k.on) { x.refuse('스티커를 먼저 골라 주세요.'); return; }
      k.size = Math.min(2.2, Math.max(0.4, k.size * (x.b.B ? 1.3 : 0.8)));
      if (x.b.B) { k.grown = true; x.hit('B'); }
    },
    del(s, _, x) {
      x.log(`${STICKER[s.sel][1]} 삭제`);
      const k = s.st[s.sel];
      if (!k.on) { x.refuse('스티커를 먼저 골라 주세요.'); return; }
      const other = s.sel === 'hat' ? 'glasses' : 'hat';
      k.on = false;
      s.ghost[s.sel] = true;
      if (x.b.C && s.st[other].on) { s.st[other].on = false; s.lost = other; x.hit('C'); } else if (s.st[other].on) s.sel = other;
    },
    save(s, _, x) {
      x.log('저장');
      const ghosts = x.b.D ? Object.keys(s.ghost) : [];
      s.saved = structuredClone(s.st);
      ghosts.forEach((g) => { s.saved[g].on = true; });
      s.haunted = ghosts.length > 0;
      if (s.haunted) x.hit('D', 'del');
    },
  },
};

const raised = (s) => s.stood && s.due.some((p) => !s.down.includes(p));
const LANE = ['왼쪽', '가운데', '오른쪽'];
const bowling = {
  id: '12', name: '미니 볼링', icon: '🎳', type: '조작', rule: '고른 레인으로 굴러가고, 쓰러진 핀만큼 점수. 쓰러진 핀은 회색', needsAction: true,
  combos: ['AB', 'AC', 'AD', 'CD'],
  bugs: {
    A: bug('옆 레인 침범', '왼쪽으로 굴렸는데 가운데로 가요.', '고른 레인으로 굴러가요.', '옆 레인 분이 스트라이크래요. 제 공인데요.', '왼쪽 레인으로 굴려 보세요.'),
    B: bug('허풍 점수판', '쓰러진 핀보다 점수가 하나 많아요.', '쓰러진 핀 수만큼 점수를 얻어요.', '점수판이 저보다 저를 더 믿어 줘요.', '가운데로 굴리고 핀 수와 점수를 비교해 보세요.'),
    C: bug('오뚝이 핀', '다음 투구를 준비하면 쓰러진 핀이 다시 서요.', '쓰러진 핀은 새 경기 전까지 누워 있어요.', '핀이 저보다 회복이 빨라요.'),
    D: bug('뒤끝 있는 경기', '새 경기 첫 점수에 지난 경기 점수가 더해져요.', '새 경기는 0점에서 시작해요.', '새 출발 하려는데 과거가 따라왔어요.'),
  },
  // `due` is the pins that should be down, `again` tells that a raised pin was scored twice.
  init: () => ({ down: [], due: [], again: false, ball: null, aim: null, score: 0, prev: 0, throws: 0, wait: false, stray: false, wrong: false, bonus: false, stood: false, carried: false }),
  live: (s) => ({
    // The pins are a side effect of A, so they point at C while C keeps some of them standing.
    A: [...(s.wrong ? ['lane-1', 'lane-0'] : []), s.stray && !raised(s) && 'pins'],
    B: s.bonus && ['score'],
    // Knocking the raised pins down again makes the pins right, but they were counted twice.
    C: s.stood && [raised(s) && 'pins', s.again && !s.carried && !s.bonus && 'score'],
    D: s.carried && ['score'],
  }),
  view: (s) => `
    ${row(kv('score', '점수', `${s.score}점`), `<div class="o kv"><span>투구</span><b>${s.throws} / 2</b></div>`)}
    ${out('pins', [0, 1, 2].map((l) => `<div class="pinset">${[0, 1].map((p) => `<i class="pin${s.down.includes(l * 2 + p) ? ' fell' : ''}"></i>`).join('')}</div>`).join(''), 'deck')}
    <div class="lanes">${[0, 1, 2].map((l) => out(`lane-${l}`, `${s.ball === l ? '<span class="trail"></span><span class="ball"></span>' : ''}<small>${LANE[l]}</small>`, 'lane')).join('')}</div>
    ${row(...[0, 1, 2].map((l) => btn('roll', l, `${LANE[l]} 굴리기`, { cls: 'sm' })))}
    ${row(btn('next', null, '다음 투구 준비', { cls: 'sm' }), btn('fresh', null, '새 경기', { cls: 'sm' }))}`,
  act: {
    roll(s, v, x) {
      const l = Number(v);
      x.log(`${LANE[l]} 굴리기`);
      if (s.throws === 2) { x.refuse('경기가 끝났어요. 새 경기를 눌러 주세요.'); return; }
      if (s.wait) { x.refuse('다음 투구 준비를 먼저 눌러 주세요.'); return; }
      const wrong = x.b.A && l === 0;
      const to = wrong ? 1 : l;
      const fell = [to * 2, to * 2 + 1].filter((p) => !s.down.includes(p));
      const first = s.throws === 0;
      s.again = s.again || fell.some((p) => s.due.includes(p));
      s.due = [...new Set([...s.due, ...(s.stood ? [to * 2, to * 2 + 1] : fell)])];
      s.ball = to;
      s.down = [...s.down, ...fell];
      s.score += fell.length;
      s.throws += 1;
      s.wait = true;
      s.stray = s.stray || wrong;
      s.wrong = wrong;
      if (wrong) x.hit('A');
      if (x.b.B && l === 1) { s.score += 1; s.bonus = true; x.hit('B'); }
      if (x.b.D && l === 2 && first && s.prev) { s.score += s.prev; s.carried = true; x.hit('D', 'fresh'); }
    },
    next(s, _, x) {
      x.log('다음 투구 준비');
      if (!s.wait || s.throws === 2) { x.refuse(s.throws === 2 ? '경기가 끝났어요. 새 경기를 눌러 주세요.' : '먼저 공을 굴려 주세요.'); return; }
      s.wait = false;
      s.ball = null;
      s.wrong = false;
      if (x.b.C && s.down.length) { Object.assign(s, { down: [], stood: true, stray: false }); x.hit('C'); }
    },
    fresh(s, _, x) {
      x.log('새 경기');
      Object.assign(s, { down: [], due: [], again: false, ball: null, prev: s.score || s.prev, score: 0, throws: 0, wait: false, stray: false, wrong: false, bonus: false, stood: false, carried: false });
    },
  },
};

export default [canvas, elevator, timer, cards, photo, bowling];
