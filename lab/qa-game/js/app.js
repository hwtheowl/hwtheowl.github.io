// Screens, input routing and the play loop.
import { STAGES, BUG_IDS, stageById } from './stages/index.js';
import { Scene } from './scene.js';
import { ROUNDS, DIFFS, createRun, makeRun, current, triesLeft, judge, finishStage, summary } from './rules.js';
import { openSave, parseSave, serialize } from './save.js';
import { morph, ask } from './dom.js';

const root = document.getElementById('app');
const save = openSave(BUG_IDS, () => window.localStorage);
const TOTAL = BUG_IDS.size;
const TIER = { A: 'EASY부터', B: 'EASY부터', C: 'NORMAL부터', D: 'HARD 전용' };

const game = {
  screen: 'main', // main | play | result | final | codex
  diff: 'normal',
  run: null,
  scene: null,
  practice: 0, // 0 = off, 1..4 = tutorial step
  practiceHint: false,
  report: false,
  peek: false,
  hint: '',
  modal: 0,
  codexFrom: 'main',
  scroll: 0,
};

// ---------------------------------------------------------------- feedback
const toastEl = Object.assign(document.createElement('div'), { className: 'toast' });
toastEl.setAttribute('role', 'status');
document.body.appendChild(toastEl);
let toastTimer;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

async function dialog(html, opts) {
  game.modal += 1;
  const answer = await ask(html, opts);
  game.modal -= 1;
  return answer;
}

// ---------------------------------------------------------------- markup
const BOOK = '<svg class="ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
const BUG = '<svg class="ico" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8.2a3 3 0 0 1 6 0"/><rect x="7" y="8.2" width="10" height="11.3" rx="5"/><path d="M12 10v9M4.2 12h2.8M17 12h2.8M4.8 16.6l2.4-.9M19.2 16.6l-2.4-.9M7.6 7.4 5.6 5.8M16.4 7.4l2-1.6"/></svg>';
const SPARK = '<path d="M12 2c1 5 3 8 10 10-7 2-9 5-10 10-1-5-3-8-10-10 7-2 9-5 10-10Z" fill="currentColor"/>';
const ARROW = '<span class="cta-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17"><path d="M5 12h13M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const two = (n) => String(n).padStart(2, '0');
const lives = (run) => `♥ ${triesLeft(run)}/${DIFFS[run.diff].tries}`;
const unsaved = () => (save.failed ? '<span class="unsaved">저장 안 됨</span>' : '');
const codexCount = () => `<span>도감 <b>${save.found.size}/${TOTAL}</b></span>${unsaved()}`;
const brand = '<span class="brand"><span class="brand-mark" aria-hidden="true">?</span><span>뭔가 이상한데?</span></span>';

function mainView() {
  const teaserKey = (n, wide) => `<div class="tkey${wide ? ' tkey--wide' : ''}"><span class="tdot"></span>${n}</div>`;
  return `<main class="screen s-main is-active" data-id="main">
    <header class="topbar">${brand}<button type="button" class="catalog" data-go="codex">${BOOK}${codexCount()}</button></header>
    <div class="hero">
      <div class="hero-copy">
        <span class="kicker">캐주얼 QA 게임 · 한 판 ${ROUNDS}문제</span>
        <h1 class="h1"><span>뭔가</span><span class="line2">이상한데<span class="q">?</span></span></h1>
        <p class="sub">직접 눌러 보고, 이상하면 <b>버그 발견</b>!</p>
      </div>
      <div class="visual">
        <span class="sticker" aria-hidden="true">어라?</span>
        <svg class="spark s1" viewBox="0 0 24 24" aria-hidden="true">${SPARK}</svg>
        <div class="teaser" role="img" aria-label="누른 층에 불이 들어올지 궁금한 엘리베이터 그림">
          <div class="teaser-head"><span>오늘의 엘리베이터</span></div>
          <div class="tpanel" aria-hidden="true">
            <div class="tled"><span class="tled-floor"><span class="tarr">▲</span>1F</span><span class="tled-door"><span class="tdled">열림</span><span class="tdled on">닫힘</span></span></div>
            <div class="tkeys">${teaserKey(5)}${teaserKey(4)}${teaserKey(3)}${teaserKey(2, 1)}${teaserKey(1, 1)}</div>
            <div class="tdoors"><div class="tdoor">◀▶ 열림</div><div class="tdoor">▶◀ 닫힘</div></div>
          </div>
          <div class="bubble">누른 층에 불이 들어올까요?</div>
        </div>
        <svg class="spark s2" viewBox="0 0 24 24" aria-hidden="true">${SPARK}</svg>
      </div>
      <div class="hero-form">
        <div class="difftabs" role="group" aria-label="난이도 선택">${Object.entries(DIFFS).map(([k, d]) => `<button type="button" class="diff" data-go="diff" data-v="${k}" aria-pressed="${k === game.diff}">${d.name}</button>`).join('')}</div>
        <p class="diffline">${DIFFS[game.diff].desc}</p>
        <div class="ctarow"><button type="button" class="cta" data-go="start">바로 해보기${ARROW}</button><span class="cta-note">로그인 없이 자동 저장 · PC·모바일 OK</span></div>
      </div>
    </div>
  </main>`;
}

