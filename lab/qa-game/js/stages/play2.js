// Hands-on stages, part 2.
import { btn, out, kv, row, bug } from './kit.js';

const TRACKS = [['아침 산책', 150], ['느린 오후', 180], ['달빛 마중', 200]];
const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
const playlist = {
  id: '16', name: '재생목록', icon: '🎵', type: '조작', rule: '다음은 아래 곡으로, 반복은 한 곡 반복이에요. 소리는 없어요', needsAction: true,
  combos: ['AB', 'AC', 'BD'],
  bugs: {
    A: bug('뒤로 가는 다음', '다음을 눌렀는데 이전 곡이 나와요.', '목록의 아래 곡으로 넘어가요.', '다음 곡을 눌렀더니 추억 여행이 시작됐어요.', '다음 버튼을 누르고 제목을 보세요.'),
    B: bug('늘어나는 노래', '진행 바를 누르면 경과 시간이 곡 길이를 넘어요.', '경과 시간은 곡 길이 안에 있어요.', '3분짜리 노래를 4분째 듣고 있어요.', '진행 바를 누르고 시간을 확인해 보세요.'),
    C: bug('무한 앙코르', '반복을 껐는데 마지막 곡이 다시 시작돼요.', '마지막 곡이 끝나면 멈춰요.', '가수가 집에 안 가요. 저도 못 가요.'),
    D: bug('기억상실', '한 곡 반복을 켰는데 다음 곡으로 넘어가요.', '같은 곡이 처음부터 다시 나와요.', '반복해 달랬는데 벌써 잊었대요.'),
  },
  init(x) {
    const s = { cur: 1, play: true, rep: false, pos: 12, over: false, wrong: null, auto: false, sought: false, repBy: null };
    const tick = () => {
      if (s.play) { s.pos += 1; if (!s.over && s.pos >= TRACKS[s.cur][1]) endTrack(s, x); }
      x.after(1000, tick);
    };
    x.after(1000, tick);
    return s;
  },
  // `wrong` is the bug that chose the current song.
  live: (s) => ({
    A: s.wrong === 'A' && ['title', `pick-${s.cur}`],
    B: s.over && ['time'],
    C: s.wrong === 'C' && [s.auto && 'state', !s.sought && 'time', !s.sought && 'title'],
    D: s.wrong === 'D' && ['title', `pick-${s.cur}`],
  }),
  view(s) {
    const [name, len] = TRACKS[s.cur];
    return `
    <div class="tracks">${TRACKS.map(([t, l], i) => btn('pick', i, `<span>${i + 1}. ${t}</span><small>${mmss(l)}</small>`, { cls: 'track sm', on: i === s.cur })).join('')}</div>
    ${row(out('title', `<small>지금 곡</small><b>${name}</b>`), out('state', s.play ? '▶ 재생 중' : '■ 멈춤', 'nights'))}
    ${out('time', `<div class="bar"><i style="width:${Math.min(100, (s.pos / len) * 100)}%"></i></div><div class="kv"><b>${mmss(s.pos)}</b><span>전체 ${mmss(len)}</span></div>`)}
    ${row(...[25, 50, 75].map((p) => btn('seek', p, `${p}% 지점`, { cls: 'sm' })), btn('end', null, '끝으로', { cls: 'sm' }))}
    ${row(btn('prev', null, '이전', { cls: 'sm' }), btn('toggle', null, s.play ? '멈춤' : '재생', { cls: 'sm' }), btn('next', null, '다음', { cls: 'sm' }), btn('rep', null, `반복 ${s.rep ? '켬' : '끔'}`, { cls: 'sm', on: s.rep }))}`;
  },
  act: {
    pick(s, v, x) {
      x.log(`${Number(v) + 1}번 곡 고름`);
      if (Number(v) === s.cur && s.pos === 0 && s.play) x.idle();
      s.wrong = null;
      goTo(s, Number(v));
    },
    next(s, _, x) { x.log('다음'); goTo(s, (s.cur + (x.b.A ? 2 : 1)) % 3); if (x.b.A) { s.wrong = 'A'; x.hit('A'); } },
    prev(s, _, x) { x.log('이전'); goTo(s, (s.cur + 2) % 3); },
    toggle(s, _, x) { s.play = !s.play; s.auto = false; x.log(s.play ? '재생' : '멈춤'); if (s.play && s.pos >= TRACKS[s.cur][1] && !s.over) s.pos = 0; },
    rep(s, _, x) { s.rep = !s.rep; s.repBy = x.log(s.rep ? '반복 켬' : '반복 끔'); },
    seek(s, v, x) {
      x.log(`${v}% 지점으로`);
      const len = TRACKS[s.cur][1];
      x.clear('B');
      s.over = x.b.B;
      s.sought = true;
      s.pos = Math.round((len * v) / 100) + (s.over ? len : 0);
      if (s.over) x.hit('B');
    },
    end(s, _, x) { x.log('끝으로'); endTrack(s, x); },
  },
};
function goTo(s, i) {
  if (i !== s.cur) Object.assign(s, { wrong: null, auto: false, sought: false }); // a restart keeps the wrong song
  Object.assign(s, { cur: i, pos: 0, over: false, play: true });
}
// A song that ends by itself has no input of its own. The repeat setting decided what came next.
function ended(x, bug, s, ...setup) { x.blame(x.cur || s.repBy, bug, ...setup); }
function endTrack(s, x) {
  const last = s.cur === 2;
  if (s.rep) {
    if (x.b.D && !last) { goTo(s, s.cur + 1); s.wrong = 'D'; ended(x, 'D', s, 'rep'); return; }
    goTo(s, s.cur);
    if (s.wrong === 'C') Object.assign(s, { wrong: null, auto: false }); // a repeat the player asked for
    return;
  }
  if (!last) { goTo(s, s.cur + 1); return; }
  goTo(s, 2);
  if (x.b.C) { Object.assign(s, { wrong: 'C', auto: true, sought: false }); ended(x, 'C', s, 'rep'); return; }
  s.pos = TRACKS[2][1];
  s.play = false;
}

