// Stages solved by checking a result against simple arithmetic.
import { btn, out, kv, row, won, bug } from './kit.js';

const DRINKS = { water: { name: '물', icon: '💧', price: 500 }, juice: { name: '주스', icon: '🧃', price: 700 } };

const vending = {
  id: '05', name: '자판기', icon: '🥤', type: '계산', rule: '넣은 만큼 쌓이고, 누른 음료가 나와요', needsAction: true,
  combos: ['AB', 'AC', 'BD'],
  bugs: {
    A: bug('환전 마술', '100원을 넣었는데 잔액이 500원 늘었어요.', '100원을 넣으면 잔액도 100원 늘어요.', '100원이 500원이 됐어요. 전 재산을 넣는 중입니다.', '100원 동전을 넣고 잔액을 보세요.'),
    B: bug('복불복 음료', '물을 눌렀는데 주스가 나와요.', '누른 음료가 그대로 나와요.', '물 먹이려다 주스 먹였네요. 화분이 달콤해졌어요.', '돈을 넣고 물을 뽑아 보세요.'),
    C: bug('외상 환영', '잔액이 모자라도 주스가 나와요.', '잔액이 모자라면 아무것도 나오지 않아요.', '지갑 없이 왔다가 단골이 됐습니다.'),
    D: bug('무한 환불', '반환을 한 번 더 누르면 같은 금액이 또 나와요.', '돌려줄 돈이 없으면 아무것도 나오지 않아요.', '퇴사했습니다. 자판기 덕분이에요.'),
  },
  // `extra` is the surplus from A still in the balance, `paid` tells that it was paid out.
  init: () => ({ bal: 0, item: '', coins: [], last: 0, extra: 0, paid: false, tray: null, again: false }),
  live: (s) => ({
    A: [s.extra > 0 && 'bal', s.paid && 'coins'],
    B: s.tray === 'B' && ['tray'],
    C: s.tray === 'C' && ['tray'],
    D: s.again && ['coins'],
  }),
  view: (s) => `
    <div class="vend">
      ${kv('bal', '잔액', won(s.bal), 'led2')}
      ${row(...Object.entries(DRINKS).map(([k, d]) => btn('buy', k, `<span class="big" aria-hidden="true">${d.icon}</span>${d.name}<small>${won(d.price)}</small>`, { cls: 'tall' })))}
      ${row(btn('coin', 100, '🪙 100원'), btn('coin', 500, '🪙 500원'), btn('back', null, '반환'))}
      ${row(out('tray', `<span>배출구</span><b>${s.item ? `${DRINKS[s.item].icon} ${DRINKS[s.item].name}` : '비어 있음'}</b>`, 'slot'),
    out('coins', `<span>동전 반환구</span><b>${s.coins.length ? s.coins.map(won).join(' + ') : '비어 있음'}</b>`, 'slot'))}
    </div>`,
  act: {
    coin(s, v, x) {
      x.log(`${v}원 넣음`);
      const wrong = x.b.A && v === '100';
      s.bal += wrong ? 500 : Number(v);
      Object.assign(s, { coins: [], last: 0, paid: false, again: false });
      if (wrong) { s.extra += 400; x.hit('A'); }
    },
    buy(s, v, x) {
      x.log(`${DRINKS[v].name} 누름`);
      const poor = s.bal < DRINKS[v].price;
      if (poor && !(x.b.C && v === 'juice')) { x.refuse(`잔액이 부족해요. ${DRINKS[v].name}은(는) ${won(DRINKS[v].price)}이에요.`); return; }
      s.bal = poor ? s.bal : s.bal - DRINKS[v].price;
      s.extra = Math.min(s.extra, s.bal);
      s.item = x.b.B && v === 'water' ? 'juice' : v;
      s.tray = poor ? 'C' : s.item !== v ? 'B' : null;
      if (s.tray) x.hit(s.tray);
    },
    back(s, _, x) {
      x.log('반환 누름');
      if (s.bal > 0) { s.coins = [s.bal]; s.last = s.bal; s.bal = 0; s.paid = s.extra > 0; s.extra = 0; s.again = false; return; }
      if (x.b.D && s.last) { s.coins = [...s.coins, s.last].slice(-3); s.again = true; x.hit('D'); return; }
      x.refuse('돌려드릴 돈이 없어요.');
    },
  },
};