const GUIDE = {
  1: '먼저 <b>3층</b>을 눌러 보세요.',
  2: '3층을 눌렀는데 <b>4층</b>에 불이 켜졌네요. 이게 버그예요! <b>버그 발견</b>을 눌러 주세요.',
  3: '빨간 테두리 중 하나를 골라 주세요. 이상한 결과인 <b>4층</b>도, 그 결과를 만든 <b>3층</b>도 정답이에요.',
  4: '찾았어요! 더 찾을 게 없으면 <b>검사 종료</b>를 누르세요.',
};
// What to press at each step. It is outlined, so the practice works without reading.
const CUE = {
  1: '.livebox [data-t="floor-3"]', 2: '.btn-report', 4: '.btn-end',
  3: '.livebox [data-t="floor-4"], .livebox [data-t="floor-3"], .chip[data-log="0"]',
};
// Wide screens show the guide as a bubble beside this element, and keep these bright.
const BUBBLE = {
  1: { at: '.livebox [data-t="floor-3"]', side: 'right' },
  2: { at: '.btn-report', side: 'top', bright: '.livebox [data-t="floor-4"], .livebox [data-t="floor-3"]' },
  3: { at: '.livebox [data-t="floor-3"]', side: 'right', bright: '.reportpill' },
  4: { at: '.btn-end', side: 'top' },
};
const wide = window.matchMedia('(min-width:900px)');
const GUIDE_HINT = '불이 켜진 <b>4층</b>이나 최근 조작의 <b>‘3층 누름’</b>을 골라 보세요.';

function logView() {
  const groups = game.scene.groups();
  const items = groups.map((g, i) => `<li><button type="button" class="chip${i ? '' : ' is-new'}" data-t="log" data-log="${i}"><span class="n" aria-hidden="true">${i + 1}</span><span class="t">${g.label}${g.count > 1 ? ` ×${g.count}` : ''}${g.idle ? '<small>그대로</small>' : ''}</span></button></li>`);
  return `<div class="logcard"><div class="loghead"><span class="spark" aria-hidden="true"></span><span>최근 조작</span><span class="log-sub">최신 순</span></div>
    <ol class="log-list">${items.join('') || '<li class="log-empty">아직 조작이 없어요.</li>'}</ol>${groups.length > 2 ? `<span class="log-more">+${groups.length - 2}<span class="sr-only">개 더</span></span>` : ''}</div>`;
}