const HAND = [['✊', '바위'], ['✌️', '가위'], ['🖐️', '보']];
const rps = {
  id: '19', name: '가위바위보', icon: '✌️', type: '조작', rule: '이기면 내 승수, 지면 상대 승수가 하나씩 늘어요', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'CD'],
  bugs: {
    A: bug('억울한 패배', '이긴 패인데 졌다고 나와요.', '이기면 승리라고 나와요.', '보자기로 바위를 이겼는데 바위가 항의했나 봐요.', '첫 판의 두 손과 판정을 비교해 보세요.'),
    B: bug('혼자 신난 심판', '같은 패인데 승리라고 나와요.', '같은 패면 무승부예요.', '비겼는데 축포가 터졌어요. 일단 기뻐했습니다.', '같은 손이 나온 판의 판정을 보세요.'),
    C: bug('무승부 세금', '비겼는데 내 승수가 하나 줄어요.', '비기면 승수가 그대로예요.', '비길 때마다 세금을 떼 갑니다.'),
    D: bug('연승 도둑', '두 번 연속 이기면 두 번째 승리를 상대가 가져가요.', '이긴 사람의 승수가 늘어요.', '제가 이겼는데 상대가 우승 소감을 말해요.'),
  },
  init: () => ({ n: 0, me: null, you: null, verdict: '', wins: 0, loses: 0, before: '', wrong: null, taxed: false, robbed: false }),
  live: (s) => ({
    A: s.wrong === 'A' && ['verdict', 'me', 'you'],
    B: s.wrong === 'B' && ['verdict', 'me', 'you'],
    C: s.taxed && ['wins'],
    // My missing win is a side effect of D, so it points at C once C has changed it too.
    D: s.robbed && ['loses', !s.taxed && 'wins'],
  }),
  view: (s) => `
    <div class="versus">${out('me', `<small>나</small><span class="huge" aria-hidden="true">${s.me === null ? '❔' : HAND[s.me][0]}</span><b>${s.me === null ? '–' : HAND[s.me][1]}</b>`, 'hand')}
      ${out('verdict', `<small>${s.n ? `${s.n}번째 판` : '판정'}</small><b>${s.verdict || '대기'}</b>`, 'verdictbox')}
      ${out('you', `<small>상대</small><span class="huge" aria-hidden="true">${s.you === null ? '❔' : HAND[s.you][0]}</span><b>${s.you === null ? '–' : HAND[s.you][1]}</b>`, 'hand')}</div>
    ${row(kv('wins', '내 승수', s.wins < 0 ? `−${-s.wins}` : s.wins), kv('loses', '상대 승수', s.loses))}
    <p class="memo">${s.before || '직전 승수가 여기에 나와요'}</p>
    ${row(...HAND.map(([icon, name], i) => btn('throw', i, `<span class="big" aria-hidden="true">${icon}</span>${name}`, { cls: 'tall' })))}`,
  act: {
    throw(s, v, x) {
      const me = Number(v);
      const turn = s.n % 4; // win, win, draw, lose
      s.n += 1;
      x.log(`${s.n}번째 판 ${HAND[me][1]}`);
      x.clear('A', 'B');
      s.wrong = null; // C and D leave wrong totals behind
      s.before = `직전 승수: 나 ${s.wins} · 상대 ${s.loses}`;
      s.me = me;
      s.you = [(me + 1) % 3, (me + 1) % 3, me, (me + 2) % 3][turn];
      s.verdict = ['승리!', '승리!', '무승부', '패배'][turn];
      if (turn === 0) { s.wins += 1; if (x.b.A) { s.verdict = '패배'; s.wrong = 'A'; x.hit('A'); } }
      if (turn === 1) { if (x.b.D) { s.loses += 1; s.robbed = true; x.hit('D'); } else s.wins += 1; }
      if (turn === 2) {
        if (x.b.B) { s.verdict = '승리!'; s.wrong = 'B'; x.hit('B'); }
        if (x.b.C) { s.wins -= 1; s.taxed = true; x.hit('C'); }
      }
      if (turn === 3) s.loses += 1;
    },
  },
};

