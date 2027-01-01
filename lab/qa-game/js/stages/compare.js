// Stages solved by comparing the screen with a reference.
import { btn, out, kv, row, bug } from './kit.js';

const loginForm = ({ b, peek, masked, keep }) => `
  <div class="login">
    <div class="login-logo" aria-hidden="true">🦉 <b>부엉상점</b></div>
    ${kv('id', '아이디', masked ? '•••••••' : 'owl_777')}
    <div class="row pw">${kv('pw', '비밀번호', peek ? 'hoot1234' : '••••••••')}${btn('eye', null, peek ? '가리기' : '보기')}</div>
    ${btn('keep', null, `<i class="cb" aria-hidden="true">${keep ? '✓' : ''}</i> 로그인 유지`, { cls: 'flat', on: keep })}
    ${btn('login', null, '로그인', { cls: b.A ? 'wide zebra' : 'wide main' })}
    <div class="links">${out('find', b.B ? '아이디 찾기' : '비밀번호 찾기', 'link')}${out('join', '회원가입', 'link')}</div>
  </div>`;

const login = {
  id: '01', name: '로그인', icon: '🔑', type: '비교', rule: '원본 시안과 똑같아야 해요',
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('카멜레온 버튼', '로그인 버튼의 색과 무늬가 시안과 달라요.', '로그인 버튼은 무늬 없는 노란색이에요.', '버튼이 얼룩말인 줄 알고 쓰다듬었어요.', '로그인 버튼을 원본과 비교해 보세요.'),
    B: bug('길 잃은 링크', '비밀번호 찾기 자리에 아이디 찾기가 있어요.', '왼쪽 아래 링크는 비밀번호 찾기예요.', '비밀번호를 잃었는데 아이디만 두 번 찾았어요.', '버튼 아래의 작은 글자를 원본과 비교해 보세요.'),
    C: bug('기억력 과다', '로그인 유지가 처음부터 켜져 있어요.', '로그인 유지는 꺼진 채로 시작해요.', 'PC방 다음 손님이 제 이름으로 인사하네요.'),
    D: bug('뒤집힌 눈', '비밀번호를 봤다가 가리면 아이디까지 가려져요.', '비밀번호만 다시 가려져요.', '제 아이디가 뭐였죠? 저도 이제 몰라요.'),
  },
  init(x) {
    return { peek: false, masked: false, keep: x.b.C, touched: false };
  },
  live: (s) => ({ A: ['login'], B: ['find'], C: !s.touched && ['keep'], D: s.masked && ['id'] }),
  view: (s, x) => loginForm({ b: x.b, ...s }),
  ref: { label: '원본 시안', view: () => loginForm({ b: {}, peek: false, masked: false, keep: false }) },
  act: {
    eye(s, _, x) {
      s.peek = !s.peek;
      x.log(s.peek ? '비밀번호 보기' : '비밀번호 가리기');
      s.masked = !s.peek && x.b.D;
      if (s.masked) x.hit('D');
    },
    keep(s, _, x) { s.keep = !s.keep; s.touched = true; x.log(`로그인 유지 ${s.keep ? '켬' : '끔'}`); },
    login(s, _, x) { x.log('로그인 누름'); x.say('구경용 화면이라 실제로 로그인하진 않아요.'); },
  },
};


const owl = (flip) => `<svg viewBox="0 0 120 100" class="owl${flip ? ' flip' : ''}" aria-hidden="true">
  <path d="M35 30 L42 12 L54 24 H66 L78 12 L85 30 V68 Q85 92 60 92 Q35 92 35 68Z" fill="#C79A6B" stroke="#1E1B18" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="60" cy="70" rx="15" ry="18" fill="#F3E3C8"/><circle cx="49" cy="40" r="11" fill="#fff" stroke="#1E1B18" stroke-width="3"/><circle cx="71" cy="40" r="11" fill="#fff" stroke="#1E1B18" stroke-width="3"/>
  <circle cx="51" cy="41" r="4"/><circle cx="73" cy="41" r="4"/><path d="M56 50 h8 l-4 8Z" fill="#FFB020" stroke="#1E1B18" stroke-width="2"/>
  <path d="M85 58 L101 50" stroke="#1E1B18" stroke-width="6" stroke-linecap="round"/><path d="M96 66 L108 22 L115 24 L103 68 L97 74Z" fill="#FFD34E" stroke="#1E1B18" stroke-width="2.5" stroke-linejoin="round"/></svg>`;