function playView() {
  const { run, scene, practice, report, peek } = game;
  const { stage } = scene;
  const no = run.index + 1;
  const it = current(run);
  const easy = run.diff === 'easy' && !practice;
  const hintText = easy && game.hint ? stage.bugs[game.hint].hint : '';
  const dots = run.items.map((_, i) => `<li class="${i === run.index ? 'is-now' : i < run.index ? 'is-done' : ''}"><span class="d"></span>${i === run.index ? `<span class="d-txt">${stage.name}</span>` : ''}</li>`).join('');
  const pills = `<span class="pill pill-score"><span class="k">점수</span><b>${run.score}</b></span><span class="pill pill-combo"><span class="k">콤보</span><b>×${run.combo}</b></span>`;
  const count = practice ? '' : `<span class="found" aria-label="찾은 버그">🐞 ${it.found.length}${easy ? `/${it.bugs.length}` : ''}</span><span class="found lives${triesLeft(run) === 1 ? ' is-last' : ''}" role="img" aria-label="남은 기회 ${triesLeft(run)}번, 모두 ${DIFFS[run.diff].tries}번"><i aria-hidden="true">♥</i> ${triesLeft(run)}/${DIFFS[run.diff].tries}</span>`;
  const guide = practice
    ? `<div class="guide${game.practiceHint ? ' is-hint' : ''}"><span class="guide-step" aria-hidden="true">${game.practiceHint ? '!' : practice}</span><p class="guide-text" aria-live="polite">${game.practiceHint ? GUIDE_HINT : GUIDE[practice]}</p></div>`
    : hintText ? `<div class="guide is-hint"><span class="guide-step" aria-hidden="true">?</span><p class="guide-text" aria-live="polite">${hintText}</p></div>` : '';
  const main = peek
    ? '<button type="button" class="btn-report" data-go="peek">플레이로 돌아가기</button>'
    : `<button type="button" class="btn-report" data-go="report">${BUG}버그 발견</button>`;

  return `<main class="screen s-play is-active${practice ? ' is-practice' : ''}${report ? ' is-report' : ''}${peek ? ' is-peek' : ''}${stage.ref ? ' has-ref' : ''}" data-id="play-${practice ? 'practice' : no}">
    <header class="hud"><button type="button" class="home" data-go="home" aria-label="메인으로">${brand}</button><div class="hud-pills">${pills}</div><span class="catalog catalog--sm">${BOOK}${practice ? '첫 방문 연습 · 점수 미반영' : codexCount()}</span></header>
    <div class="hud-mob"><button type="button" class="home" data-go="home" aria-label="메인으로">‹</button><span class="m-stage">${practice ? '연습' : `<b>${two(no)}</b>/${run.items.length}`}</span>
      <span class="m-dots" aria-hidden="true">${run.items.map((_, i) => `<i class="${i <= run.index ? 'on' : ''}"></i>`).join('')}</span>${pills}<span class="hud-cat">${practice ? '점수 미반영' : `도감 ${save.found.size}/${TOTAL}`}${unsaved()}</span></div>
    ${practice ? '<div class="dim" aria-hidden="true"></div>' : ''}
    <div class="play-grid">
      <aside class="rail" aria-label="진행"><div class="rail-label">${practice ? 'PRACTICE' : 'STAGE'}</div><div class="rail-num"><span>${practice ? '연습' : two(no)}</span>${practice ? '' : `<small>/ ${run.items.length}</small>`}</div>
        ${practice ? '' : `<ol class="dots">${dots}</ol>`}
        <div class="rail-note">${practice ? '<b>연습</b><span>점수와 도감에는 들어가지 않아요.</span>' : `<b>난이도</b><span><span class="js-diff-name">${DIFFS[run.diff].name}</span> · ${DIFFS[run.diff].desc}</span>`}</div></aside>
      <div class="center"><div class="stage-stack">
        <section class="spotlight" aria-label="${stage.name}">
          <header class="stagehead"><h2 class="stage-title">${stage.name}</h2>${count}
            <span class="tools">${easy ? '<button type="button" class="tool" data-go="hint">힌트</button>' : ''}${stage.ref ? `<button type="button" class="tool tool--peek" data-go="peek" aria-pressed="${peek}">${peek ? '돌아가기' : stage.ref.label}</button>` : ''}${practice ? (practice < 4 ? '<button type="button" class="tool" data-go="skip">연습 건너뛰기</button>' : '') : '<button type="button" class="tool" data-go="reset" aria-label="화면을 처음 상태로">↺ 처음부터</button>'}</span></header>
          <p class="stage-rule"><b>정상</b>${stage.rule}</p>
          ${guide}
          <div class="stagewrap">
            ${report ? `<div class="reportpill"><span class="rp-text">${practice ? `<span class="rp-practice">${game.practiceHint ? GUIDE_HINT : GUIDE[3]}</span>` : ''}<span class="rp-main">이상한 결과나, 그 결과를 만든 조작을 골라 주세요</span></span><button type="button" class="rp-cancel" data-go="cancel">취소<small>기회 그대로</small></button></div>` : ''}
            ${report ? `<div class="mob-log">${logView()}</div>` : ''}
            <div class="cols">
              ${stage.ref ? `<div class="refbox"><div class="cap">${stage.ref.label}</div><div class="panel st-${stage.id}" inert>${stage.ref.view(scene.s)}</div></div>` : ''}
              <div class="livebox">${stage.ref ? '<div class="cap cap--live">검사할 화면</div>' : ''}<div class="panel st-${stage.id}" id="panel">${scene.view()}</div><p class="say" role="status">${scene.msg}</p></div>
            </div>
          </div>
        </section>
        ${report ? '' : `<div class="mob-log">${logView()}</div>`}
      </div>
      <div class="actions">${main}<button type="button" class="btn-end" data-go="end"${practice && practice < 4 ? ' aria-disabled="true"' : ''}>검사 종료</button></div></div>
      <aside class="lograil" aria-label="최근 조작 기록">${logView()}</aside>
    </div>
  </main>`;
}