const microwave = {
  id: '20', name: '전자레인지', icon: '🍲', type: '조작', rule: '3초 동안 돌아요. 문을 열면 멈추고, 시작을 눌러야 다시 돌아요', needsAction: true,
  combos: ['AB', 'AC', 'AD'],
  bugs: {
    A: bug('해동인데 강불', '해동을 골랐는데 강불에 불이 들어와요.', '고른 모드에 불이 들어와요.', '얼음만 녹이려 했는데 불맛이 나요.', '해동을 누르고 표시등을 보세요.'),
    B: bug('꺼진 회전', '회전을 껐는데 접시가 돌아요.', '회전을 끄면 접시가 멈춰 있어요.', '접시가 멈추는 법을 까먹었대요.', '회전을 끄고 시작해 보세요.'),
    C: bug('열린 문', '문을 열었는데 계속 작동해요.', '문을 열면 바로 멈춰요.', '문 열고 데웠더니 주방이 따뜻해졌어요.'),
    D: bug('자동 재가열', '다 된 뒤 문을 열었다 닫으면 저절로 다시 돌아요.', '시작을 눌러야 작동해요.', '꺼냈는데 또 데워요. 빈 접시가 제일 뜨거워요.'),
  },
  init: () => ({ mode: 'high', rot: true, open: false, on: false, left: 0, done: false, checked: false, tick: null, leak: false, auto: false }),
  // With the rotation off the plate rests as it should, even while the oven runs by mistake.
  live: (s) => ({
    A: s.mode === 'defrost' && ['lamp'],
    B: s.on && !s.rot && ['plate'],
    C: s.on && s.leak && ['light', s.rot && 'plate'],
    D: s.on && s.auto && ['light', s.rot && 'plate'],
  }),
  view(s, x) {
    const spin = s.on && (s.rot || x.b.B);
    const lamp = s.mode === 'high' || x.b.A ? 'high' : 'defrost';
    return `
    <div class="micro"><div class="o oven${s.on ? ' lit' : ''}${s.open ? ' open' : ''}" data-t="plate"><span class="plate${spin ? ' moving' : ''}" aria-hidden="true"><i></i></span><small>접시 ${spin ? '도는 중' : '멈춤'} · 문 ${s.open ? '열림' : '닫힘'}</small></div>
      <div class="micro-side">${out('lamp', `<span class="lamp${lamp === 'high' ? ' on' : ''}">강</span><span class="lamp${lamp === 'defrost' ? ' on' : ''}">해동</span>`, 'lamps')}${out('light', s.on ? `🔥 작동 중<b>${s.left}초</b>` : s.done ? '🔔 완료!' : '⚪ 꺼짐', 'modebar')}</div></div>
    ${row(btn('mode', 'high', '강', { cls: 'sm', on: s.mode === 'high' }), btn('mode', 'defrost', '해동', { cls: 'sm', on: s.mode === 'defrost' }), btn('rot', null, `회전 ${s.rot ? '켬' : '끔'}`, { cls: 'sm', on: s.rot }))}
    ${row(btn('start', null, '시작', { cls: 'main' }), btn('door', null, s.open ? '문 닫기' : '문 열기'))}`;
  },
  act: {
    mode(s, v, x) {
      x.log(v === 'high' ? '강 선택' : '해동 선택');
      if (s.on) { x.refuse('조리 중에는 모드를 바꿀 수 없어요.'); return; }
      s.mode = v;
      if (x.b.A && v === 'defrost') x.hit('A');
    },
    rot(s, _, x) { s.rot = !s.rot; x.log(s.rot ? '회전 켬' : '회전 끔'); if (!s.rot && s.on && x.b.B) x.hit('B'); },
    start(s, _, x) {
      x.log('시작');
      if (s.open) { x.refuse('문을 먼저 닫아 주세요.'); return; }
      if (s.on) { x.refuse('이미 작동 중이에요.'); return; }
      cook(s, x);
      if (x.b.B && !s.rot) x.hit('B', 'rot');
    },
    door(s, _, x) {
      s.open = !s.open;
      x.log(s.open ? '문 열기' : '문 닫기');
      if (s.open) {
        if (s.on) { if (x.b.C) { s.leak = true; x.hit('C'); } else { s.on = false; x.cancel(s.tick); } } else if (s.done) s.checked = true;
        return;
      }
      if (x.b.D && s.done && s.checked) { cook(s, x); s.auto = true; x.hit('D'); }
    },
  },
};
function cook(s, x) {
  Object.assign(s, { on: true, left: 3, done: false, checked: false, leak: false, auto: false });
  const tick = () => {
    s.left -= 1;
    if (s.left > 0) s.tick = x.after(1000, tick);
    else Object.assign(s, { on: false, done: true });
  };
  s.tick = x.after(1000, tick);
}