const poster = {
  id: '02', name: '포스터 인쇄소', icon: '🖨️', type: '비교', rule: '주문서대로 그림·날짜·장수·도장이 나와요',
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('거울 부엉이', '부엉이 그림의 좌우가 뒤집혔어요.', '연필은 주문서처럼 그림 오른쪽에 있어요.', '부엉이가 갑자기 왼손잡이가 됐어요.', '부엉이가 연필을 든 쪽을 주문서와 비교해 보세요.'),
    B: bug('탈주한 날짜', '행사 날짜가 하루 밀렸어요.', '행사 날짜는 5월 10일이에요.', '다음 날 갔더니 의자만 정리하고 있더라고요.', '포스터의 날짜를 주문서와 비교해 보세요.'),
    C: bug('한 장 더', '고른 장수보다 한 장 더 인쇄돼요.', '고른 장수만큼 인쇄돼요.', '한 장이 남아서 냉장고에 붙였어요.'),
    D: bug('고집 센 도장', '도장을 껐다 켜면 두 개가 찍혀요.', '도장은 하나만 찍혀요.', '도장이 친구를 데려왔어요.'),
  },
  init: () => ({ qty: 1, sheets: 1, stamps: 1 }),
  live: (s) => ({ A: ['owl'], B: ['date'], C: s.sheets !== s.qty && ['sheets'], D: s.stamps === 2 && ['stamps'] }),
  view: (s, x) => `
    <div class="poster">${out('owl', owl(x.b.A), 'pic')}
      <div class="poster-side">${out('date', `<small>부엉이 그림전</small><b>5월 ${x.b.B ? 11 : 10}일</b>`, 'pdate')}${out('stamps', s.stamps ? '<i class="seal">확인</i>'.repeat(s.stamps) : '<small>도장 없음</small>', 'seals')}</div></div>
    ${out('sheets', `<span>인쇄 미리보기</span><b>${'📄'.repeat(s.sheets)} ${s.sheets}장</b>`, 'kv')}
    ${row(...[1, 2, 3].map((n) => btn('qty', n, `${n}장`, { on: s.qty === n })))}
    ${btn('seal', null, `<i class="cb" aria-hidden="true">${s.stamps ? '✓' : ''}</i> 확인 도장 찍기`, { cls: 'flat', on: s.stamps > 0 })}`,
  ref: { label: '주문서', view: () => `<div class="poster">${out('owl', owl(false), 'pic')}<div class="poster-side">${out('date', '<small>부엉이 그림전</small><b>5월 10일</b>', 'pdate')}${out('stamps', '<i class="seal">확인</i>', 'seals')}</div></div><ul class="notes"><li>고른 장수만큼 인쇄해 주세요.</li><li>도장은 켜면 하나, 끄면 없음.</li></ul>` },
  act: {
    qty(s, v, x) { x.log(`${v}장 선택`); s.qty = Number(v); s.sheets = s.qty + (x.b.C ? 1 : 0); x.clear('C'); if (x.b.C) x.hit('C'); },
    seal(s, _, x) {
      const on = !s.stamps;
      x.log(on ? '도장 켬' : '도장 끔');
      s.stamps = on ? (x.b.D ? 2 : 1) : 0;
      if (s.stamps === 2) x.hit('D');
    },
  },
};

const week = (sat2) => ['일', '월', '화', '수', '목', sat2 ? '토' : '금', '토'];
const calendarRef = () => `<div class="cal-title">2월</div><div class="cal">${week(false).map((d) => `<div class="dow">${d}</div>`).join('')}${Array.from({ length: 28 }, (_, i) => `<div class="day">${i + 1}</div>`).join('')}</div><ul class="notes"><li>퇴실은 입실 다음 날부터 가능해요.</li><li>10일 입실, 12일 퇴실이면 2박이에요.</li></ul>`;

