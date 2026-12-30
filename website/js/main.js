// 푸터 연도
document.getElementById('year').textContent = new Date().getFullYear();

// 쉬는 모드: 20초 동안 터치·스크롤·마우스·키보드 입력이 없으면 모션그래픽(원뿔, 바탕 흐름)이 천천히 멈춤.
// 다시 손대면 바로 움직임. 휴대폰이 계속 뜨거워지며 느려지는 것을 막음
// 다른 스크립트는 window.motionRest.resting 을 보고, 'motion:rest' / 'motion:wake' 이벤트를 받음
(() => {
  const IDLE_MS = 20000;
  const rest = window.motionRest = { resting: false };
  let timer = 0;
  const sleep = () => { rest.resting = true; document.dispatchEvent(new Event('motion:rest')); };
  function poke() {
    clearTimeout(timer);
    timer = setTimeout(sleep, IDLE_MS);
    if (rest.resting) { rest.resting = false; document.dispatchEvent(new Event('motion:wake')); }
  }
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach((n) =>
    addEventListener(n, poke, { passive: true, capture: true }));
  // 다른 탭에 갔다가 돌아오면 새로 시작한 것으로 봄
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poke(); });
  poke();
})();

// 풀페이지 스크롤: 마우스 휠 한 번에 한 화면씩 넘김 (터치 화면은 CSS scroll-snap이 처리)
(() => {
  // 구글 자동 광고(.google-auto-placed)는 나중에 끼어들므로 휠을 굴릴 때마다 다시 찾음:
  // 광고도 한 화면처럼 멈춰서 보이게 (예전엔 광고를 건너뛰어 잠깐 보였다 사라짐)
  const SEL = '.hero, .recipes-home, .button-page, .google-auto-placed';
  const FULLPAGE = false; // 2026-12-03 시험: 광고 문제 확인을 위해 끔 (css/style.css 스크롤 스냅과 함께)
  if (!FULLPAGE) return;
  if (!document.querySelector('.button-page') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const headerH = () => document.querySelector('.site-header').offsetHeight;
  let lockedUntil = 0;

  addEventListener('wheel', (e) => {
    if (e.target.closest && e.target.closest('.side-panel, .sheet')) return; // 사이드바·검색·미리보기 창 위에서는 그 안만 스크롤 // 사이드바 위에서는 사이드바만 스크롤
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX) || Math.abs(e.deltaY) < 4) return;
    const pages = [...document.querySelectorAll(SEL)].filter((p) => p.offsetHeight > 0);
    const top = headerH();
    const dir = e.deltaY > 0 ? 1 : -1;
    // 지금 화면에 걸쳐 있는 페이지 (헤더 바로 아래 줄 기준)
    let i = pages.findIndex((p) => p.getBoundingClientRect().bottom > top + 2);
    if (i < 0) i = pages.length - 1;
    const r = pages[i].getBoundingClientRect();
    // 화면보다 긴 페이지(작은 화면의 히어로 등)는 끝까지 보통 스크롤
    if (dir > 0 && r.bottom > innerHeight + 2) return;
    if (dir < 0 && r.top < top - 2) return;
    e.preventDefault();
    if (performance.now() < lockedUntil) return;
    const next = pages[i + dir];
    if (!next) return;
    lockedUntil = performance.now() + 800;
    const nr = next.getBoundingClientRect();
    // 광고는 화면 가운데에 오게, 버튼 화면은 헤더 바로 아래에 오게
    const y = next.matches('.google-auto-placed')
      ? nr.top + scrollY - (top + innerHeight - nr.height) / 2
      : nr.top + scrollY - top;
    scrollTo({ top: y, behavior: 'smooth' });
  }, { passive: false });
})();