const ANIMAL = {
  rabbit: ['토끼', '<path d="M34 46 Q24 8 33 5 Q43 8 41 42 Q50 42 52 44 Q52 8 61 6 Q69 10 58 48 Q68 58 62 72 Q84 76 86 96 Q86 112 70 112 H28 Q20 84 34 74 Q26 58 34 46Z"/><circle cx="90" cy="98" r="8"/>'],
  cat: ['고양이', '<path d="M26 48 L24 24 L38 36 H52 L66 24 L64 48 Q70 62 60 72 Q82 78 84 98 Q98 96 96 70 Q96 62 102 62 Q108 64 106 78 Q106 110 78 112 H30 Q22 86 34 74 Q22 64 26 48Z"/>'],
};
const beast = (k, flip, fill) => `<svg viewBox="0 0 120 116" class="${flip ? 'flip' : ''}" aria-hidden="true"><g fill="${fill}" stroke="${fill === '#fff' ? '#1E1B18' : 'none'}" stroke-width="3.5" stroke-linejoin="round">${ANIMAL[k][1]}</g>${fill === '#fff' ? '<circle cx="37" cy="57" r="3"/><circle cx="52" cy="57" r="3"/>' : ''}</svg>`;
const shadow = {
  id: '22', name: '그림자 극장', icon: '🔦', type: '조작', rule: '그림자는 조명 반대편에, 물체와 같은 모양으로 생겨요', needsAction: true,
  combos: ['AB', 'BD'],
  bugs: {
    A: bug('귀가 어디로', '토끼인데 고양이 그림자가 생겨요.', '토끼 그림자가 생겨요.', '토끼를 키우는데 벽에서는 야옹 소리가 나요.', '토끼를 고르고 그림자의 귀를 보세요.'),
    B: bug('마법의 정오', '조명을 껐는데 그림자가 남아요.', '조명을 끄면 그림자가 사라져요.', '불을 껐는데 그림자가 야근 중이에요.', '조명을 꺼 보세요.'),
    C: bug('빛을 향해', '조명을 왼쪽에 두면 그림자도 왼쪽에 생겨요.', '그림자는 조명 반대편에 생겨요.', '그림자가 햇볕 쬐러 갔어요.'),
    D: bug('느린 분신', '돌린 뒤 물체를 바꾸면 이전 물체의 그림자가 남아요.', '바뀐 물체의 그림자가 생겨요.', '고양이로 바꿨는데 토끼가 퇴근을 안 했어요.'),
  },
  init: () => ({ obj: 'cat', flip: false, side: 'right', on: true, turned: false, stale: null, picked: null, moved: null }),
  // All four bugs show on the one shadow. B uses the right shape, so A and D show only with the lamp on.
  live(s, x) {
    const spot = `spot-${shadowSide(s, x)}`;
    return {
      A: s.on && s.obj === 'rabbit' && [spot],
      B: !s.on && [spot],
      C: s.on && s.side === 'left' && [spot],
      D: s.on && s.stale && [spot],
    };
  },
  view(s, x) {
    const visible = s.on || x.b.B;
    const shape = !s.on ? s.obj : s.stale || (x.b.A && s.obj === 'rabbit' ? 'cat' : s.obj);
    const at = shadowSide(s, x);
    return `
    <div class="theater"><span class="bulb ${s.side}${s.on ? ' on' : ''}" aria-hidden="true">${s.on ? '💡' : '⚫'}</span>
      ${out('spot-left', at === 'left' && visible ? beast(shape, s.flip, '#5B544A') : '', 'spot')}${out('object', `${beast(s.obj, s.flip, '#fff')}<small>${ANIMAL[s.obj][0]}</small>`, 'spot obj')}${out('spot-right', at === 'right' && visible ? beast(shape, s.flip, '#5B544A') : '', 'spot')}</div>
    ${row(btn('pick', 'rabbit', '🐰 토끼', { cls: 'sm', on: s.obj === 'rabbit' }), btn('pick', 'cat', '🐱 고양이', { cls: 'sm', on: s.obj === 'cat' }))}
    ${row(btn('side', 'left', '조명 왼쪽', { cls: 'sm', on: s.side === 'left' }), btn('side', 'right', '조명 오른쪽', { cls: 'sm', on: s.side === 'right' }))}
    ${row(btn('power', null, s.on ? '조명 끄기' : '조명 켜기', { cls: 'sm' }), btn('turn', null, '⇄ 돌리기', { cls: 'sm' }))}`;
  },
  act: {
    pick(s, v, x) {
      const entry = x.log(`${ANIMAL[v][0]} 고름`);
      if (v === s.obj) { x.idle(); return; }
      s.picked = entry;
      x.clear('A', 'D'); // the shape now comes from this choice
      s.stale = x.b.D && s.turned && s.on ? s.obj : null;
      s.obj = v;
      blameShadow(s, x);
    },
    side(s, v, x) {
      const entry = x.log(v === 'left' ? '조명 왼쪽' : '조명 오른쪽');
      if (v === s.side) { x.idle(); return; }
      s.moved = entry;
      s.side = v;
      blameShadow(s, x);
    },
    power(s, _, x) {
      s.on = !s.on;
      x.log(s.on ? '조명 켜기' : '조명 끄기');
      if (!s.on && x.b.B) x.hit('B');
      blameShadow(s, x);
    },
    turn(s, _, x) { s.flip = !s.flip; s.turned = true; s.stale = null; x.log('돌리기'); },
  },
};
// The shadow falls opposite the lamp, except for bug C with the lamp on the left.
const shadowSide = (s, x) => (s.side === 'left' && !x.b.C ? 'right' : 'left');
// An object or lamp position chosen in the dark causes its bug when the light comes on.
function blameShadow(s, x) {
  if (!s.on) return;
  if (s.stale) x.blame(s.picked, 'D');
  if (x.b.A && s.obj === 'rabbit') x.blame(s.picked, 'A');
  if (x.b.C && s.side === 'left') x.blame(s.moved, 'C');
}