function resultView() {
  const { run } = game;
  const it = current(run);
  const r = it.result;
  const last = run.index === run.items.length - 1;
  const stamp = r.clean ? (r.perfect ? '이상 없음' : '정상 화면') : r.perfect ? '완벽 검사' : r.missed.length ? '버그 도주' : '검사 완료';
  const title = r.clean ? (r.perfect ? '멀쩡한 화면을 알아봤어요!' : `정상 화면 · 오답 ${r.wrong}번`) : `버그 ${it.bugs.length}개 중 ${it.found.length}개 발견`;
  const line = (label, points) => `<li><span>${label}</span><b>+${points}</b></li>`;
  const lines = [
    it.found.length ? line(`버그 ${it.found.length}개 발견`, r.hitPoints) : '',
    r.cleanPoints ? line('정상 화면 알아보기', r.cleanPoints) : '',
    r.wrong ? `<li><span>오답 ${r.wrong}번 · 남은 기회</span><b>${lives(run)}</b></li>` : '',
    r.timePoints ? line('빠른 검사', r.timePoints) : '',
  ].join('') || '<li><span>이번 화면 점수</span><b>0</b></li>';
  const review = r.missed[0] && it.stage.bugs[r.missed[0]].review;
  return `<main class="screen s-card is-active" data-id="result-${run.index}"><section class="sheet">
    <div class="sheet-top"><span class="stage-tag">${two(run.index + 1)} / ${run.items.length}</span><span>${it.stage.icon} ${it.stage.name}</span></div>
    <div class="stamp${r.perfect ? ' is-good' : ''}">${stamp}</div>
    <h2 class="sheet-title" tabindex="-1">${title}</h2>
    <ul class="lines">${lines}<li class="sum"><span>현재 점수</span><b>${run.score}</b></li></ul>
    ${r.missed.length ? `<div class="missed"><h3>놓친 버그</h3><ul>${r.missed.map((k) => `<li>${it.stage.bugs[k].symptom}</li>`).join('')}</ul></div>
      <figure class="review"><div aria-label="별점 5점 중 1점">★☆☆☆☆</div><blockquote>“${review}”</blockquote><figcaption>가상 사용자 리뷰</figcaption></figure>` : ''}
    <button type="button" class="cta" data-go="next">${last ? '최종 결과 보기' : '다음 문제'}${ARROW}</button>
  </section></main>`;
}