const PRICE = 6000;
const MAX_QTY = 9;
const delivery = {
  id: '04', name: '배달 주문', icon: '🛵', type: '계산', rule: '떡볶이 6,000원 · 배송비 2,000원(상품 1만 원부터 무료) · 쿠폰 −3,000원', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'ABC', 'ACD'],
  bugs: {
    A: bug('기부 천사 쿠폰', '쿠폰을 썼는데 총액이 올라갔어요.', '쿠폰을 쓰면 총액이 3,000원 줄어요.', '쿠폰 썼는데 돈을 더 냈어요! 좋은 일에 쓰이길.', '쿠폰을 적용하고 총액을 보세요.'),
    B: bug('두 배로 담기', '+를 한 번 눌렀는데 두 개가 늘어요.', '+를 누르면 한 개씩 늘어요.', '혼자 먹으려 했는데 잔치가 열렸습니다.', '수량 + 버튼을 눌러 보세요.'),
    C: bug('단무지 산더미', '단무지를 빼 달라고 했는데 추가로 적혀요.', '요청한 그대로 주문서에 적혀요.', '문을 열었더니 단무지가 먼저 들어왔어요.'),
    D: bug('유령 배송비', '상품이 1만 원 아래로 내려가도 배송이 무료예요.', '1만 원이 안 되면 배송비 2,000원이 붙어요.', '하나만 시켰는데 공짜로 오셨네요. 기사님 죄송해요.'),
  },
  init: () => ({ qty: 1, coupon: false, pickle: false, free: false, jump: false }),
  live: (s, x) => ({
    A: s.coupon && ['total', 'cline'],
    B: s.jump && ['qty'],
    C: s.pickle && ['memo'],
    // The total is a side effect of D, so it points at A while the coupon is wrong.
    D: s.free && ['fee', !(x.b.A && s.coupon) && 'total'],
  }),
  view(s, x) {
    const goods = s.qty * PRICE;
    const fee = goods >= 10000 || s.free ? 0 : 2000;
    const total = goods + fee + (s.coupon ? (x.b.A ? 3000 : -3000) : 0);
    return `
      <div class="qty"><span class="big" aria-hidden="true">🍲</span>${btn('minus', null, '−', { aria: '수량 빼기' })}${out('qty', `<b>${s.qty}</b>개`, 'nights')}${btn('plus', null, '+', { aria: '수량 더하기' })}</div>
      ${row(...[1, 2, 3].map((n) => btn('pick', n, `${n}개`, { cls: 'sm', on: s.qty === n })))}
      ${row(btn('coupon', null, `<i class="cb" aria-hidden="true">${s.coupon ? '✓' : ''}</i> 쿠폰`, { cls: 'sm', on: s.coupon }), btn('pickle', null, `<i class="cb" aria-hidden="true">${s.pickle ? '✓' : ''}</i> 단무지 빼기`, { cls: 'sm', on: s.pickle }))}
      <div class="bill">${kv('goods', '상품', won(goods))}${kv('fee', '배송비', fee ? won(fee) : '무료')}${kv('cline', '쿠폰', s.coupon ? won(-3000) : '–')}
      ${kv('memo', '요청', s.pickle ? (x.b.C ? '단무지 추가' : '단무지 빼기') : '없음')}${kv('total', '총액', won(total), 'led2')}</div>`;
  },
  act: {
    plus(s, _, x) {
      x.log('수량 +');
      if (s.qty === MAX_QTY) { x.refuse(`최대 ${MAX_QTY}개까지 담을 수 있어요.`); return; }
      // One step below the limit the normal result is the same, so nothing is wrong there.
      const jump = x.b.B && s.qty + 2 <= MAX_QTY;
      setQty(s, x, s.qty + (jump ? 2 : 1));
      if (jump) { s.jump = true; x.hit('B'); }
    },
    minus(s, _, x) { x.log('수량 −'); if (s.qty === 1) { x.refuse('한 개는 담아야 해요.'); return; } setQty(s, x, s.qty - 1); },
    pick(s, v, x) { x.log(`${v}개 선택`); setQty(s, x, Number(v)); s.jump = false; },
    coupon(s, _, x) { s.coupon = !s.coupon; x.log(s.coupon ? '쿠폰 적용' : '쿠폰 해제'); if (s.coupon && x.b.A) x.hit('A'); },
    pickle(s, _, x) { s.pickle = !s.pickle; x.log(s.pickle ? '단무지 빼기 켬' : '단무지 빼기 끔'); if (s.pickle && x.b.C) x.hit('C'); },
  },
};
function setQty(s, x, qty) {
  if (qty === s.qty) { x.idle(); return; } // nothing changed on screen, so nothing changes for reports
  const before = s.qty * PRICE;
  const low = qty * PRICE < 10000;
  s.qty = qty;
  s.jump = false;
  if (!low) s.free = false;
  else if (x.b.D && before >= 10000) { s.free = true; x.hit('D'); }
}