const ROWS = 5;
const SHAPE = { circle: '●', square: '■', base: '▬', tri: '▲' };
const SHAPE_NAME = { circle: '동그라미', square: '네모', base: '받침', tri: '세모' };
const QUEUE = ['circle', 'square'];
const at = (s, r, c) => s.fixed.filter((p) => p.r === r && p.c === c);
const supported = (s, r, c) => r === ROWS - 1 || at(s, r + 1, c).length > 0;
// Standing on a shape that floats is still floating.
const grounded = (s, r, c) => r === ROWS - 1 || (at(s, r + 1, c).length > 0 && grounded(s, r + 1, c));
const blocks = {
  id: '23', name: '도형 쌓기', icon: '🧱', type: '조작', rule: '놓은 도형은 아래로 떨어져 쌓여요. 빈칸을 눌러 바로 놓아도 돼요', needsAction: true,
  combos: ['AB', 'BD'],
  bugs: {
    A: bug('공중 부양', '받침이 없는데 도형이 허공에 멈춰요.', '도형은 바닥이나 다른 도형 위까지 떨어져요.', '도형이 퇴근길에 날아서 갔어요.', '빈 줄의 높은 칸을 눌러 도형을 놓아 보세요.'),
    B: bug('거꾸로 계단', '아래로 옮겼는데 한 칸 올라가요.', '아래를 누르면 한 칸 내려가요.', '내려가는 계단을 탔더니 옥상이에요.', '▼ 버튼을 눌러 보세요.'),
    C: bug('겹치기 묘기', '이미 찬 칸에 도형이 또 들어가요.', '찬 칸에는 놓을 수 없어요.', '한 자리에 둘이 앉았는데 편하대요.'),
    D: bug('바닥 없는 탑', '받침을 빼면 위 도형이 바닥을 뚫고 떨어져요.', '위 도형은 바닥에서 멈춰요.', '아랫집에서 세모를 잘 받았다고 연락 왔어요.'),
  },
  init: () => ({ fixed: [{ k: 'base', r: 4, c: 3 }, { k: 'tri', r: 3, c: 3 }], held: { k: 'circle', r: 1, c: 1 }, next: 1, below: [], pulled: false, up: false }),
  live(s) {
    const cells = (test, by) => s.fixed.filter(test).flatMap((p) => [`cell-${p.r * 4 + p.c}`, by && p.by]);
    return {
      A: cells((p) => p.float && !grounded(s, p.r, p.c), true),
      B: s.up && s.held && [`cell-${s.held.r * 4 + s.held.c}`],
      C: cells((p) => at(s, p.r, p.c).length > 1),
      D: s.below.length > 0 && ['floor'],
    };
  },
  view: (s) => `
    <div class="shelf">${Array.from({ length: ROWS * 4 }, (_, i) => {
    const r = Math.floor(i / 4); const c = i % 4;
    const here = at(s, r, c);
    const held = s.held && s.held.r === r && s.held.c === c ? s.held : null;
    return btn('cell', i, `${here.map((p) => `<i class="sh ${p.k}">${SHAPE[p.k]}</i>`).join('')}${held ? `<i class="sh ${held.k} held">${SHAPE[held.k]}</i>` : ''}`, { cls: `slotcell${here.length > 1 ? ' twin' : ''}`, aria: `${r + 1}줄 ${c + 1}칸 ${[...here, ...(held ? [held] : [])].map((p) => SHAPE_NAME[p.k]).join(', ') || '빈칸'}` });
  }).join('')}</div>
    ${out('floor', s.below.length ? `<b>바닥 아래 ↓ ${s.below.map((k) => SHAPE[k]).join(' ')}</b>` : '바닥', 'floor')}
    ${row(btn('move', 'left', '◀', { key: 'ArrowLeft', aria: '왼쪽으로' }), btn('move', 'down', '▼', { key: 'ArrowDown', aria: '아래로' }), btn('move', 'right', '▶', { key: 'ArrowRight', aria: '오른쪽으로' }), btn('drop', null, '놓기', { cls: 'main' }))}
    ${btn('pull', null, '오른쪽 탑의 받침 빼기', { cls: 'wide sm' })}`,
  act: {
    move(s, v, x) {
      x.log({ left: '왼쪽으로', right: '오른쪽으로', down: '아래로' }[v]);
      if (!s.held) { x.refuse('도형을 모두 놓았어요.'); return; }
      const up = x.b.B && v === 'down';
      const r = s.held.r + (v === 'down' ? (up ? -1 : 1) : 0);
      const c = s.held.c + (v === 'left' ? -1 : v === 'right' ? 1 : 0);
      if (r < 0 || r >= ROWS || c < 0 || c > 3 || at(s, r, c).length) { x.refuse('더 갈 수 없어요.'); return; }
      Object.assign(s.held, { r, c });
      s.up = up;
      if (up) x.hit('B');
    },
    drop(s, _, x) {
      x.log('놓기');
      if (!s.held) { x.refuse('도형을 모두 놓았어요.'); return; }
      place(s, x, s.held.r, s.held.c);
    },
    cell(s, v, x) {
      const r = Math.floor(v / 4); const c = v % 4;
      x.log(`${r + 1}줄 ${c + 1}칸에 놓기`);
      if (!s.held) { x.refuse('도형을 모두 놓았어요.'); return; }
      if (at(s, r, c).length) {
        if (!x.b.C) { x.refuse('이미 찬 칸이에요.'); return; }
        s.fixed.push({ k: s.held.k, r, c });
        takeNext(s);
        x.hit('C');
        return;
      }
      place(s, x, r, c);
    },
    pull(s, _, x) {
      x.log('받침 빼기');
      if (s.pulled) { x.refuse('받침은 이미 뺐어요.'); return; }
      s.pulled = true;
      const col = s.fixed.filter((p) => p.c === 3 && p.k !== 'base' && !p.float).sort((a, b) => b.r - a.r);
      s.fixed = s.fixed.filter((p) => p.c !== 3 || p.float);
      if (x.b.D) { s.below = col.map((p) => p.k); x.hit('D'); return; }
      for (const p of col) { let r = p.r; while (!supported(s, r, 3)) r += 1; while (at(s, r, 3).length) r -= 1; s.fixed.push({ ...p, r }); }
      if (s.held && at(s, s.held.r, s.held.c).length) spawn(s, s.held.k);
    },
  },
};
function place(s, x, r, c) {
  const float = x.b.A && !supported(s, r, c);
  let to = r;
  if (!float) while (!supported(s, to, c)) to += 1;
  s.fixed.push({ k: s.held.k, r: to, c, float, by: float && x.hit('A') });
  takeNext(s);
}
function takeNext(s) { s.held = null; s.up = false; if (s.next < QUEUE.length) { spawn(s, QUEUE[s.next]); s.next += 1; } }
function spawn(s, k) {
  for (const r of [1, 0, 2]) for (const c of [1, 2, 0, 3]) if (!at(s, r, c).length) { s.held = { k, r, c }; return; }
}