function finalView() {
  const { run } = game;
  const s = summary(run);
  const rate = s.total ? s.found / s.total : 1;
  const verdict = rate === 1 ? '버그가 이 구역을 피해 다닙니다.' : rate >= 0.7 ? '버그들이 슬슬 긴장하고 있어요.' : rate >= 0.4 ? '절반의 버그와 눈인사를 나눴어요.' : '버그들이 환영 현수막을 걸었어요.';
  const stat = (label, value) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`;
  return `<main class="screen s-card is-active" data-id="final"><section class="sheet">
    <div class="sheet-top"><span class="stage-tag">${DIFFS[run.diff].name}</span><span>${run.items.length}문제 검사 끝!</span></div>
    <h2 class="total" tabindex="-1"><small>총점</small>${s.score}</h2>
    <p class="verdict">${verdict}</p>
    <div class="stats">${stat('찾은 버그', `${s.found}/${s.total}`)}${stat('완벽 검사', `${s.perfect}/${run.items.length}`)}${stat('최고 콤보', `×${s.maxCombo}`)}${stat('새 도감', `+${s.fresh}`)}</div>
    <button type="button" class="cta" data-go="again">다시 하기${ARROW}</button>
    <div class="duo"><button type="button" class="ghost" data-go="codex">${BOOK}도감 보기</button><button type="button" class="ghost" data-go="main">메인으로</button></div>
  </section></main>`;
}

function codexView() {
  const sections = STAGES.map((st) => {
    const keys = Object.keys(st.bugs);
    const n = keys.filter((k) => save.found.has(st.id + k)).length;
    const cells = keys.map((k) => (save.found.has(st.id + k)
      ? `<button type="button" class="cell is-on" data-go="bug" data-v="${st.id + k}"><i aria-hidden="true">${st.icon}</i><b>${st.bugs[k].name}</b></button>`
      : `<div class="cell"><i aria-hidden="true">?</i><span>${TIER[k]}</span><span class="sr-only">미발견</span></div>`)).join('');
    return `<section class="cx"><h3>${st.icon} ${st.name}<small>${st.type}</small><em class="${n === keys.length ? 'is-full' : ''}">${n === keys.length ? '수집 완료!' : `${n}/${keys.length}`}</em></h3><div class="cells">${cells}</div></section>`;
  }).join('');
  return `<main class="screen s-codex is-active" data-id="codex">
    <header class="topbar"><button type="button" class="ghost ghost--sm" data-go="codex-close">‹ 돌아가기</button><h2 class="codex-title" tabindex="-1">버그 도감</h2><span class="catalog">${BOOK}${codexCount()}</span></header>
    <div class="codex-grid">${sections}</div>
    <details class="manage"><summary>기록 옮기기</summary><p>기록은 이 브라우저에만 저장돼요. 다른 기기로 옮길 때 사용하세요.</p>
      <div class="duo"><button type="button" class="ghost" data-go="export">내보내기</button><button type="button" class="ghost" data-go="import">불러오기</button></div></details>
  </main>`;
}

const VIEWS = { main: mainView, play: playView, result: resultView, final: finalView, codex: codexView };
let shownId = '';
let guardUntil = 0;

// On a short screen, scroll the title away so the recent inputs and the whole stage are visible together.
function fitReport() {
  if (!root.querySelector('.mob-log').offsetWidth) return;
  const top = root.querySelector('.reportpill').getBoundingClientRect().top;
  const bottom = root.querySelector('.livebox .panel').getBoundingClientRect().bottom;
  window.scrollBy({ top: Math.min(top - 8, Math.max(bottom + 8 - window.innerHeight, -window.scrollY)), behavior: 'instant' });
}

// Practice on a wide screen: put the bubble next to what to press and dim the rest.
function placeGuide() {
  const bubble = root.querySelector('.is-practice .guide');
  if (!bubble || !wide.matches) return;
  const { at, side, bright } = BUBBLE[game.practice];
  bubble.dataset.side = side; // decides its width, so it comes before measuring
  const cue = root.querySelector(at).getBoundingClientRect();
  const home = bubble.offsetParent.getBoundingClientRect();
  const GAP = 20;
  const x = side === 'right' ? cue.right + GAP : cue.left;
  const y = side === 'right' ? cue.top + cue.height / 2 - bubble.offsetHeight / 2 : cue.top - GAP - bubble.offsetHeight;
  bubble.style.left = `${Math.min(x, document.documentElement.clientWidth - bubble.offsetWidth - 12) - home.left - bubble.offsetParent.clientLeft}px`;
  bubble.style.top = `${y - home.top - bubble.offsetParent.clientTop}px`;
  // Neighbours share one opening, because overlapping ones would cancel out.
  const holes = [];
  for (const el of root.querySelectorAll([CUE[game.practice], bright].filter(Boolean).join())) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    let box = [r.left - 12, r.top - 12, r.right + 12, r.bottom + 12];
    for (let i; (i = holes.findIndex((h) => h[0] < box[2] && box[0] < h[2] && h[1] < box[3] && box[1] < h[3])) >= 0;) {
      const [h] = holes.splice(i, 1);
      box = [Math.min(h[0], box[0]), Math.min(h[1], box[1]), Math.max(h[2], box[2]), Math.max(h[3], box[3])];
    }
    holes.push(box);
  }
  const R = 24;
  const hole = ([l, top, r, b]) => `M${l + R} ${top}H${r - R}a${R} ${R} 0 0 1 ${R} ${R}V${b - R}a${R} ${R} 0 0 1 ${-R} ${R}H${l + R}a${R} ${R} 0 0 1 ${-R} ${-R}V${top + R}a${R} ${R} 0 0 1 ${R} ${-R}Z`;
  root.querySelector('.dim').style.clipPath = `path(evenodd, 'M0 0H${window.innerWidth}V${window.innerHeight}H0Z ${holes.map(hole).join(' ')}')`;
}
window.addEventListener('resize', placeGuide);
window.addEventListener('scroll', placeGuide, { passive: true });
document.fonts?.addEventListener('loadingdone', placeGuide); // the text grows when its font arrives

function render() {
  morph(root, VIEWS[game.screen]());
  if (game.report) {
    // Displays become selectable, including by keyboard, only while reporting.
    root.querySelectorAll('.livebox [data-t]:not(button)').forEach((el) => { el.tabIndex = 0; el.setAttribute('role', 'button'); });
  }
  if (game.screen === 'play' && game.practice) root.querySelectorAll(CUE[game.practice]).forEach((el) => el.classList.add('is-cue'));
  const id = root.firstElementChild.dataset.id;
  if (id !== shownId) {
    shownId = id;
    toastEl.classList.remove('show'); // a message belongs to the screen it appeared on
    guardUntil = performance.now() + 250; // a double tap must not reach the next screen
    window.scrollTo(0, game.screen === game.codexFrom ? game.scroll : 0);
    game.scroll = 0;
    root.querySelector('h2[tabindex]')?.focus({ preventScroll: true });
  }
  placeGuide();
}

// ---------------------------------------------------------------- flow
function openStage() {
  const it = current(game.run);
  Object.assign(game, { screen: 'play', scene: new Scene(it.stage, it.bugs, it.seed), report: false, peek: false, hint: '' });
  render();
}

function startRun(firstId = null) {
  game.practice = 0;
  game.run = createRun(STAGES, game.diff, save.found, { firstId });
  openStage();
}

function startPractice() {
  Object.assign(game, { practice: 1, practiceHint: false, run: makeRun('normal', [{ stage: stageById('07'), bugs: ['A'] }]) });
  openStage();
  welcome();
}

async function welcome() {
  const a = await dialog('<h3>이 엘리베이터에는 버그가 숨어 있어요</h3><p>직접 눌러 보면서 이상한 점을 찾는 게임이에요. 안내를 따라 하나만 같이 찾아봐요. 연습에서는 틀려도 괜찮아요.</p><div class="duo"><button type="button" class="ghost" data-r="skip">건너뛰기</button><button type="button" class="judge-btn" data-r="go" autofocus>같이 찾아보기</button></div>', { label: '연습 안내' });
  if (a === 'skip') GO.skip();
}

function endPractice(text) {
  save.finishOnboarding();
  startRun('05');
  toast(save.failed ? '이 기기에서 기록을 저장할 수 없어요' : text);
}

function endStage() {
  finishStage(game.run);
  Object.assign(game, { screen: 'result', report: false });
  render();
}

async function choose(el) {
  const { run, scene, practice } = game;
  const candidates = scene.candidates(el.dataset.log === undefined ? { target: el.dataset.t } : { log: Number(el.dataset.log) });
  const info = (k) => scene.stage.bugs[k];
  let over = false;
  let kind; let badge; let points; let body; let sub; let button;

  if (practice) {
    kind = candidates.length ? 'correct' : 'wrong';
    game.practiceHint = kind === 'wrong';
    if (kind === 'correct') game.practice = 4;
    badge = kind === 'correct' ? '발견!' : '정상이에요';
    points = kind === 'correct' ? '연습 · 점수 없음' : '연습 · 기회 그대로';
    body = kind === 'correct' ? info('A').symptom : '여기는 정상이에요.';
    sub = kind === 'correct' ? '잘못 켜진 층도, 그렇게 만든 조작도 모두 정답이에요.' : '안내를 보고 다시 골라 보세요.';
    button = kind === 'correct' ? '계속하기' : '다시 골라 보기';
  } else {
    const r = judge(run, candidates);
    kind = r.kind;
    if (kind === 'correct') {
      if (el.dataset.log !== undefined) scene.claim(Number(el.dataset.log));
      const fresh = save.add([scene.stage.id + r.bug]);
      run.newIds.push(...fresh);
      badge = '발견!';
      points = `+${r.points}점`;
      body = `${scene.stage.icon} ${info(r.bug).name}${fresh.length ? ' <em class="new">새 도감</em>' : ''}`;
      sub = `${info(r.bug).symptom}${run.combo > 1 ? ` 콤보 ×${run.combo}!` : ''}${save.failed ? '<br>이 기기에서 기록을 저장할 수 없어요. 새로고침하면 사라져요.' : ''}`;
      button = '계속하기';
    } else if (kind === 'dup') {
      badge = '이미 찾았어요'; points = '변동 없음'; body = info(r.bug).name; sub = '같은 버그는 한 번만 세요. 점수도 콤보도 기회도 그대로예요.'; button = '돌아가기';
    } else {
      over = triesLeft(run) === 0;
      badge = '정상이에요';
      points = lives(run);
      body = over ? '기회를 모두 썼어요.' : '여기는 정상이에요.';
      sub = over ? '여기도 정상이었어요. 이미 얻은 점수는 그대로예요. 이 문제의 결과를 볼까요?' : `기회가 ${triesLeft(run)}번 남았어요. 콤보는 처음부터 다시 시작돼요.`;
      button = over ? '결과 보기' : '다시 찾아보기';
    }
  }
  game.report = practice ? kind === 'wrong' : false;
  render();
  if (!game.report) window.scrollTo(0, game.playScroll);
  await dialog(`<div class="judge-top"><span class="judge-badge">${badge}</span><span class="judge-pts">${points}</span></div><p class="judge-body">${body}</p><p class="judge-sub">${sub}</p><button type="button" class="judge-btn" data-r="ok">${button}</button>`, { cls: `judge is-${kind}`, label: badge });
  if (over) { endStage(); return; }
  if (!practice && run.diff === 'easy' && kind === 'correct' && current(run).found.length === current(run).bugs.length) { endStage(); return; }
  root.querySelector(game.report ? '.rp-cancel' : '.btn-report')?.focus({ preventScroll: true });
}

const GO = {
  diff(v) { game.diff = v; render(); },
  start() { if (save.onboarded) startRun(); else startPractice(); },
  skip() { endPractice('연습을 건너뛰었어요. 1번 문제, 자판기예요!'); },
  again() { startRun(); },
  main() { game.screen = 'main'; render(); },
  codex() { game.scroll = window.scrollY; game.codexFrom = game.screen; game.screen = 'codex'; const y = game.scroll; game.scroll = 0; render(); game.scroll = y; },
  'codex-close': () => { game.screen = game.codexFrom; render(); root.querySelector('[data-go="codex"]')?.focus({ preventScroll: true }); },
  async home() {
    if (game.practice) { game.practice = 0; GO.main(); return; }
    const a = await dialog('<h3>메인으로 갈까요?</h3><p>이번 판은 끝나요. 모은 버그는 남아요.</p><div class="duo"><button type="button" class="ghost" data-r="go">메인으로</button><button type="button" class="judge-btn" data-r="" autofocus>계속하기</button></div>', { label: '메인으로 가기' });
    if (a === 'go') GO.main();
  },
  report() {
    const { scene, practice } = game;
    if (practice === 1) { toast('먼저 3층을 눌러 보세요.'); return; }
    if (scene.stage.needsAction && !scene.entries.length) { toast('아직 아무 일도 없었어요. 먼저 하나 눌러 보세요.'); return; }
    if (practice && practice < 3) game.practice = 3;
    game.report = true;
    guardUntil = performance.now() + 250;
    game.playScroll = window.scrollY;
    render();
    fitReport();
    root.querySelector('.rp-cancel').focus({ preventScroll: true });
  },
  cancel() {
    game.report = false;
    if (game.practice === 3) { game.practice = 2; game.practiceHint = false; }
    render();
    window.scrollTo(0, game.playScroll);
    root.querySelector('.btn-report').focus({ preventScroll: true });
  },
  peek() { game.peek = !game.peek; render(); },
  hint() {
    const it = current(game.run);
    game.hint = it.bugs.find((k) => !it.found.includes(k)) || '';
    render();
  },
  reset() { game.scene.reset(); game.peek = false; render(); toast('화면을 처음 상태로 되돌렸어요.'); },
  async end() {
    if (game.practice) {
      if (game.practice < 4) toast('연습에서는 버그를 먼저 찾아보세요.');
      else endPractice('연습 끝! 이제부터 틀리면 기회(♥)가 하나씩 줄어요.');
      return;
    }
    const a = await dialog(`<h3>이 화면의 검사를 끝낼까요?</h3><p>지금까지 버그 ${current(game.run).found.length}개를 찾았어요.</p><div class="duo"><button type="button" class="ghost" data-r="">계속 찾기</button><button type="button" class="judge-btn" data-r="end">끝내기</button></div>`, { label: '검사 종료' });
    if (a === 'end') endStage();
  },
  next() {
    if (game.run.index === game.run.items.length - 1) { game.screen = 'final'; render(); return; }
    game.run.index += 1;
    openStage();
  },
  bug(id) {
    const st = stageById(id.slice(0, 2));
    const b = st.bugs[id[2]];
    dialog(`<div class="bug-top"><i aria-hidden="true">${st.icon}</i><div><small>${st.name}</small><h3>${b.name}</h3></div></div><dl><dt>증상</dt><dd>${b.symptom}</dd><dt>정상</dt><dd>${b.normal}</dd></dl><button type="button" class="judge-btn" data-r="">닫기</button>`, { label: b.name });
  },
  export() {
    const url = URL.createObjectURL(new Blob([serialize(save.found)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'something-weird-save.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`버그 ${save.found.size}개를 내보냈어요.`);
  },
  import() {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    input.addEventListener('change', async () => { if (input.files[0]) importText(await input.files[0].text()); });
    input.click();
  },
};

async function importText(text) {
  let ids;
  try { ids = parseSave(text, BUG_IDS); } catch { toast('읽을 수 없는 기록이에요. 기존 기록은 그대로예요.'); return; }
  const fresh = ids.filter((id) => !save.found.has(id)).length;
  if (!fresh) { toast('새로 추가할 버그가 없어요.'); return; }
  const a = await dialog(`<h3>버그 ${fresh}개를 추가할까요?</h3><p>지금 기록은 지워지지 않고 합쳐져요.</p><div class="duo"><button type="button" class="ghost" data-r="">취소</button><button type="button" class="judge-btn" data-r="add">추가하기</button></div>`, { label: '기록 불러오기' });
  if (a !== 'add') return;
  save.add(ids);
  render();
  toast(save.failed ? '이 기기에서 기록을 저장할 수 없어요' : `버그 ${fresh}개를 추가했어요.`);
}

// ---------------------------------------------------------------- input
function act(el) {
  const { scene, practice } = game;
  scene.act(el.dataset.a, el.dataset.v);
  if (practice === 1 || practice === 2) game.practice = scene.marks.size ? 2 : 1; // the player may undo it
  render();
}

root.addEventListener('click', (ev) => {
  if (performance.now() < guardUntil) return;
  const go = ev.target.closest('[data-go]');
  if (go) { GO[go.dataset.go](go.dataset.v); return; }
  if (game.screen !== 'play' || game.modal) return;
  if (game.report) {
    const target = ev.target.closest('.livebox [data-t], .chip');
    if (target) choose(target);
    return;
  }
  const control = ev.target.closest('.livebox [data-a]');
  if (control) act(control);
});

document.addEventListener('keydown', (ev) => {
  if (game.screen !== 'play' || game.modal || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (game.report) {
    if (ev.key === 'Escape') GO.cancel();
    else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-t]:not(button)')) { ev.preventDefault(); if (!ev.repeat) choose(ev.target); }
    return;
  }
  if (ev.key === 'Escape' && game.peek) { GO.peek(); return; }
  if (!ev.key.startsWith('Arrow') || game.peek) return;
  const control = root.querySelector(`.livebox [data-key="${ev.key}"]`);
  if (control) { ev.preventDefault(); act(control); }
});

// Play time and scene timers run only while the player can actually act.
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(now - last, 500);
  last = now;
  if (game.screen !== 'play' || game.report || game.modal || document.hidden) return;
  current(game.run).ms += dt;
  if (!game.peek && game.scene.advance(dt)) render();
}, 100);

// Development hook used by tools/dev.html only.
export function openDev(id, bugs, diff = 'hard') {
  Object.assign(game, { practice: 0, diff, run: makeRun(diff, [{ stage: stageById(id), bugs }]) });
  openStage();
}
export { game, save, importText };

render();