const atm = {
  id: '09', name: 'ATM', icon: '🏧', type: '계산', rule: '찾은 만큼 만 원권이 나오고 잔액이 줄어요', needsAction: true,
  combos: ['AB', 'AC', 'AD', 'BC', 'CD', 'ABC', 'ACD'],
  bugs: {
    A: bug('한 장 어디 갔지?', '5만 원을 찾았는데 만 원권이 네 장만 나와요.', '5만 원이면 만 원권 다섯 장이 나와요.', '한 장은 기계가 수고비로 가져갔나 봐요.', '5만 원을 찾고 지폐를 세어 보세요.'),
    B: bug('거절은 거절한다', '명세표를 안 받겠다고 했는데 나와요.', '아니요를 누르면 명세표가 나오지 않아요.', '괜찮다는데도 꼭 챙겨 주네요. 할머니 같아요.', '명세표를 거절해 보세요.'),
    C: bug('인출 재테크', '돈을 찾았는데 잔액이 늘어요.', '찾은 만큼 잔액이 줄어요.', '돈을 쓸수록 부자가 됩니다. 비결은 비밀이에요.'),
    D: bug('과거의 영수증', '명세표에 이번이 아닌 직전 금액이 찍혀요.', '이번에 찾은 금액이 찍혀요.', '영수증이 아직 지난번 일을 못 잊었어요.'),
  },
  init: () => ({ bal: 100000, prev: null, last: 20000, amount: 0, bills: 0, ask: false, receipt: '', fewer: false, richer: false, slip: null }),
  live: (s) => ({ A: s.fewer && ['bills'], B: s.slip === 'B' && ['receipt'], C: s.richer && ['bal'], D: s.slip === 'D' && ['receipt'] }),
  view: (s) => `
    ${out('bal', `<span>잔액${s.prev === null ? '' : ` <small>(거래 전 ${won(s.prev)})</small>`}</span><b>${won(s.bal)}</b>`, 'kv led2')}
    <p class="memo">직전 거래: ${won(s.last)} 출금</p>
    ${row(btn('take', 20000, '2만 원 찾기'), btn('take', 50000, '5만 원 찾기'))}
    ${out('bills', `<span>지폐 나오는 곳</span><div class="bills">${s.bills ? '<i>만원</i>'.repeat(s.bills) : '<b>비어 있음</b>'}</div>`, 'slot')}
    <div class="askbox${s.ask ? ' is-on' : ''}"><span>명세표를 출력할까요?</span>${row(btn('print', 'yes', '예', { cls: 'sm' }), btn('print', 'no', '아니요', { cls: 'sm' }))}</div>
    ${out('receipt', `<span>🧾 명세표</span><b>${s.receipt || '없음'}</b>`, 'kv')}`,
  act: {
    take(s, v, x) {
      const n = Number(v);
      x.log(`${n / 10000}만 원 찾기`);
      if (s.ask) { x.refuse('명세표 출력 여부를 먼저 골라 주세요.'); return; }
      if (s.bal < n) { x.refuse('잔액이 부족해요.'); return; }
      const fewer = x.b.A && n === 50000;
      const richer = x.b.C && n === 20000;
      Object.assign(s, { prev: s.bal, bal: richer ? s.bal + n : s.bal - n, amount: n, bills: n / 10000 - (fewer ? 1 : 0), ask: true, receipt: '', fewer, slip: null });
      if (fewer) x.hit('A');
      if (richer) { s.richer = true; x.hit('C'); } // never cleared: the balance stays wrong
    },
    print(s, v, x) {
      x.log(v === 'yes' ? '명세표 예' : '명세표 아니요');
      if (!s.ask) { x.refuse('먼저 돈을 찾아 주세요.'); return; }
      const old = x.b.D && v === 'yes' && s.last !== s.amount;
      if (v === 'yes' || x.b.B) s.receipt = `출금 ${won(old ? s.last : s.amount)}`;
      s.slip = old ? 'D' : v === 'no' && x.b.B ? 'B' : null;
      if (s.slip) x.hit(s.slip);
      s.last = s.amount;
      s.ask = false;
    },
  },
};