// Train positions in percent of the field. `path` is drawn as the trail after a run.
const SECTION = {
  line: { name: '직선', start: [10, 50], stop: [34, 50], end: [88, 50] },
  curve: { name: '곡선', start: [10, 50], end: [62, 16], bad: [70, 86] },
  fork: { name: '분기', start: [10, 50], up: [86, 20], down: [86, 80] },
  last: { name: '종점', start: [10, 50], end: [62, 50], bad: [93, 50] },
};
const RAIL = {
  line: (s) => `<path d="M0 75H130M170 75H300"/>${s.rail ? '<path d="M130 75H170"/>' : ''}`,
  curve: () => '<path d="M0 75H120Q185 75 186 0"/>',
  fork: () => '<path d="M0 75H110Q150 75 190 30H300M110 75Q150 75 190 120H300"/>',
  last: () => '<path d="M0 75H215"/>',
};
const TRAIL = { 'line.stop': 'M30 75H102', 'line.end': 'M30 75H264', 'curve.end': 'M30 75H120Q185 75 186 24', 'curve.bad': 'M30 75H120Q185 75 210 129', 'fork.up': 'M30 75H110Q150 75 190 30H258', 'fork.down': 'M30 75H110Q150 75 190 120H258', 'last.end': 'M30 75H186', 'last.bad': 'M30 75H279' };
const train = {
  id: '25', name: '미니 기차', icon: '🚂', type: '조작', rule: '레일과 화살표를 따라가고, 빈칸 앞과 종점에서 멈춰요', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('허공 질주', '레일이 빠진 칸을 그대로 지나가요.', '빈칸 앞에서 멈춰요.', '기차가 마음으로 달린대요. 승객은 눈을 감았어요.', '직선 구간에서 레일을 빼고 출발해 보세요.'),
    B: bug('반대 곡선', '위로 굽은 레일인데 아래로 벗어나요.', '레일을 따라 위로 가요.', '기차가 지름길을 안다며 논으로 들어갔어요.', '곡선 구간에서 출발해 보세요.'),
    C: bug('말 안 듣는 분기점', '화살표를 바꿨는데 반대쪽으로 가요.', '화살표가 가리키는 쪽으로 가요.', '기관사님이 사춘기예요.'),
    D: bug('종착역은 없다', '종착역에서 서지 않고 지나가요.', '종착역에서 멈춰요.', '종점에서 자고 있었는데 바다가 보여요.'),
  },
  init: () => ({ sec: 'line', rail: true, way: 'up', pos: 'start', flipped: null, go: null }),
  live: (s) => ({
    A: s.sec === 'line' && s.pos === 'end' && !s.rail && ['gap', 'train'],
    B: s.sec === 'curve' && s.pos === 'bad' && ['curve', 'train'],
    C: s.sec === 'fork' && s.pos !== 'start' && s.pos !== s.way && ['switch', 'train'],
    D: s.sec === 'last' && s.pos === 'bad' && ['station', 'train'],
  }),
  view(s) {
    const spot = SECTION[s.sec][s.pos];
    const key = `${s.sec}.${s.pos}`;
    const mark = {
      line: out('gap', s.rail ? '레일' : '빈칸', 'sign at-gap'),
      curve: out('curve', '위로 굽은 길', 'sign at-curve'),
      fork: out('switch', s.way === 'up' ? '↗ 위쪽' : '↘ 아래쪽', 'sign at-switch'),
      last: out('station', '🚉 종착역', 'sign at-station'),
    }[s.sec];
    return `
    <div class="row">${Object.entries(SECTION).map(([k, v]) => btn('sec', k, v.name, { cls: 'sm', on: s.sec === k })).join('')}</div>
    <div class="field"><svg viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true"><g class="rails">${RAIL[s.sec](s)}</g>${TRAIL[key] ? `<path class="track-trail" d="${TRAIL[key]}"/>` : ''}</svg>
      ${mark}<div class="train${s.pos === 'start' ? ' still' : ''}" data-t="train" data-id="${s.sec}" style="left:${spot[0]}%;top:${spot[1]}%">🚂</div></div>
    ${s.sec === 'line' ? btn('rail', null, s.rail ? '가운데 레일 빼기' : '가운데 레일 놓기', { cls: 'wide sm' }) : s.sec === 'fork' ? btn('way', null, '분기 화살표 바꾸기', { cls: 'wide sm' }) : '<p class="memo filler">바로 출발해 보세요.</p>'}
    ${btn('go', null, '출발!', { cls: 'wide main' })}`;
  },
  act: {
    sec(s, v, x) { x.log(`${SECTION[v].name} 구간`); x.cancel(s.go); Object.assign(s, { sec: v, pos: 'start', flipped: null }); },
    rail(s, _, x) { s.rail = !s.rail; x.log(s.rail ? '레일 놓기' : '레일 빼기'); x.cancel(s.go); s.pos = 'start'; },
    way(s, _, x) { s.way = s.way === 'up' ? 'down' : 'up'; s.flipped = x.log('분기 바꾸기'); x.cancel(s.go); s.pos = 'start'; },
    go(s, _, x) {
      x.log(`${SECTION[s.sec].name} 출발`);
      x.cancel(s.go);
      s.pos = 'start';
      s.go = x.after(200, () => {
        const other = s.way === 'up' ? 'down' : 'up';
        if (s.sec === 'line') { s.pos = s.rail || x.b.A ? 'end' : 'stop'; if (!s.rail && x.b.A) x.hit('A', 'rail'); }
        if (s.sec === 'curve') { s.pos = x.b.B ? 'bad' : 'end'; if (x.b.B) x.hit('B'); }
        if (s.sec === 'fork') { const wrong = x.b.C && s.flipped; s.pos = wrong ? other : s.way; if (wrong) { x.hit('C'); x.blame(s.flipped, 'C'); } }
        if (s.sec === 'last') { s.pos = x.b.D ? 'bad' : 'end'; if (x.b.D) x.hit('D'); }
      });
    },
  },
};

export default [playlist, rps, microwave, shadow, blocks, train];