const calendar = {
  id: '03', name: '예약 달력', icon: '📅', type: '비교', rule: '퇴실일은 입실일보다 뒤, 박수는 그 차이예요',
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('보너스 하루', '2월에 30일이 있어요.', '이 달력의 2월은 28일까지예요.', '2월 30일에 체크인하러 왔는데 아직 안 왔대요.', '2월의 마지막 날짜를 확인해 보세요.'),
    B: bug('주말 복제', '요일 머리글에 토요일이 두 번 나와요.', '목요일 다음은 금요일이에요.', '불금이 사라졌어요. 돌려주세요.', '달력 맨 위의 요일을 차례로 읽어 보세요.'),
    C: bug('거꾸로 여행', '퇴실일이 입실일보다 빠른데 예약할 수 있어요.', '퇴실일이 빠르면 예약 버튼이 꺼져요.', '도착하기 전에 퇴실했습니다. 푹 쉬었어요.'),
    D: bug('공짜 숙박', '2박에서 1박으로 바꾸면 0박이 돼요.', '하루 차이면 1박이에요.', '하룻밤 잤는데 안 잔 걸로 해 주시네요.'),
  },
  init: () => ({ from: 10, to: 12, edit: 'to', zero: false, early: false }),
  live: (s) => ({ A: ['day-30'], B: ['dow-5', 'dow-6'], C: s.early && ['book'], D: s.zero && ['nights'] }),
  view(s, x) {
    const nights = s.to - s.from;
    const days = [...Array.from({ length: 28 }, (_, i) => i + 1), ...(x.b.A ? [30] : [])];
    const ok = nights > 0 || s.early;
    return `${row(btn('edit', 'from', `<small>입실</small>${s.from}일`, { cls: 'sm', on: s.edit === 'from' }), btn('edit', 'to', `<small>퇴실</small>${s.to}일`, { cls: 'sm', on: s.edit === 'to' }), out('nights', nights > 0 ? `<b>${s.zero ? 0 : nights}박</b>` : '<b>–</b>', 'nights'))}
      <div class="cal-title">2월</div><div class="cal">${week(x.b.B).map((d, i) => out(`dow-${i}`, d, 'dow')).join('')}
      ${days.map((d) => btn('day', d, d, { cls: `day${d === s.from || d === s.to ? ' pick' : d > s.from && d < s.to ? ' mid' : ''}`, aria: `${d}일` })).join('')}</div>
      ${btn('book', null, ok ? '예약하기' : '예약할 수 없는 날짜예요', { cls: `wide${ok ? ' main' : ' off'}` })}`;
  },
  ref: { label: '원본 달력', view: calendarRef },
  act: {
    edit(s, v, x) { s.edit = v; x.log(v === 'from' ? '입실 선택' : '퇴실 선택'); },
    day(s, v, x) {
      const before = s.to - s.from;
      x.log(`${s.edit === 'from' ? '입실' : '퇴실'} ${v}일`);
      if (s[s.edit] === Number(v)) { x.idle(); return; }
      s[s.edit] = Number(v);
      const now = s.to - s.from;
      s.zero = x.b.D && before === 2 && now === 1;
      s.early = x.b.C && now < 0;
      x.clear('C', 'D');
      if (s.zero) x.hit('D', `edit-${s.edit}`);
      if (s.early) x.hit('C', `edit-${s.edit}`);
    },
    book(s, _, x) {
      x.log('예약 누름');
      if (s.to - s.from > 0) { x.say('예약했어요! (구경용이에요)'); return; }
      if (x.b.C && s.early) { x.hit('C'); x.say('예약했어요! (구경용이에요)'); } else x.refuse('퇴실일은 입실일보다 뒤여야 해요.');
    },
  },
};

const seatMap = (sold, picked, live) => [1, 2, 3, 4].map((n) => {
  const label = `<b>A${n}</b><small>${sold.includes(n) && !picked.includes(n) ? '매진' : picked.includes(n) ? '선택' : '일반석'}</small>`;
  const cls = `seat${sold.includes(n) && !picked.includes(n) ? ' sold' : ''}`;
  return live ? btn('seat', n, label, { cls, on: picked.includes(n) }) : `<div class="o ${cls}">${label}</div>`;
}).join('');