const LOAD = { 2: ['🏋️', '아령'], 3: ['📚', '책'], 6: ['🪨', '돌'] };
const kg = (n) => `${n < 0 ? '−' : ''}${Math.abs(n)}kg`;
const bag = {
  id: '17', name: '여행 가방', icon: '🧳', type: '계산', rule: '빈 가방 1kg, 저울이 5kg을 넘으면 초과예요', needsAction: true,
  combos: ['AB', 'BC', 'BD'],
  bugs: {
    A: bug('깃털 아령', '2kg 아령을 넣어도 무게가 늘지 않아요.', '아령을 넣으면 2kg 늘어요.', '아령이 다이어트에 성공했대요. 비결 좀요.', '아령을 넣고 저울을 보세요.'),
    B: bug('과적 환영', '제한보다 무거운데 통과라고 나와요.', '5kg을 넘으면 초과라고 나와요.', '돌을 들고 탔습니다. 비행기가 조금 낮게 나네요.', '가장 무거운 물건을 넣어 보세요.'),
    C: bug('뺄수록 무겁다', '물건을 꺼냈는데 무게가 늘어요.', '꺼낸 만큼 무게가 줄어요.', '짐을 다 뺐더니 가방을 못 들겠어요.'),
    D: bug('가방값 두 번', '빈 가방에서 영점을 맞춰도 책을 넣으면 가방 무게가 더해져요.', '영점을 맞추면 물건 무게만 나와요.', '책 세 권 넣었는데 가방이 자기도 세어 달래요.'),
  },
  // light: the dumbbell is inside but not weighed. heavier, tare: the scale is off until the next zeroing.
  init: () => ({ w: 1, prev: null, load: [], zeroed: false, heavy: false, light: false, heavier: false, tare: false }),
  live: (s) => ({ A: s.light && ['scale'], B: s.heavy && s.w > 5 && ['pass'], C: s.heavier && ['scale'], D: s.tare && ['scale'] }),
  view(s, x) {
    const pass = s.w <= 5 || (x.b.B && s.heavy);
    return `
    <div class="bagpic" aria-hidden="true"><span class="huge">🧳</span><b>${s.load.map((k) => LOAD[k][0]).join(' ') || '빈 가방'}</b></div>
    ${row(out('scale', `<span>저울${s.prev === null ? '' : ` <small>(직전 ${kg(s.prev)})</small>`}</span><b>${kg(s.w)}</b>`, 'kv led2'), out('pass', `<b>${pass ? '✅ 통과' : '⛔ 초과'}</b>`, 'nights'))}
    <div class="row">${Object.entries(LOAD).map(([k, [icon, name]]) => btn('load', k, `<span class="big" aria-hidden="true">${icon}</span>${name} ${k}kg<small>${s.load.includes(k) ? '꺼내기' : '넣기'}</small>`, { cls: 'tall sm', on: s.load.includes(k) })).join('')}</div>
    ${btn('zero', null, '저울 영점 맞추기', { cls: 'wide' })}`;
  },
  act: {
    load(s, k, x) {
      const put = !s.load.includes(k);
      const n = Number(k);
      x.log(`${LOAD[k][1]} ${put ? '넣기' : '꺼내기'}`);
      s.prev = s.w;
      let other = false; // this input already shows another bug
      if (put) {
        s.load = [...s.load, k];
        if (x.b.A && k === '2') { s.light = true; x.hit('A'); } else if (x.b.D && k === '3' && s.zeroed) {
          s.w += n + 1;
          s.zeroed = false;
          s.tare = true;
          other = true;
          x.hit('D', 'zero');
        } else s.w += n;
        if (k === '6') s.heavy = true;
      } else {
        s.load = s.load.filter((m) => m !== k);
        if (k === '6') s.heavy = false;
        if (x.b.C) { s.w += n; s.heavier = true; other = true; x.hit('C'); } else if (!(s.light && k === '2')) s.w -= n;
        if (k === '2') s.light = false;
      }
      // B shows once the limit is crossed, whichever item does it. One input never stands for two bugs.
      if (!x.b.B || !s.heavy || s.w <= 5 || (k !== '6' && s.prev > 5)) return;
      if (other) x.blame(null, 'B', 'load-6'); else x.hit('B', 'load-6');
    },
    zero(s, _, x) {
      x.log('영점 맞추기');
      if (!s.load.length) s.zeroed = true;
      s.prev = null;
      Object.assign(s, { w: 0, light: false, heavier: false, tare: false });
    },
  },
};

