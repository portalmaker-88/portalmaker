// 정부 지원사업 공고 → "이 공고로 신청서 쓰기"
//
// - 서버가 3시간마다 K-Startup·기업마당 공고를 받아 /stats/support.json 에 둠 (deploy/support-fetch.py).
//   인증키는 서버에만 있고, 이 파일에는 공고 내용만 있음.
// - 첫 화면(#support-root, 한국어일 때만): 마감이 가까운 공고 3개 + 공고 페이지 링크. 공고가 없으면 칸 전체를 숨김.
// - 공고 페이지(#support-page-root, /ko/support/, /support/): 검색·분야 고르기·마감 임박 순 목록.
// - 공고마다 "이 공고로 신청서 쓰기" → 공고 내용이 들어간 신청서 프롬프트를 복사하거나 AI에서 바로 열기.
//   프롬프트는 빈칸 없이 바로 붙여넣는 형태이고, 모르는 정보는 AI가 먼저 물어봄.
// - 기록: GA4 support_copy / support_original, 서버 /e.txt?e=sup&t=s&n=1|2&v=copy|orig
(function () {
  var homeRoot = document.getElementById('support-root');
  var pageRoot = document.getElementById('support-page-root');
  if (!homeRoot && !pageRoot) return;
  var SRC = '/stats/support.json';
  var SOURCES = { kstartup: 'K-Startup', bizinfo: '기업마당' };
  var PAGE_SIZE = 20;

  var TEXT = {
    ko: {
      kind: '지원사업',
      homeTitle: '마감이 다가오는 정부 지원사업',
      homeLead: '공고를 고르면 신청서 초안을 쓰는 프롬프트에 공고 내용이 미리 들어가요. 붙여넣으면 AI가 필요한 것부터 물어봐요.',
      all: '지원사업 공고 전체 보기',
      write: '이 공고로 신청서 쓰기',
      close: '접기',
      how: '공고 내용과 신청서 작성 순서가 담긴 프롬프트예요. 붙여넣으면 AI가 자격 확인에 필요한 질문부터 하고, 항목별 초안과 평가위원 관점의 점검까지 해 줘요.',
      copy: '신청서 프롬프트 복사',
      copied: '신청서 프롬프트를 복사했어요. AI 채팅에 붙여넣으세요',
      original: '공고 원문 보기',
      dday: 'D-{n}', today: '오늘 마감', open: '상시·예산 소진 시',
      period: '접수 {a} ~ {b}', until: '{b}까지',
      search: '공고 이름, 기관, 대상으로 찾기',
      allField: '전체',
      count: '공고 {n}개',
      none: '찾는 조건에 맞는 공고가 없어요. 다른 말로 찾아보세요.',
      more: '공고 더 보기',
      updated: '{t} 기준 · 출처 {s}',
      emptyTitle: '공고를 준비하고 있어요',
      empty: '아직 공고를 받아 오지 못했어요. 잠시 뒤 다시 와 주세요. 그동안은 K-Startup이나 기업마당에서 공고를 직접 볼 수 있어요.',
      loadFail: '공고를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.',
      itemName: '지원사업 신청서',
      note: '공고 내용은 요약이에요. 신청 전에 꼭 공고 원문에서 자격과 서류를 확인하세요.'
    },
    en: {
      kind: 'GRANTS',
      homeTitle: 'Korean government support programs closing soon',
      homeLead: 'Pick a program and the application-writing prompt comes with its details filled in. Paste it and the AI asks what it needs first.',
      all: 'See all support programs',
      write: 'Write an application for this',
      close: 'Close',
      how: 'This prompt carries the program details and the steps for writing the application. The AI first asks the questions it needs to check eligibility, then drafts each section and reviews it like an evaluator.',
      copy: 'Copy the application prompt',
      copied: 'Application prompt copied. Paste it into your AI chat',
      original: 'Open the original notice',
      dday: 'D-{n}', today: 'Closes today', open: 'Open until budget runs out',
      period: 'Apply {a} – {b}', until: 'Until {b}',
      search: 'Search by name, agency or target',
      allField: 'All',
      count: '{n} programs',
      none: 'No programs match. Try other words.',
      more: 'Show more',
      updated: 'As of {t} KST · Source {s}',
      emptyTitle: 'Programs are on the way',
      empty: "We haven't loaded any programs yet. Please check back soon, or browse K-Startup or Bizinfo directly.",
      loadFail: "Couldn't load the programs. Please try again later.",
      itemName: 'Support program application',
      note: 'Details are a summary. Always check eligibility and documents in the original notice before applying.'
    }
  };
  function lang() { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }
  function t() { return TEXT[lang()]; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function track(name, p) { if (window.gtag) gtag('event', name, p || {}); }
  function log(v) { if (window.Feedback) window.Feedback.log({ e: 'sup', t: 's', n: homeRoot ? 1 : 2, v: v }); }

  // ---------- 복사 (첫 화면은 ButtonApp, 다른 페이지는 직접) ----------
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }
  function copy(text) {
    if (window.ButtonApp && window.ButtonApp.copyText) return Promise.resolve(window.ButtonApp.copyText(text));
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  var toastTimer;
  function toast(msg) {
    if (window.ButtonApp && window.ButtonApp.toast) return window.ButtonApp.toast(msg);
    var box = document.querySelector('.toast');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove('show'); }, 2600);
  }

  // ---------- 날짜 ----------
  function todayISO(data) {
    // 서버 기준(한국 시간) 날짜보다 기기 날짜가 늦으면 기기 날짜를 씀
    var d = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    return data && data.today && data.today > d ? data.today : d;
  }
  function daysLeft(end, today) {
    if (!end) return null;
    return Math.round((Date.parse(end) - Date.parse(today)) / 86400000);
  }
  function short(d) { return d ? d.slice(5).replace('-', '.') : ''; }
  function badge(it, today) {
    var tx = t(), n = daysLeft(it.end, today);
    if (n == null) return { text: tx.open, cls: 'is-open' };
    if (n <= 0) return { text: tx.today, cls: 'is-urgent' };
    return { text: fmt(tx.dday, { n: n }), cls: n <= 7 ? 'is-urgent' : '' };
  }
  function periodText(it) {
    var tx = t();
    if (it.start && it.end) return fmt(tx.period, { a: short(it.start), b: short(it.end) });
    if (it.end) return fmt(tx.until, { b: short(it.end) });
    return it.endText || '';
  }

  // ---------- 신청서 프롬프트 ----------
  function prompt(it, data) {
    var today = todayISO(data);
    var n = daysLeft(it.end, today);
    var src = SOURCES[it.src] || it.src;
    var L = [];
    if (lang() === 'ko') {
      L.push('[지원사업 신청서 쓰기]');
      L.push('아래 정부 지원사업 공고에 낼 신청서(사업계획서) 초안을 저와 함께 써 주세요.');
      L.push('');
      L.push('■ 공고 정보 (출처: ' + src + ', ' + today + ' 기준 요약)');
      L.push('- 공고명: ' + it.title);
      if (it.org) L.push('- 주관·수행기관: ' + it.org);
      if (it.start || it.end) L.push('- 접수기간: ' + (it.start || '') + ' ~ ' + (it.end || '') + (n != null ? ' (마감까지 ' + Math.max(n, 0) + '일)' : ''));
      else if (it.endText) L.push('- 접수기간: ' + it.endText);
      if (it.target) L.push('- 지원대상: ' + it.target);
      if (it.age) L.push('- 업력 조건: ' + it.age);
      if (it.region) L.push('- 지역: ' + it.region);
      if (it.field) L.push('- 분야: ' + it.field);
      if (it.summary) L.push('- 사업 요약: ' + it.summary);
      L.push('- 공고 원문: ' + it.url);
      L.push('');
      L.push('■ 진행 순서');
      L.push('1. 공고 원문 링크를 열 수 있으면 열어서 신청 자격, 제출 서류, 평가 항목과 배점, 신청서 양식의 목차를 확인해 주세요. 열 수 없으면 이런 사업에서 흔히 쓰는 목차(문제 인식, 해결 방안, 성장 전략, 팀 구성)로 진행하되, 실제 양식과 다를 수 있다고 먼저 알려 주세요.');
      L.push('2. 바로 쓰지 말고, 신청서에 꼭 필요한데 제가 아직 말하지 않은 정보를 질문해 주세요. 한 번에 7개 이내로, 답하기 쉬운 것부터 물어 주세요. (예: 회사·팀 소개, 아이템과 고객, 지금까지의 성과와 숫자, 지원금을 쓸 곳, 앞으로의 일정)');
      L.push('3. 제 답을 받으면 먼저 자격 확인 결과를 짧게 알려 주세요: 지원할 수 있어 보이는지, 제가 따로 확인해야 할 조건은 무엇인지.');
      L.push('4. 그다음 양식 목차에 맞춰 항목별 초안을 써 주세요. 평가 항목에 맞춰 쓰고, 주장마다 근거(숫자, 사례, 일정)를 붙여 주세요. 제가 말하지 않은 사실은 지어내지 말고 [확인 필요: …]로 표시해 주세요.');
      L.push('5. 마지막으로 평가위원이 되어 초안을 100점 만점으로 매기고, 점수를 가장 많이 올릴 수정 3가지를 알려 주세요.');
    } else {
      L.push('[Write a government support program application]');
      L.push('Help me draft an application (business plan) for the Korean government support program below.');
      L.push('');
      L.push('■ Program details (source: ' + src + ', summary as of ' + today + ', originally in Korean)');
      L.push('- Program: ' + it.title);
      if (it.org) L.push('- Agency: ' + it.org);
      if (it.start || it.end) L.push('- Application period: ' + (it.start || '') + ' ~ ' + (it.end || '') + (n != null ? ' (' + Math.max(n, 0) + ' days left)' : ''));
      else if (it.endText) L.push('- Application period: ' + it.endText);
      if (it.target) L.push('- Eligible applicants: ' + it.target);
      if (it.age) L.push('- Business age: ' + it.age);
      if (it.region) L.push('- Region: ' + it.region);
      if (it.field) L.push('- Field: ' + it.field);
      if (it.summary) L.push('- Summary: ' + it.summary);
      L.push('- Original notice: ' + it.url);
      L.push('');
      L.push('■ Steps');
      L.push('1. If you can open the original notice, check eligibility, required documents, evaluation criteria and scores, and the outline of the application form. If you cannot, use the outline these programs usually ask for (problem, solution, growth strategy, team) and tell me it may differ from the real form.');
      L.push("2. Don't write yet. First ask me what the application needs that I haven't told you, up to 7 questions at a time, easiest first (for example: company and team, product and customers, results and numbers so far, how the grant will be used, timeline).");
      L.push('3. After my answers, briefly tell me whether I look eligible and which conditions I should double-check.');
      L.push('4. Then draft each section following the form outline, matched to the evaluation criteria, with evidence (numbers, cases, timeline) for every claim. Never invent facts I did not give you; mark them [needs checking: …]. The application must be written in Korean, so write the draft in Korean and add a short English note under each section.');
      L.push('5. Finally, act as an evaluator: score the draft out of 100 and give the 3 changes that would raise the score most.');
    }
    return L.join('\n');
  }

  // ---------- 공고 카드 ----------
  function card(it, data, opened) {
    var tx = t(), today = todayISO(data);
    var li = el('li', 'sp-item');
    var head = el('div', 'sp-head');
    var b = badge(it, today);
    head.appendChild(el('span', 'sp-badge ' + b.cls, b.text));
    head.appendChild(el('span', 'sp-org', [it.org, SOURCES[it.src]].filter(Boolean).join(' · ')));
    li.appendChild(head);
    li.appendChild(el('h3', 'sp-title', it.title));
    var meta = [periodText(it), it.region, it.field].filter(Boolean).join(' · ');
    if (meta) li.appendChild(el('p', 'sp-meta', meta));
    if (it.target) li.appendChild(el('p', 'sp-target', it.target));

    var toggle = el('button', 'sp-write', tx.write);
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    li.appendChild(toggle);

    var panel = el('div', 'sp-panel');
    panel.hidden = true;
    panel.appendChild(el('p', 'sp-how', tx.how));
    var row = el('div', 'sp-actions');
    var copyBtn = el('button', 'pv-copy sp-copy', tx.copy);
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', function () {
      copy(prompt(it, data)).then(function () {
        toast(tx.copied);
        copyBtn.classList.add('is-done');
        setTimeout(function () { copyBtn.classList.remove('is-done'); }, 1600);
      });
      track('support_copy', { source: it.src, place: homeRoot ? 'home' : 'page' });
      log('copy');
      if (window.Feedback) window.Feedback.remember({ t: 's', n: homeRoot ? 1 : 2, name: tx.itemName });
    });
    row.appendChild(copyBtn);
    var orig = el('a', 'sp-orig', tx.original + ' ↗');
    orig.href = it.url;
    orig.target = '_blank';
    orig.rel = 'noopener';
    orig.addEventListener('click', function () { track('support_original', { source: it.src }); log('orig'); });
    row.appendChild(orig);
    panel.appendChild(row);
    if (window.AIOpen) panel.appendChild(window.AIOpen.row({
      getText: function () { return prompt(it, data); },
      item: { t: 's', n: homeRoot ? 1 : 2, name: tx.itemName },
      source: 'support',
      compact: true
    }));
    panel.appendChild(el('p', 'sp-note', tx.note));
    li.appendChild(panel);

    function set(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? tx.close : tx.write;
      li.classList.toggle('is-open', open);
    }
    toggle.addEventListener('click', function () { set(panel.hidden); });
    if (opened) set(true);
    return li;
  }

  function sourcesLine(data) {
    var names = [];
    var s = data.sources || {};
    Object.keys(SOURCES).forEach(function (k) { if (String(s[k] || '').indexOf('ok') === 0) names.push(SOURCES[k]); });
    if (!names.length) (data.items || []).forEach(function (it) { var n = SOURCES[it.src]; if (n && names.indexOf(n) < 0) names.push(n); });
    return fmt(t().updated, { t: data.updated || '', s: names.join(', ') });
  }

  // ---------- 데이터 ----------
  var data = null, failed = false;
  function load() {
    // 10분 단위로 주소를 바꿔, 중간 캐시가 있어도 새 목록을 받음
    var bust = Math.floor(Date.now() / 600000);
    return fetch(SRC + '?t=' + bust, { cache: 'no-store', credentials: 'omit' })
      .then(function (r) {
        if (r.status === 404) return { items: [] }; // 서버가 아직 한 번도 받지 않음 → '준비 중'
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (d) {
        var today = todayISO(d);
        d.items = (d.items || []).filter(function (it) { return it && it.title && it.url && (!it.end || it.end >= today); });
        data = d;
      })
      .catch(function () { failed = true; data = { items: [] }; });
  }

  // ---------- 첫 화면 ----------
  function renderHome() {
    if (!homeRoot) return;
    var section = homeRoot.closest('section') || homeRoot;
    homeRoot.textContent = '';
    if (!data || !data.items.length || lang() !== 'ko') { section.hidden = true; return; }
    section.hidden = false;
    var tx = t();
    var label = el('p', 'page-label');
    label.appendChild(el('span', 'page-label-kind', tx.kind));
    homeRoot.appendChild(label);
    var h = el('h2', 'support-title', tx.homeTitle);
    h.id = 'support-title';
    homeRoot.appendChild(h);
    homeRoot.appendChild(el('p', 'support-lead', tx.homeLead));
    // 마감일이 있는 공고 중 가까운 것 3개 (없으면 상시 공고)
    var dated = data.items.filter(function (it) { return it.end; });
    var list = el('ul', 'sp-list');
    (dated.length ? dated : data.items).slice(0, 3).forEach(function (it) { list.appendChild(card(it, data)); });
    homeRoot.appendChild(list);
    var more = el('div', 'support-more');
    var a = el('a', 'recipes-home-all support-all', tx.all + ' (' + data.items.length + ')');
    a.href = '/ko/support/';
    more.appendChild(a);
    more.appendChild(el('span', 'sp-updated', sourcesLine(data)));
    homeRoot.appendChild(more);
  }

  // ---------- 공고 페이지 ----------
  var state = { q: '', field: '', shown: PAGE_SIZE };
  function fieldsOf(items) {
    var count = {};
    items.forEach(function (it) { if (it.field) count[it.field] = (count[it.field] || 0) + 1; });
    return Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 8);
  }
  function matches(it) {
    if (state.field && it.field !== state.field) return false;
    if (!state.q) return true;
    var hay = [it.title, it.org, it.target, it.region, it.field, it.summary].join(' ').toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return !w || hay.indexOf(w) >= 0; });
  }
  function renderPage() {
    if (!pageRoot) return;
    var tx = t();
    pageRoot.textContent = '';
    if (!data || !data.items.length) {
      var box = el('div', 'sp-empty');
      box.appendChild(el('h2', null, failed ? tx.loadFail : tx.emptyTitle));
      if (!failed) box.appendChild(el('p', null, tx.empty));
      var links = el('p', 'sp-empty-links');
      [['K-Startup', 'https://www.k-startup.go.kr/'], ['기업마당', 'https://www.bizinfo.go.kr/']].forEach(function (x) {
        var a = el('a', 'recipes-home-all sp-site', x[0] + ' ↗'); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener';
        links.appendChild(a);
      });
      box.appendChild(links);
      pageRoot.appendChild(box);
      return;
    }
    var tools = el('div', 'sp-tools');
    var input = el('input', 'sp-search');
    input.type = 'search';
    input.placeholder = tx.search;
    input.setAttribute('aria-label', tx.search);
    input.value = state.q;
    tools.appendChild(input);
    var chips = el('div', 'sp-chips');
    [''].concat(fieldsOf(data.items)).forEach(function (f) {
      var c = el('button', 'sp-chip', f || tx.allField);
      c.type = 'button';
      c.setAttribute('aria-pressed', String(state.field === f));
      c.addEventListener('click', function () { state.field = f; state.shown = PAGE_SIZE; renderPage(); });
      chips.appendChild(c);
    });
    tools.appendChild(chips);
    pageRoot.appendChild(tools);

    var found = data.items.filter(matches);
    var status = el('p', 'sp-count', fmt(tx.count, { n: found.length }) + ' · ' + sourcesLine(data));
    status.setAttribute('aria-live', 'polite');
    pageRoot.appendChild(status);
    var list = el('ul', 'sp-list is-page');
    found.slice(0, state.shown).forEach(function (it) { list.appendChild(card(it, data)); });
    pageRoot.appendChild(list);
    if (!found.length) pageRoot.appendChild(el('p', 'sp-none', tx.none));
    if (found.length > state.shown) {
      var more = el('button', 'recipes-home-all sp-more', tx.more);
      more.type = 'button';
      more.addEventListener('click', function () { state.shown += PAGE_SIZE; renderPage(); });
      pageRoot.appendChild(more);
    }
    var timer;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = input.value.trim(); state.shown = PAGE_SIZE;
        renderPage();
        var again = pageRoot.querySelector('.sp-search');
        if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      }, 250);
    });
  }

  function render() { renderHome(); renderPage(); }
  if (homeRoot) { var s = homeRoot.closest('section'); if (s) s.hidden = true; }
  load().then(render);
  new MutationObserver(function () { if (data) setTimeout(render, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