const cinema = {
  id: '13', name: '영화관 좌석', icon: '🎬', type: '비교', rule: '빈 좌석만 고를 수 있고, 표에 그대로 찍혀요', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('투명 관객', '이미 팔린 A1 좌석이 선택돼요.', '매진 좌석은 고를 수 없어요.', '제 자리에 누가 앉아 있어요. 무릎은 따뜻하네요.', '매진된 좌석을 눌러 보세요.'),
    B: bug('엉뚱한 티켓', 'A3을 골랐는데 표에는 A4로 찍혀요.', '고른 좌석이 표에 그대로 찍혀요.', '옆자리 분이 제 팝콘의 주인이 됐어요.', 'A3을 고른 뒤 표를 확인해 보세요.'),
    C: bug('일반석의 배신', '한 자리만 해제했는데 다른 자리도 해제돼요.', '누른 좌석만 해제돼요.', '혼자 취소했는데 친구까지 집에 갔어요.'),
    D: bug('시간 여행자', '매진된 회차로 바꿔도 그대로 예매할 수 있어요.', '매진 회차는 좌석이 비워지고 예매가 꺼져요.', '매진된 영화를 과거의 저와 함께 봤습니다.'),
  },
  init: () => ({ show: 14, picked: [], gone: [] }),
  live(s, x) {
    const gone = s.gone.filter((g) => !s.picked.includes(g.n)); // each seat with the input that lost it
    const wrongName = x.b.B && s.picked.includes(3);
    return {
      A: s.picked.includes(1) && ['seat-1'],
      B: wrongName && ['ticket', 'seat-3'],
      // The ticket is a side effect of C and D, so it points at B while it shows B's wrong name.
      C: gone.length > 0 && [...gone.flatMap((g) => [`seat-${g.n}`, g.by]), !wrongName && 'ticket'],
      D: s.show === 18 && s.picked.length > 0 && ['book', !wrongName && 'ticket'],
    };
  },
  view(s, x) {
    const sold = s.show === 18 ? [1, 2, 3, 4] : [1];
    const names = [...s.picked].sort().map((n) => `A${x.b.B && n === 3 ? 4 : n}`).join(', ');
    const ok = s.picked.length > 0;
    return `${row(btn('show', 14, '14시', { on: s.show === 14 }), btn('show', 18, '18시 <small>매진</small>', { on: s.show === 18 }))}
      <div class="screenbar" aria-hidden="true">스크린</div><div class="seats">${seatMap(sold, s.picked, true)}</div>
      ${out('ticket', `<span>🎟️ 예매 내역 · ${s.show}시</span><b>${names || '좌석 없음'}</b>`, 'kv')}
      ${btn('book', null, ok ? '예매하기' : s.show === 18 ? '매진된 회차예요' : '좌석을 골라 주세요', { cls: `wide${ok ? ' main' : ' off'}` })}`;
  },
  ref: { label: '좌석 안내', view: () => `<div class="screenbar">14시 좌석표</div><div class="seats">${seatMap([1], [], false)}</div><ul class="notes"><li>A1은 이미 팔린 자리예요.</li><li>18시는 전 좌석 매진이라 예매할 수 없어요.</li><li>다시 누르면 그 자리만 해제돼요.</li></ul>` },
  act: {
    show(s, v, x) {
      x.log(`${v}시 회차`);
      s.show = Number(v);
      if (s.show !== 18) return;
      if (x.b.D && s.picked.length) { x.hit('D'); return; }
      Object.assign(s, { picked: [], gone: [] });
    },
    seat(s, v, x) {
      const n = Number(v);
      if (s.picked.includes(n)) {
        x.log(`A${n} 해제`);
        const others = s.picked.filter((m) => m !== n);
        s.picked = x.b.C ? [] : others;
        if (x.b.C && others.length) { const by = x.hit('C'); s.gone = [...s.gone, ...others.map((m) => ({ n: m, by }))]; }
        return;
      }
      x.log(`A${n} 선택`);
      if (s.show === 18) { x.refuse('매진된 회차예요.'); return; }
      if (n === 1 && !x.b.A) { x.refuse('이미 팔린 좌석이에요.'); return; }
      s.picked = [...s.picked, n];
      s.gone = s.gone.filter((g) => g.n !== n);
      if (n === 1) x.hit('A');
      if (n === 3 && x.b.B) x.hit('B');
    },
    book(s, _, x) {
      x.log('예매 누름');
      if (!s.picked.length || (s.show === 18 && !x.b.D)) { x.refuse('고른 좌석이 없어요.'); return; }
      if (s.show === 18) x.hit('D');
      x.say('예매했어요! (구경용이에요)');
    },
  },
};