const CARS = { 1: ['🚗', '1234'], 2: ['🚙', '5678'], 3: ['🚕', '9012'] };
const car = (k) => `${CARS[k][0]} ${CARS[k][1]}`;
const parking = {
  id: '21', name: '주차장 차단기', icon: '🅿️', type: '계산', rule: '자리는 두 칸, 만차면 입구가 닫혀 있어요', needsAction: true,
  combos: ['AB', 'AC', 'BD', 'CD'],
  bugs: {
    A: bug('만차의 여유', '자리가 없는데 입구가 열려요.', '만차면 입구가 열리지 않아요.', '들어가긴 했는데 세 바퀴째 드라이브 중이에요.', '만차일 때 입차를 눌러 보세요.'),
    B: bug('후진 요금소', '차가 나갔는데 남은 자리가 줄어요.', '차가 나가면 남은 자리가 하나 늘어요.', '나갈수록 좁아지는 신기한 주차장.', '차를 내보내고 남은 자리를 보세요.'),
    C: bug('유령 차량', '빈 주차장에서 차가 나와요.', '차가 없으면 아무도 나오지 않아요.', '아무도 없는 차가 지나가며 인사했어요.'),
    D: bug('단골 차별', '나갔던 차가 다시 들어오면 중복 입차라고 막아요.', '나갔던 차는 다시 들어올 수 있어요.', '아까 나갔는데요. 저 아직 안에 있대요.'),
  },
  init: () => ({ lot: ['1', '2'], left: 0, wait: ['3'], gone: [], gate: '닫힘', exit: '', warn: '', wrong: null, drift: false }),
  live: (s) => ({
    A: s.wrong === 'A' && ['gate'],
    B: s.drift && ['left'],
    C: s.wrong === 'C' && ['exit'],
    D: s.wrong === 'D' && ['warn', 'gate'],
  }),
  view: (s) => `
    ${row(btn('scene', 'full', '만차에서 시작', { cls: 'sm' }), btn('scene', 'empty', '빈 곳에서 시작', { cls: 'sm' }))}
    <div class="lot">${[0, 1].map((i) => `<div class="bay">${s.lot[i] ? `<span class="big">${CARS[s.lot[i]][0]}</span><small>${CARS[s.lot[i]][1]}</small>` : '<small>빈자리</small>'}</div>`).join('')}</div>
    ${row(kv('left', '남은 자리', s.left < 0 ? `−${-s.left}` : s.left), kv('gate', '입구', s.gate))}
    ${row(out('exit', `<span>나온 차</span><b>${s.exit || '없음'}</b>`, 'slot'), out('warn', `<span>안내판</span><b>${s.warn || '정상 운영 중'}</b>`, 'slot'))}
    ${row(btn('enter', null, `입차<small>${s.wait.length ? car(s.wait[0]) : '대기 없음'}</small>`, { cls: 'tall sm' }), btn('leave', null, `출차<small>${s.lot.length ? car(s.lot[s.lot.length - 1]) : '차 없음'}</small>`, { cls: 'tall sm' }))}`,
  act: {
    scene(s, v, x) {
      x.log(v === 'full' ? '만차에서 시작' : '빈 곳에서 시작');
      Object.assign(s, { lot: v === 'full' ? ['1', '2'] : [], left: v === 'full' ? 0 : 2, wait: v === 'full' ? ['3'] : ['1', '2', '3'], gone: [], gate: '닫힘', exit: '', warn: '', wrong: null, drift: false });
    },
    enter(s, _, x) {
      x.log('입차 누름');
      Object.assign(s, { gate: '닫힘', exit: '', warn: '', wrong: null });
      const k = s.wait[0];
      if (s.lot.length === 2) {
        s.warn = '만차';
        if (x.b.A) { s.gate = '열림'; s.wrong = 'A'; x.hit('A'); }
        return;
      }
      if (!k) { x.say('기다리는 차가 없어요.'); return; }
      if (x.b.D && s.gone.includes(k)) { s.warn = `${CARS[k][1]} 중복 입차`; s.wrong = 'D'; x.hit('D'); return; }
      s.wait = s.wait.slice(1);
      s.lot = [...s.lot, k];
      s.left -= 1;
      s.gate = '열림';
    },
    leave(s, _, x) {
      x.log('출차 누름');
      Object.assign(s, { gate: '닫힘', exit: '', warn: '', wrong: null });
      const k = s.lot[s.lot.length - 1];
      if (!k) {
        if (x.b.C) { s.exit = '👻 ????'; s.wrong = 'C'; x.hit('C'); } else x.say('나갈 차가 없어요.');
        return;
      }
      s.lot = s.lot.slice(0, -1);
      s.wait = [k, ...s.wait];
      s.gone = [...s.gone, k];
      s.exit = car(k);
      s.left += x.b.B ? -1 : 1;
      if (x.b.B) { s.drift = true; x.hit('B'); }
    },
  },
};

export default [delivery, vending, atm, bag, parking];