// 버튼 배열: 한 화면 30개를 가로로 넓은 버튼(가로:세로 약 3:1)이 되게 열 수를 고르고,
// 버튼 너비는 그 칸 너비의 WIDTH_SCALE(2/3)로 줄여 가운데 정렬
(() => {
  const pages = [...document.querySelectorAll('.button-page')];
  const root = document.documentElement;
  // 첫 화면(2026-12-30부터 버튼 화면이 /buttons/로 옮겨 가 여기 버튼은 숨겨져 있음):
  // 버튼 화면이 넓은 화면에서 차지하던 폭(화면의 약 2/3, 최대 940px)으로 글 폭을 맞춰 좌우 배너 광고 자리를 비워 둠
  function railOnly() {
    const w = root.clientWidth;
    if (w >= 1000) root.style.setProperty('--rail-content-w', Math.min(940, Math.round(w * 0.66)) + 'px');
    else root.style.removeProperty('--rail-content-w');
  }
  if (!pages.some((p) => p.offsetParent)) { railOnly(); addEventListener('resize', railOnly); return; }
  const RATIO = 3, MIN_H = 36, MAX_H = 96, WIDTH_SCALE = 2 / 3, PHONE_WIDTH_SCALE = 0.8, MAX_PAGE_W = 1440;
  function fit() {
    // 버튼 화면에서 이름으로 찾는 중이면 화면 높이가 줄어 다시 재면 버튼이 납작해짐 → 찾기 전 크기를 그대로 씀
    if (document.querySelector('.buttons.is-searching')) return;
    // 버튼 화면(/buttons/)에서 묶음 거르기로 숨긴 화면은 크기를 잴 수 없으므로 보이는 화면으로 계산
    const page = pages.find((p) => p.offsetParent) || pages[0], grid = page.querySelector('.button-grid');
    const n = grid.children.length;
    const cs = getComputedStyle(page), gs = getComputedStyle(grid);
    const label = page.querySelector('.page-label');
    const labelH = label ? label.offsetHeight + parseFloat(getComputedStyle(label).marginBottom) : 0;
    // 버튼 화면은 아래에서 버튼 묶음 폭으로 줄이므로, 줄이기 전 폭(화면 폭, 최대 1440px)을 기준으로 계산
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const W = Math.min(document.documentElement.clientWidth, MAX_PAGE_W) - padX;
    const H = page.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - labelH;
    const gap = parseFloat(gs.rowGap) || 0;
    let best = null;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      if (rows * cols - n >= cols) continue;  // 빈 줄이 생기는 배열은 건너뜀
      const w = (W - gap * (cols - 1)) / cols;
      const h = Math.min(MAX_H, (H - gap * (rows - 1)) / rows);
      if (w < 72) break;
      const score = Math.abs(Math.log(w / h / RATIO)) + (h < MIN_H ? 10 : 0);
      if (!best || score < best.score) best = { cols, rows, w, h, score };
    }
    if (!best) return;
    pages.forEach((p) => {
      p.style.setProperty('--cols', best.cols);
      p.style.setProperty('--rows', best.rows);
      // 휴대폰은 화면이 좁아 버튼 이름이 잘리지 않게 조금 더 넓게
      const scale = W < 600 ? PHONE_WIDTH_SCALE : WIDTH_SCALE;
      const tileW = Math.floor(best.w * scale);
      p.style.setProperty('--tile-w', tileW + 'px');
      p.style.setProperty('--tile-h', Math.floor(best.h) + 'px');
      // 버튼 화면 자체를 버튼 묶음 폭으로 줄여 양옆을 비워 둠.
      // 화면 전체 폭을 차지하면 구글 좌우 배너(사이드 레일 광고)가 자리가 없다고 판단해 나타났다가 바로 숨음
      p.style.maxWidth = Math.ceil(tileW * best.cols + gap * (best.cols - 1) + padX) + 'px';
      p.classList.add('is-fitted');
    });
    // 첫 화면 글씨와 레시피 화면도 버튼 화면과 같은 폭으로 맞춤 (넓은 화면에서만).
    // 레시피 화면(2026-12 추가)이 버튼 화면보다 넓어 좌우 배너 자리를 침범하면 광고가 다시 나타났다 사라짐
    if (root.clientWidth >= 1000) root.style.setProperty('--rail-content-w', pages[0].style.maxWidth);
    else root.style.removeProperty('--rail-content-w');
  }
  fit();
  addEventListener('resize', fit);
  document.addEventListener('buttons:filtered', fit);
})();

// 첫 화면 아래 안내: 숨겨진 칸(영어 화면의 지원사업 등)은 건너뛰고 바로 다음에 보이는 칸으로
(() => {
  const cue = document.getElementById('scroll-cue');
  const hero = document.querySelector('.hero');
  if (!cue || !hero) return;
  cue.addEventListener('click', (e) => {
    let next = hero.nextElementSibling;
    while (next && (next.hidden || !next.offsetHeight)) next = next.nextElementSibling;
    if (!next) return;
    e.preventDefault();
    const y = next.getBoundingClientRect().top + scrollY - document.querySelector('.site-header').offsetHeight;
    scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
})();

// 오른쪽 위치 표시: 버튼 화면이 보일 때만 나타나고, 지금 화면의 번호를 강조
(() => {
  const dots = document.querySelector('.page-dots');
  if (!dots) return;
  const links = [...dots.querySelectorAll('a')];
  const pages = links.map((a) => document.querySelector(a.getAttribute('href')));
  function update() {
    const mid = innerHeight / 2;
    let cur = -1;
    pages.forEach((p, i) => { const r = p.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = i; });
    dots.classList.toggle('show', cur >= 0);
    links.forEach((a, i) => a.setAttribute('aria-current', String(i === cur)));
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