const CITY = { snow: { name: '눈마을', icon: '❄️', sky: '눈', low: -3, high: 2, rain: 80, umb: true }, sun: { name: '해마을', icon: '☀️', sky: '맑음', low: 8, high: 17, rain: 0, umb: false } };
const deg = (n) => `${n < 0 ? '−' : ''}${Math.abs(n)}°`;

const weather = {
  id: '14', name: '일기예보', icon: '🌦️', type: '비교', rule: '날씨 카드는 관측표와 같아야 해요',
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('눈 오는 태양', '눈이 오는 도시에 해가 떠 있어요.', '눈 오는 날에는 눈 아이콘이 나와요.', '선크림 바르고 나갔다가 눈사람이 됐어요.', '눈마을의 날씨 그림을 관측표와 비교해 보세요.'),
    B: bug('거꾸로 기온', '최저 기온이 최고 기온보다 높아요.', '최저 기온이 최고 기온보다 낮아요.', '가장 추울 때가 제일 따뜻하대요. 반팔 입었습니다.', '눈마을의 최저와 최고 기온을 비교해 보세요.'),
    C: bug('젖은 확률', '강수 확률이 100%를 넘어요.', '강수 확률은 80%예요.', '120% 확률로 젖었습니다. 양말까지요.'),
    D: bug('어제의 우산', '맑은 도시로 바꿔도 우산 알림이 남아요.', '맑은 도시에서는 우산 알림이 사라져요.', '맑은 날 우산 쓰고 혼자 영화 찍었어요.'),
  },
  init: () => ({ city: 'snow', stuck: false }),
  live(s) {
    const snow = s.city === 'snow';
    return { A: snow && ['sky'], B: snow && ['temp'], C: snow && ['rain'], D: s.stuck && ['umb'] };
  },
  view(s, x) {
    const c = CITY[s.city];
    const snow = s.city === 'snow';
    const [low, high] = x.b.B && snow ? [c.high, c.low] : [c.low, c.high];
    return `${row(...Object.entries(CITY).map(([k, v]) => btn('city', k, v.name, { on: s.city === k })))}
      <div class="wx">${out('sky', `<span class="huge" aria-hidden="true">${x.b.A && snow ? '☀️' : c.icon}</span><small>${c.name}</small>`, 'wx-sky')}
      <div class="wx-side">${out('temp', `<span>최저</span><b>${deg(low)}</b><span>최고</span><b>${deg(high)}</b>`, 'kv')}${kv('rain', '강수 확률', `${x.b.C && snow ? 120 : c.rain}%`)}</div></div>
      ${out('umb', c.umb || s.stuck ? '☂️ <b>우산을 챙기세요!</b>' : '🙂 <b>우산은 필요 없어요</b>', `alert${c.umb || s.stuck ? ' is-on' : ''}`)}`;
  },
  ref: { label: '관측표', view: () => `<table class="tbl"><tr><th></th>${Object.values(CITY).map((c) => `<th>${c.name}</th>`).join('')}</tr>${[['날씨', (c) => `${c.icon} ${c.sky}`], ['최저', (c) => deg(c.low)], ['최고', (c) => deg(c.high)], ['강수 확률', (c) => `${c.rain}%`], ['우산', (c) => (c.umb ? '필요' : '필요 없음')]].map(([h, f]) => `<tr><th>${h}</th>${Object.values(CITY).map((c) => `<td>${f(c)}</td>`).join('')}</tr>`).join('')}</table>` },
  act: {
    city(s, v, x) {
      x.log(`${CITY[v].name} 선택`);
      const from = s.city;
      s.city = v;
      s.stuck = x.b.D && v === 'sun' && (from === 'snow' || s.stuck);
      if (s.stuck) x.hit('D');
    },
  },
};

const ROUTE = ['가람', '나루', '다솜', '라온'];
const subway = {
  id: '15', name: '지하철 노선도', icon: '🚇', type: '비교', rule: '지나는 역을 빠짐없이, 가는 방향 그대로 안내해요',
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('건너뛴 역', '경로에서 나루역이 빠졌어요.', '지나는 역이 모두 나와요.', '나루역 주민입니다. 저희 아직 있어요.', '경로에 나온 역을 노선도와 하나씩 맞춰 보세요.'),
    B: bug('반대편 종점', '방향 화살표가 출발역을 가리켜요.', '화살표는 도착역을 가리켜요.', '화살표 따라갔더니 다시 집이에요.', '출발과 도착 사이의 화살표를 보세요.'),
    C: bug('공짜 환승', '두 노선을 타는데 환승이 0회예요.', '다솜역에서 한 번 갈아타요.', '환승 없대서 앉아 있었는데 차고지네요.'),
    D: bug('돌아온 승객', '출발과 도착을 바꿔도 처음 타는 역이 그대로예요.', '출발역이 바뀌면 처음 타는 역도 바뀌어요.', '이미 도착했는데 도착하려면 돌아가래요.'),
  },
  init: () => ({ back: false, board: ROUTE[0] }),
  live: (s) => ({ A: ['path'], B: ['arrow'], C: ['trans'], D: s.board !== (s.back ? '라온' : '가람') && ['board'] }),
  view(s, x) {
    const path = s.back ? [...ROUTE].reverse() : ROUTE;
    return `${row(out('from', `<small>출발</small><b>${path[0]}</b>`, 'stop'), out('arrow', x.b.B ? '◀' : '▶', 'arrow'), out('to', `<small>도착</small><b>${path[3]}</b>`, 'stop'))}
      ${btn('swap', null, '⇄ 출발·도착 바꾸기', { cls: 'wide' })}
      ${out('path', `<small>지나는 역</small><div class="path">${path.filter((p) => !(x.b.A && p === '나루')).map((p) => `<b>${p}</b>`).join('<i>·</i>')}</div>`)}
      ${row(kv('board', '처음 타는 역', s.board), kv('trans', '환승', x.b.C ? '0회' : '1회'))}`;
  },
  ref: { label: '노선도', view: () => `<svg viewBox="0 0 300 150" class="map" role="img" aria-label="1호선은 가람, 나루, 다솜. 2호선은 다솜, 라온. 다솜역에서 환승"><path d="M35 50H195" stroke="#3B82C4" stroke-width="9"/><path d="M195 50V118H265" stroke="#E8833A" stroke-width="9" fill="none"/><g fill="#fff" stroke="#1E1B18" stroke-width="4"><circle cx="35" cy="50" r="9"/><circle cx="115" cy="50" r="9"/><circle cx="195" cy="50" r="13"/><circle cx="265" cy="118" r="9"/></g><g font-size="16" font-weight="800" text-anchor="middle" fill="#1E1B18"><text x="35" y="30">가람</text><text x="115" y="30">나루</text><text x="195" y="28">다솜</text><text x="265" y="100">라온</text></g><g font-size="12" font-weight="700"><text x="60" y="74" fill="#1D5E86">1호선</text><text x="208" y="138" fill="#9A4A12">2호선</text><text x="214" y="55" fill="#1E1B18">환승역</text></g></svg><ul class="notes"><li>노선이 바뀌면 환승 1회예요.</li></ul>` },
  act: {
    swap(s, _, x) {
      x.log('출발·도착 바꾸기');
      s.back = !s.back;
      const right = s.back ? '라온' : '가람';
      if (!x.b.D) s.board = right;
      else if (s.board !== right) x.hit('D');
    },
  },
};

// Drawn instead of emoji: shirt emoji colours differ between platforms.
const shirt = (fill) => `<svg viewBox="0 0 32 28" class="shirt" aria-hidden="true"><path d="M10 2 2 7l3 7 4-2v14h14V12l4 2 3-7-8-5q-6 5-12 0Z" fill="${fill}" stroke="#1E1B18" stroke-width="2" stroke-linejoin="round"/></svg>`;
const CLOTHES = { white: { icon: shirt('#fff'), name: '흰 셔츠' }, color: { icon: shirt('#F06FA0'), name: '분홍 셔츠' }, knit: { icon: '🧶', name: '니트' }, sock: { icon: '🧦', name: '양말' } };
const laundry = {
  id: '18', name: '빨래 분류', icon: '🧺', type: '비교', rule: '세탁 규칙과 안내가 같아야 해요', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'ABC', 'ABD'],
  bugs: {
    A: bug('끓는 냉수', '냉수를 골랐는데 90°C가 나와요.', '냉수는 20°C예요.', '냉수에 빨았는데 셔츠가 인형 옷이 됐어요.', '냉수를 누르고 온도를 확인해 보세요.'),
    B: bug('불사조 니트', '건조하면 안 되는 니트에 건조 가능이라고 나와요.', '니트는 건조 금지예요.', '니트가 컵받침이 됐어요. 쓸모는 있네요.', '니트를 넣고 건조 안내를 확인해 보세요.'),
    C: bug('홀로 남은 양말', '양말 두 짝을 넣었는데 한 짝만 적혀요.', '양말은 두 짝으로 적혀요.', '한 짝은 또 어디로 갔을까요. 늘 이래요.'),
    D: bug('물든 기억', '흰옷과 색옷을 나눠도 섞였다는 경고가 남아요.', '나눠 담으면 경고가 사라져요.', '이미 헤어졌는데 자꾸 둘이 같이 있대요.'),
  },
  init: () => ({ cold: false, tub: [], stuck: false }),
  live: (s) => ({ A: s.cold && ['temp'], B: s.tub.includes('knit') && ['li-knit'], C: s.tub.includes('sock') && ['li-sock'], D: s.stuck && ['warn'] }),
  view(s, x) {
    const text = { white: '흰옷', color: '색옷', knit: `건조 ${x.b.B ? '가능' : '금지'}`, sock: x.b.C ? '한 짝' : '두 짝' };
    const mixed = s.stuck || (s.tub.includes('white') && s.tub.includes('color'));
    return `${row(btn('water', 'cold', '냉수', { on: s.cold }), btn('water', 'warm', '온수', { on: !s.cold }), out('temp', `<b>${s.cold ? (x.b.A ? 90 : 20) : 40}°C</b>`, 'nights'))}
      <div class="grid4">${Object.entries(CLOTHES).map(([k, c]) => btn('wear', k, `<span class="big" aria-hidden="true">${c.icon}</span><small>${c.name}</small>`, { cls: 'tall sm', on: s.tub.includes(k) })).join('')}</div>
      <div class="tub"><small>세탁 목록</small>${s.tub.length ? s.tub.map((k) => out(`li-${k}`, `<span>${CLOTHES[k].icon} ${CLOTHES[k].name}</span><b>${text[k]}</b>`, 'kv')).join('') : '<p>옷을 눌러 담으세요.</p>'}</div>
      ${out('warn', mixed ? '⚠️ <b>흰옷과 색옷이 섞였어요!</b>' : '🙂 <b>색이 섞이지 않았어요</b>', `alert${mixed ? ' is-on' : ''}`)}`;
  },
  ref: { label: '세탁 규칙', view: () => `<table class="tbl"><tr><th>냉수</th><td>20°C</td></tr><tr><th>온수</th><td>40°C</td></tr><tr><th>🧶 니트</th><td>건조 금지</td></tr><tr><th>🧦 양말</th><td>한 켤레 = 두 짝</td></tr><tr><th>흰옷 + 색옷</th><td>섞이면 경고</td></tr></table>` },
  act: {
    water(s, v, x) { s.cold = v === 'cold'; x.log(s.cold ? '냉수 선택' : '온수 선택'); if (s.cold && x.b.A) x.hit('A'); },
    wear(s, v, x) {
      const put = !s.tub.includes(v);
      const wasMixed = s.tub.includes('white') && s.tub.includes('color');
      x.log(`${CLOTHES[v].name} ${put ? '넣기' : '빼기'}`);
      s.tub = put ? [...s.tub, v] : s.tub.filter((k) => k !== v);
      const key = { knit: 'B', sock: 'C' }[v];
      if (key && x.b[key] && put) x.hit(key);
      if (v !== 'white' && v !== 'color') return;
      if (x.b.D && wasMixed && !put) { s.stuck = true; x.hit('D'); } else if (put && s.tub.includes('white') && s.tub.includes('color')) s.stuck = false;
    },
  },
};

const FOOD = { top: ['윗빵', 'f-top'], lettuce: ['양상추', 'f-lettuce'], cheese: ['치즈', 'f-cheese'], base: ['아랫빵', 'f-base'] };
const layer = (k) => `<div class="food ${FOOD[k][1]}">${FOOD[k][0]}</div>`;
const sandwich = {
  id: '24', name: '샌드위치 가게', icon: '🥪', type: '비교', rule: '고른 재료가 맨 위에 쌓이고, 빼기는 맨 위부터', needsAction: true,
  combos: ['AB', 'AC', 'BD'],
  bugs: {
    A: bug('채소 변신', '양상추를 골랐는데 치즈가 올라가요.', '고른 재료가 올라가요.', '채소 먹겠다는 다짐이 치즈로 바뀌었어요.', '양상추를 올려 보세요.'),
    B: bug('뒤집힌 식빵', '윗빵이 맨 아래로 들어가요.', '윗빵은 맨 위에 올라가요.', '재료를 손으로 들고 먹었어요. 신선하네요.', '윗빵을 올려 보세요.'),
    C: bug('바닥부터 한입', '맨 위 빼기를 눌렀는데 맨 아래가 빠져요.', '맨 위 재료가 빠져요.', '바닥이 사라져서 무릎으로 받쳤어요.'),
    D: bug('알레르기 주의', '뺀 재료가 포장 후 단면에 다시 나와요.', '단면에는 지금 쌓인 재료만 보여요.', '뺐다면서요. 치즈가 저를 보고 웃고 있어요.'),
  },
  // Each layer remembers the bug that put it there.
  init: () => ({ stack: [{ k: 'base' }], lost: false, removed: null, cut: null, ghost: false }),
  live(s) {
    const layers = (ok) => s.stack.flatMap((f, i) => (ok(f) ? [`layer-${i}`] : []));
    const of = (k) => s.stack.some((f) => f.bug === k) && layers((f) => f.bug === k);
    // C is the missing bottom: the whole stack shows it, including the layers that fill it.
    return { A: of('A'), B: of('B'), C: s.lost && ['stack', ...layers((f) => !f.bug)], D: s.ghost && s.cut && ['cut'] };
  },
  view: (s) => `
    <div class="shop">${out('stack', s.stack.length ? [...s.stack].reverse().map((f, i) => out(`layer-${s.stack.length - 1 - i}`, layer(f.k), 'bare')).join('') : '<small>비어 있음</small>', 'stack')}
      ${out('cut', `<small>포장 단면</small>${s.cut ? [...s.cut].reverse().map(layer).join('') : '<p>아직 포장 전</p>'}`, 'stack')}</div>
    ${row(...['lettuce', 'cheese', 'top'].map((k) => btn('add', k, FOOD[k][0])))}
    ${row(btn('pop', null, '맨 위 빼기'), btn('wrap', null, '포장하기'))}`,
  ref: { label: '주문 그림', view: () => `<div class="stack order">${['top', 'cheese', 'lettuce', 'base'].map(layer).join('')}</div><ul class="notes"><li>아래부터 아랫빵, 양상추, 치즈, 윗빵 순서예요.</li><li>뺀 재료는 포장에 들어가지 않아요.</li></ul>` },
  act: {
    add(s, v, x) {
      x.log(`${FOOD[v][0]} 올리기`);
      if (s.stack.length >= 6) { x.refuse('더 쌓으면 무너져요!'); return; }
      s.cut = null;
      const under = x.b.B && v === 'top' && s.stack.some((f) => f.k !== 'top');
      if (under) s.stack = [{ k: 'top', bug: 'B' }, ...s.stack];
      else if (x.b.A && v === 'lettuce') s.stack = [...s.stack, { k: 'cheese', bug: 'A' }];
      else s.stack = [...s.stack, { k: v }];
      if (under) x.hit('B');
      if (x.b.A && v === 'lettuce') x.hit('A');
    },
    pop(s, _, x) {
      x.log('맨 위 빼기');
      if (s.stack.length < 2) { x.refuse('뺄 재료가 없어요.'); return; }
      s.cut = null;
      if (x.b.C && s.stack.some((f) => f.k !== s.stack[0].k)) {
        s.stack = s.stack.slice(1);
        s.lost = true;
        x.hit('C');
        return;
      }
      s.removed = s.stack[s.stack.length - 1].k;
      s.stack = s.stack.slice(0, -1);
    },
    wrap(s, _, x) {
      x.log('포장하기');
      s.ghost = x.b.D && !!s.removed;
      s.cut = s.stack.map((f) => f.k);
      if (s.ghost) { s.cut.push(s.removed); x.hit('D', 'pop'); }
    },
  },
};
export default [login, poster, calendar, cinema, weather, subway, laundry, sandwich];
