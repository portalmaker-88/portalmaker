// 찾기 도우미: (1) 버튼 미리보기 창 (2) 버튼·레시피 통합 검색 (3) 첫 화면 "무엇을 만들까요?" 칩
//
// - 버튼을 누르면 바로 복사하지 않고 아래에서 올라오는 창을 엶: 이 버튼이 하는 일, AI가 물어볼 질문,
//   받게 될 결과물, [프롬프트 복사], 이 버튼이 들어간 레시피.
// - 헤더의 검색 버튼(또는 / 키)으로 검색 창을 엶. 버튼 이름·프롬프트, 레시피 이름·카테고리·단계를
//   한국어와 영어 둘 다에서 찾음. 칩을 누르면 그 결과물에 맞는 검색어로 검색 창이 열림.
// - 버튼 데이터는 i18n.js의 window.ButtonApp, 레시피 데이터는 side-panel.js의 window.RecipePanel에서 받음.
(function () {
  var app = window.ButtonApp;
  if (!app || !app.count) return;

  var TEXT = {
    ko: {
      asks: 'AI가 먼저 물어볼 질문',
      gets: '받게 될 결과물',
      copy: '프롬프트 복사',
      copied: '복사했어요. AI 채팅에 붙여넣으세요',
      detail: '전체 프롬프트 보기',
      inRecipes: '이 버튼이 들어간 레시피',
      recipe: '레시피',
      close: '닫기',
      loading: '프롬프트를 불러오는 중이에요…',
      placeholder: '예: 보고서, 메일, SWOT, 회의록',
      searchTitle: '버튼과 레시피 검색',
      recipes: '레시피',
      buttons: '버튼',
      more: '더 보기',
      none: '찾는 결과가 없어요. 다른 말로 검색해 보세요.',
      hint: '만들고 싶은 결과물이나 하고 싶은 일을 적어 보세요.',
      steps: '단계',
      ready: '시작하기 전에',
      readyText: 'AI가 첫 질문으로 "{x}"을(를) 물어봐요. 미리 생각해 두거나 자료를 준비해 두세요.',
      howto: '같은 AI 대화에 차례로 붙여넣으세요. AI가 질문하면 답하고, 결과가 나오면 다음 단계로 넘어가요.',
      stepN: '{n}단계',
      copyStep: '{n}단계 복사: {label}',
      copyAgain: '다시 복사',
      allDone: '모든 단계를 복사했어요. AI 대화에서 결과물을 확인하세요.',
      restart: '처음부터 다시',
      copyAll: '전체를 한 번에 복사',
      copyAllHint: '단계를 하나로 묶은 긴 프롬프트예요. AI가 한 단계씩 진행하고, "다음"이라고 하면 넘어가요.',
      copiedAll: '전체 레시피를 복사했어요. AI 채팅에 붙여넣으세요',
      share: '공유',
      progressLabel: '{a}/{b}단계 완료',
      allHead: '아래 {n}단계를 차례로 진행해서 "{name}"을(를) 완성해 주세요.\n- 한 번에 한 단계만 진행하고, 단계가 끝나면 결과를 보여 준 뒤 멈춰 주세요. 제가 "다음"이라고 하면 다음 단계로 넘어가요.\n- 앞 단계에서 이미 답한 내용은 다시 묻지 말고 이어서 써 주세요.\n- 1단계를 시작하기 전에 필요한 질문부터 해 주세요.',
      allStep: '[{n}단계: {label}]',
      exTitle: '이렇게 나옵니다 (예시)',
      exNote: '가상의 회사로 만든 예시예요. 실제 결과는 대화에 따라 달라요.',
      exAsk: 'AI 첫 질문에 이렇게 답했어요',
      exResult: '마지막 버튼까지 끝낸 결과물',
      nextTitle: '이 다음에 많이 누르는 버튼',
      nextNote: '레시피 {n}개에서 이 버튼 바로 뒤에 왔어요',
      reqOpen: '찾는 레시피가 없나요? 요청하기',
      reqTitle: '어떤 레시피가 있으면 좋을까요?',
      reqLead: '요청이 많은 것부터 새 레시피로 만들어요. 고른 항목은 개수로만 셉니다.',
      reqJob: '어떤 일에 쓰나요?',
      reqKind: '어떤 결과물이 필요한가요?',
      reqSend: '요청 보내기',
      reqPick: '두 가지를 하나씩 골라 주세요',
      reqThanks: '고마워요! 요청이 많은 것부터 새 레시피로 만들게요.',
      reqJobs: { biz: '신사업·전략', mkt: '마케팅·브랜딩', pm: '서비스·기획(PM)', sales: '영업·고객응대', hr: '인사·조직', ops: '운영·문제해결', data: '데이터·자동화', office: '일반 사무·보고', etc: '기타' },
      reqKinds: { report: '보고서', plan: '기획·제안서', email: '메일·메시지', slides: '발표자료', content: '마케팅 콘텐츠', analysis: '분석·정리', sheet: '엑셀·표', etc: '기타' }
    },
    en: {
      asks: 'The AI will ask you first',
      gets: 'What you get',
      copy: 'Copy prompt',
      copied: 'Copied. Paste it into your AI chat',
      detail: 'See the full prompt',
      inRecipes: 'Recipes that use this button',
      recipe: 'Recipe',
      close: 'Close',
      loading: 'Loading the prompt…',
      placeholder: 'e.g. report, email, SWOT, meeting minutes',
      searchTitle: 'Search buttons and recipes',
      recipes: 'Recipes',
      buttons: 'Buttons',
      more: 'Show more',
      none: 'Nothing found. Try other words.',
      hint: 'Type what you want to make or do.',
      steps: 'steps',
      ready: 'Before you start',
      readyText: 'The AI will first ask you about: {x}. Think about it or have your material ready.',
      howto: 'Paste each step into the same AI chat. Answer the AI\'s questions, and move on once you have the result.',
      stepN: 'Step {n}',
      copyStep: 'Copy step {n}: {label}',
      copyAgain: 'Copy again',
      allDone: 'All steps copied. Check the result in your AI chat.',
      restart: 'Start over',
      copyAll: 'Copy all steps at once',
      copyAllHint: 'One long prompt with every step. The AI goes one step at a time and moves on when you say "next".',
      copiedAll: 'Whole recipe copied. Paste it into your AI chat',
      share: 'Share',
      progressLabel: '{a} of {b} steps done',
      allHead: 'Work through the {n} steps below, in order, to produce "{name}".\n- Do one step at a time. When a step is done, show the result and stop. Move to the next step when I say "next".\n- Do not ask again for anything I already answered in an earlier step; build on it.\n- Before step 1, ask me what you need first.',
      allStep: '[Step {n}: {label}]',
      exTitle: 'What you get (example)',
      exNote: 'An example made with a fictional company. Your results will depend on your chat.',
      exAsk: "Answer to the AI's first question",
      exResult: 'Result after the last button',
      nextTitle: 'Often pressed next',
      nextNote: 'Came right after this button in {n} recipes',
      reqOpen: "Can't find your recipe? Request one",
      reqTitle: 'What recipe would help you?',
      reqLead: 'We build the most requested ones first. Your picks are only counted.',
      reqJob: 'What kind of work?',
      reqKind: 'What do you need to produce?',
      reqSend: 'Send request',
      reqPick: 'Please pick one of each',
      reqThanks: 'Thanks! We build the most requested recipes first.',
      reqJobs: { biz: 'Strategy', mkt: 'Marketing', pm: 'Product (PM)', sales: 'Sales & CS', hr: 'HR', ops: 'Operations', data: 'Data & automation', office: 'Office & reporting', etc: 'Other' },
      reqKinds: { report: 'Report', plan: 'Plan or proposal', email: 'Email or message', slides: 'Slides', content: 'Marketing content', analysis: 'Analysis', sheet: 'Spreadsheet', etc: 'Other' }
    }
  };

  // 첫 화면 칩 → 찾을 말들 (한국어·영어 아무거나 걸리면 결과에 나옴)
  var CHIPS = {
    report: ['보고', 'report'],
    plan: ['기획', '제안', '사업계획', 'plan', 'proposal'],
    email: ['메일', 'email', 'e-mail'],
    slides: ['발표', '피치', 'ppt', '슬라이드', 'slide', 'pitch', 'deck', 'presentation'],
    marketing: ['마케팅', 'sns', '광고', '카피', '캠페인', '브랜딩', 'marketing', 'campaign', 'ad copy', 'brand'],
    analysis: ['분석', 'analysis', 'analyze']
  };

  function lang() { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }
  function t() { return TEXT[lang()]; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function track(name, params) { if (window.gtag) gtag('event', name, params || {}); }
  // 서버 기록 (js/feedback.js → /e.txt → deploy/site-stats.py → 대시보드 events 탭). 숫자와 짧은 값만
  function srv(params) { if (window.Feedback) window.Feedback.log(params); }
  function remember(type, n, name) { if (window.Feedback) window.Feedback.remember({ t: type, n: n, name: name }); }

  // 프롬프트에서 첫 줄(하는 일), AI가 물어볼 질문, 결과물 설명을 뽑음 (tools/build_seo_pages.py와 같은 규칙)
  function parsePrompt(text) {
    var lines = String(text || '').split('\n').map(function (l) { return l.trim(); });
    var intro = '';
    for (var i = 0; i < lines.length; i++) if (lines[i]) { intro = lines[i]; break; }
    var questions = [];
    lines.forEach(function (l) {
      var m = l.match(/^\d\)\s*(.+)$/);
      if (m) questions.push(m[1].replace(/\s*\((?:보기|options)\s*:.*\)\s*$/i, '').trim());
    });
    var output = '';
    var mk = text.indexOf('[작성]') >= 0 ? '[작성]' : '[Write]';
    if (text.indexOf(mk) >= 0) {
      output = text.split(mk)[1].split('\n').slice(1).map(function (l) { return l.trim(); }).filter(Boolean).join(' ');
    }
    return { intro: intro, questions: questions, output: output };
  }

  // ===== 공통: 아래에서 올라오는 창 =====
  var lastFocus = null;
  function makeSheet(id, labelledBy) {
    var wrap = el('div', 'sheet');
    wrap.id = id;
    wrap.hidden = true;
    var backdrop = el('div', 'sheet-backdrop');
    var box = el('div', 'sheet-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', labelledBy);
    box.tabIndex = -1;
    var close = el('button', 'sheet-close');
    close.type = 'button';
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    var body = el('div', 'sheet-body');
    box.appendChild(close);
    box.appendChild(body);
    wrap.appendChild(backdrop);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    var api = {
      wrap: wrap, box: box, body: body, close: close,
      isOpen: function () { return !wrap.hidden; },
      open: function () {
        if (!openSheet) lastFocus = document.activeElement; else if (openSheet !== api) openSheet.hide(true);
        close.setAttribute('aria-label', t().close);
        wrap.hidden = false;
        document.documentElement.classList.add('sheet-open');
        openSheet = api;
        requestAnimationFrame(function () { wrap.classList.add('show'); });
      },
      hide: function (keepFocus) {
        if (wrap.hidden) return;
        wrap.classList.remove('show');
        wrap.hidden = true;
        if (openSheet === api) openSheet = null;
        if (!openSheet) document.documentElement.classList.remove('sheet-open');
        if (!keepFocus && lastFocus && lastFocus.focus) { lastFocus.focus({ preventScroll: true }); lastFocus = null; }
      }
    };
    backdrop.addEventListener('click', function () { api.hide(); });
    close.addEventListener('click', function () { api.hide(); });
    return api;
  }
  var openSheet = null;

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openSheet) { e.stopPropagation(); openSheet.hide(); return; }
    // 입력칸 밖에서 / 키를 누르면 검색 창
    if (e.key === '/' && !openSheet && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') && !(e.target && e.target.isContentEditable)) {
      e.preventDefault();
      openSearch('', null, 'key');
    }
  }, true);

  // 창 안에서 Tab 키가 창 밖으로 나가지 않게
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !openSheet) return;
    var f = openSheet.box.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
    f = Array.prototype.filter.call(f, function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  function recipesFor(n) {
    if (!window.RecipePanel) return [];
    return window.RecipePanel.list().filter(function (r) { return r.steps.indexOf(n) >= 0; });
  }

  function openRecipe(no, from) {
    if (from === 'search' || from === 'chip') track('search_select', { result_type: 'recipe', recipe_number: no, from: from });
    openRunner(no, from);
  }

  // ===== (1) 버튼 미리보기 =====
  var preview = makeSheet('preview-sheet', 'preview-title');
  var current = 0;

  function renderPreview() {
    var n = current;
    var b = app.getButton(n);
    if (!b) return;
    var tx = t();
    var body = preview.body;
    body.textContent = '';

    var head = el('div', 'pv-head');
    head.appendChild(el('span', 'pv-num', pad(n)));
    var h = el('h2', 'pv-title', b.name);
    h.id = 'preview-title';
    head.appendChild(h);
    body.appendChild(head);

    if (!b.prompt) {
      body.appendChild(el('p', 'pv-intro', tx.loading));
    } else {
      var p = parsePrompt(b.prompt);
      if (p.intro) body.appendChild(el('p', 'pv-intro', p.intro));
      if (p.questions.length) {
        body.appendChild(el('h3', 'pv-sub', tx.asks));
        var ol = el('ol', 'pv-questions');
        p.questions.forEach(function (q) { ol.appendChild(el('li', '', q)); });
        body.appendChild(ol);
      }
      if (p.output) {
        body.appendChild(el('h3', 'pv-sub', tx.gets));
        body.appendChild(el('p', 'pv-output', p.output));
      }
    }

    var actions = el('div', 'pv-actions');
    var copyBtn = el('button', 'pv-copy', tx.copy);
    copyBtn.type = 'button';
    copyBtn.disabled = !b.prompt;
    copyBtn.addEventListener('click', function () {
      var persona = window.Personas ? window.Personas.current() : '';
      var done = persona ? copyPersona(n, persona, 'preview') : app.copyButton(n, 'preview');
      done.then(function (ok) {
        if (!ok) return;
        copyBtn.textContent = tx.copied;
        copyBtn.classList.add('is-done');
        remember('b', n, b.name);
      });
    });
    // 인물 카드: 고르면 복사·AI 열기에 그 사람의 시선이 붙음 (js/personas.js)
    if (window.Personas && b.prompt) body.appendChild(window.Personas.row({
      source: 'preview', n: n,
      onChange: function () { copyBtn.textContent = tx.copy; copyBtn.classList.remove('is-done'); }
    }));
    actions.appendChild(copyBtn);
    var detail = el('a', 'pv-detail', tx.detail);
    detail.href = (lang() === 'ko' ? '/ko' : '') + '/prompts/' + n + '/';
    actions.appendChild(detail);
    body.appendChild(actions);
    if (window.AIOpen) body.appendChild(window.AIOpen.row({
      getText: function () { var x = app.getButton(n); return x && withPersona(x.prompt); },
      item: { t: 'b', n: n, name: b.name },
      source: 'preview'
    }));

    var rs = recipesFor(n);
    if (rs.length) {
      body.appendChild(el('h3', 'pv-sub', tx.inRecipes + ' (' + rs.length + ')'));
      var ul = el('ul', 'pv-recipes');
      rs.slice(0, 4).forEach(function (r) {
        var li = el('li');
        var a = el('button', 'pv-recipe');
        a.type = 'button';
        a.appendChild(el('span', 'pv-recipe-no', tx.recipe + ' ' + r.no));
        a.appendChild(el('span', 'pv-recipe-name', r.name));
        a.addEventListener('click', function () { openRecipe(r.no, 'preview'); });
        li.appendChild(a);
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }

    var nx = nextButtons(n);
    if (nx.length) {
      body.appendChild(el('h3', 'pv-sub', tx.nextTitle));
      var nl = el('ul', 'pv-next');
      nx.forEach(function (x) {
        var nb = app.getButton(x.n);
        if (!nb) return;
        var li = el('li');
        var a = el('button', 'pv-next-btn');
        a.type = 'button';
        a.appendChild(el('span', 'pv-next-num', pad(x.n)));
        a.appendChild(el('span', 'pv-next-name', nb.name));
        a.appendChild(el('span', 'pv-next-sub', fmt(tx.nextNote, { n: x.c })));
        a.addEventListener('click', function () {
          track('next_button', { from_button: n, button_number: x.n });
          openPreview(x.n, 'next');
        });
        li.appendChild(a);
        nl.appendChild(li);
      });
      body.appendChild(nl);
    }
  }

  // 인물 카드를 고른 상태면 프롬프트 앞에 그 사람의 시선 단락을 붙임
  function withPersona(text) { return text && window.Personas ? window.Personas.apply(text) : text; }
  function copyPersona(n, persona, source) {
    var x = app.getButton(n);
    if (!x || !x.prompt) return Promise.resolve(false);
    return app.copyText(window.Personas.apply(x.prompt, persona)).then(function (ok) {
      if (ok) app.toast(t().copied);
      if (ok) track('button_copy', { button_number: n, source: source, persona: persona });
      if (ok) srv({ e: 'copy', t: 'b', n: n, v: source === 'preview' || source === 'runner' ? source : 'other' });
      return ok;
    });
  }

  // 레시피에서 n번 바로 뒤에 온 버튼을 세어 많은 순으로 3개 (같으면 번호 순)
  function nextButtons(n) {
    if (!window.RecipePanel) return [];
    var cnt = {};
    window.RecipePanel.list().forEach(function (r) {
      for (var i = 0; i < r.steps.length - 1; i++) {
        if (r.steps[i] === n && r.steps[i + 1] !== n) cnt[r.steps[i + 1]] = (cnt[r.steps[i + 1]] || 0) + 1;
      }
    });
    return Object.keys(cnt).map(function (k) { return { n: +k, c: cnt[k] }; })
      .sort(function (a, b) { return b.c - a.c || a.n - b.n; }).slice(0, 3);
  }

  function openPreview(n, source) {
    current = n;
    renderPreview();
    preview.open();
    preview.box.scrollTop = 0;
    preview.box.focus({ preventScroll: true });
    track('preview_open', { button_number: n, source: source || 'tile' });
  }

  // ===== (2) 검색 =====
  var search = makeSheet('search-sheet', 'search-title');
  search.wrap.classList.add('sheet-search');
  var sTitle = el('h2', 'sr-only');
  sTitle.id = 'search-title';
  var form = el('form', 'search-form');
  form.setAttribute('role', 'search');
  var input = el('input', 'search-input');
  input.type = 'search';
  input.setAttribute('enterkeyhint', 'search');
  input.autocomplete = 'off';
  var results = el('div', 'search-results');
  results.setAttribute('aria-live', 'polite');
  form.appendChild(input);
  search.body.appendChild(sTitle);
  search.body.appendChild(form);
  search.body.appendChild(results);
  form.addEventListener('submit', function (e) { e.preventDefault(); input.blur(); });

  var chipTerms = null; // 칩으로 열었을 때의 찾을 말들 (직접 고치면 사라짐)
  var chipKey = '';
  var shown = { recipes: 6, buttons: 6 };
  var logTimer = 0;

  function norm(s) { return String(s || '').toLowerCase(); }

  // 점수: 이름에 걸리면 높게, 카테고리·단계·프롬프트 본문은 낮게
  function scoreRecipe(r, terms, any) {
    var name = norm(r.nameKo + ' ' + r.nameEn), cat = norm(r.catKo + ' ' + r.catEn), all = norm(r.text);
    var total = 0, hit = 0;
    terms.forEach(function (w) {
      var s = name.indexOf(w) >= 0 ? 3 : cat.indexOf(w) >= 0 ? 2 : all.indexOf(w) >= 0 ? 1 : 0;
      if (s) hit++;
      total += s;
    });
    if (any ? !hit : hit < terms.length) return 0;
    return total;
  }
  function scoreButton(b, terms, any) {
    var name = norm(b.nameKo + ' ' + b.nameEn + ' ' + b.n);
    var intro = norm(parsePrompt(b.promptKo).intro + ' ' + parsePrompt(b.promptEn).intro);
    var all = norm(b.promptKo + ' ' + b.promptEn);
    var total = 0, hit = 0;
    terms.forEach(function (w) {
      var s = name.indexOf(w) >= 0 ? 4 : intro.indexOf(w) >= 0 ? 2 : all.indexOf(w) >= 0 && w.length > 1 ? 0.5 : 0;
      if (s) hit++;
      total += s;
    });
    if (any ? !hit : hit < terms.length) return 0;
    return total;
  }

  function runSearch() {
    var tx = t();
    var q = input.value.trim();
    results.textContent = '';
    var terms = chipTerms || norm(q).split(/\s+/).filter(Boolean);
    if (!terms.length) { results.appendChild(el('p', 'search-hint', tx.hint)); return; }
    var any = !!chipTerms;

    var recipes = (window.RecipePanel ? window.RecipePanel.list() : [])
      .map(function (r) { return { r: r, s: scoreRecipe(r, terms, any) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return a.r.no - b.r.no; }); // 레시피는 번호 오름차순
    var buttons = [];
    for (var n = 1; n <= app.count; n++) {
      var b = app.getButton(n);
      var s = scoreButton(b, terms, any);
      if (s > 0) buttons.push({ b: b, s: s });
    }
    buttons.sort(function (a, b) { return b.s - a.s || a.b.n - b.b.n; });
    // 칩 검색은 버튼 본문까지 넓게 걸리므로 이름·설명에 걸린 것만
    if (any) buttons = buttons.filter(function (x) { return x.s >= 2; });

    if (!recipes.length && !buttons.length) {
      results.appendChild(el('p', 'search-hint', tx.none));
      var rq = el('button', 'req-link', tx.reqOpen);
      rq.type = 'button';
      rq.addEventListener('click', function () { openRequest('search_none'); });
      results.appendChild(rq);
    }
    if (recipes.length) section(tx.recipes, recipes.length, 'recipes', recipes.slice(0, shown.recipes).map(function (x) {
      var r = x.r;
      var a = el('button', 'sr-item sr-recipe');
      a.type = 'button';
      var top = el('span', 'sr-meta');
      top.appendChild(el('span', 'sr-no', tx.recipe + ' ' + r.no));
      if (r.cat) top.appendChild(el('span', 'sr-cat', r.cat));
      a.appendChild(top);
      a.appendChild(el('span', 'sr-name', r.name));
      a.appendChild(el('span', 'sr-steps', r.steps.map(pad).join(' → ') + '  · ' + r.steps.length + ' ' + tx.steps));
      a.addEventListener('click', function () { openRecipe(r.no, chipKey ? 'chip' : 'search'); });
      return a;
    }));
    if (buttons.length) section(tx.buttons, buttons.length, 'buttons', buttons.slice(0, shown.buttons).map(function (x) {
      var b = x.b;
      var a = el('button', 'sr-item sr-button');
      a.type = 'button';
      var top = el('span', 'sr-meta');
      top.appendChild(el('span', 'sr-no', pad(b.n)));
      top.appendChild(el('span', 'sr-name', b.name));
      a.appendChild(top);
      var intro = parsePrompt(b.prompt).intro;
      if (intro) a.appendChild(el('span', 'sr-intro', intro));
      a.addEventListener('click', function () {
        track('search_select', { result_type: 'button', button_number: b.n, from: chipKey ? 'chip' : 'search' });
        openPreview(b.n, 'search');
      });
      return a;
    }));

    // 구글 애널리틱스: 무엇을 찾는지 (타자를 멈춘 뒤 한 번), 결과가 없던 검색어도 기록
    clearTimeout(logTimer);
    if (!chipTerms && q.length >= 2) {
      logTimer = setTimeout(function () {
        track('search', { search_term: q.slice(0, 80), recipe_results: recipes.length, button_results: buttons.length });
        srv({ e: 'srch', t: 'q', n: 1, v: recipes.length + buttons.length ? 'hit' : 'zero' }); // 검색어는 보내지 않음
      }, 1200);
    }
  }

  function section(title, count, key, items) {
    var sec = el('section', 'sr-section');
    sec.appendChild(el('h3', 'sr-title', title + ' ' + count));
    var list = el('div', 'sr-list');
    items.forEach(function (i) { list.appendChild(i); });
    sec.appendChild(list);
    if (count > shown[key]) {
      var more = el('button', 'sr-more', t().more);
      more.type = 'button';
      more.addEventListener('click', function () { shown[key] += 10; runSearch(); });
      sec.appendChild(more);
    }
    results.appendChild(sec);
  }

  input.addEventListener('input', function () {
    chipTerms = null; chipKey = '';
    shown = { recipes: 6, buttons: 6 };
    runSearch();
  });

  function openSearch(q, chip, from) {
    var tx = t();
    sTitle.textContent = tx.searchTitle;
    input.placeholder = tx.placeholder;
    input.setAttribute('aria-label', tx.searchTitle);
    input.value = q || '';
    chipKey = chip || '';
    chipTerms = chip ? CHIPS[chip] : null;
    shown = { recipes: 6, buttons: 6 };
    runSearch();
    search.open();
    results.scrollTop = 0;
    // 칩으로 열면 결과를 먼저 보여 주고(휴대폰 키보드가 결과를 가리지 않게), 검색 버튼으로 열면 바로 입력
    if (chip) search.box.focus({ preventScroll: true }); else input.focus({ preventScroll: true });
    if (chip) track('entry_chip', { chip: chip, language: lang() });
    else track('search_open', { from: from || 'header' });
  }

  var openBtn = document.getElementById('search-open');
  if (openBtn) openBtn.addEventListener('click', function () { openSearch('', null, 'header'); });

  Array.prototype.forEach.call(document.querySelectorAll('.make-chip'), function (c) {
    c.addEventListener('click', function () { openSearch(c.textContent.trim(), c.getAttribute('data-chip')); });
  });

  // 첫 화면 큰 검색창: 입력하고 찾기(또는 엔터)를 누르면 검색 창이 그 검색어로 열림. 비어 있으면 그냥 검색 창을 엶
  var heroForm = document.getElementById('hero-search');
  if (heroForm) heroForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var hi = document.getElementById('hero-search-input');
    var q = hi ? hi.value.trim() : '';
    openSearch(q, null, 'hero');
    if (q) track('search_hero', { search_term: q.slice(0, 80) });
  });


  // ===== (3) 레시피 진행기 =====
  // 레시피를 열면 단계 목록과 진행 막대를 보여 주고, 큰 버튼 하나로 "다음 단계"를 차례로 복사.
  // 복사한 단계는 기기에 저장돼(side-panel.js) 다음에 와도 이어서 할 수 있음. 전체를 한 번에 복사할 수도 있음
  var runner = makeSheet('runner-sheet', 'runner-title');
  runner.wrap.classList.add('sheet-runner');
  var runNo = 0;

  function fmt(str, map) { return str.replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; }); }

  // 예시 결과물: data/examples.js 를 처음 열 때만 불러옴 (finder.js 와 같은 버전 꼬리표)
  var exState = window.RECIPE_EXAMPLES ? 'ready' : 'idle';
  var exOpen = {};
  function loadExamples() {
    if (exState !== 'idle') return;
    exState = 'loading';
    var me = document.querySelector('script[src*="finder.js"]');
    var v = me && /\?v=([^&]+)/.exec(me.getAttribute('src'));
    var sc = document.createElement('script');
    sc.src = '/data/examples.js' + (v ? '?v=' + v[1] : '');
    sc.onload = function () { exState = 'ready'; if (runner.isOpen()) renderRunner(); };
    sc.onerror = function () { exState = 'failed'; };
    document.head.appendChild(sc);
  }
  function exampleFor(no) {
    var all = window.RECIPE_EXAMPLES;
    var x = all && all[String(no)];
    return x ? (x[lang()] || x.ko) : null;
  }
  function exampleBody(text) {
    var box = el('div', 'rn-ex-result');
    var ul = null;
    text.split('\n').forEach(function (line) {
      var l = line.trim();
      if (!l) { ul = null; return; }
      if (l.indexOf('■ ') === 0) { ul = null; box.appendChild(el('h4', '', l.slice(2))); }
      else if (l.indexOf('- ') === 0) { if (!ul) { ul = el('ul'); box.appendChild(ul); } ul.appendChild(el('li', '', l.slice(2))); }
      else { ul = null; box.appendChild(el('p', '', l)); }
    });
    return box;
  }
  function renderExample(r, body, tx) {
    var ex = exampleFor(r.no);
    if (!ex) return;
    var d = el('details', 'rn-ex');
    d.open = !!exOpen[r.no];
    d.appendChild(el('summary', '', tx.exTitle));
    d.appendChild(el('p', 'rn-ex-note', tx.exNote));
    var ask = el('div', 'rn-ex-ask');
    ask.appendChild(el('strong', '', tx.exAsk));
    ask.appendChild(el('p', '', ex.ask));
    d.appendChild(ask);
    d.appendChild(el('strong', 'rn-ex-h', tx.exResult));
    d.appendChild(exampleBody(ex.result));
    d.addEventListener('toggle', function () {
      if (d.open && !exOpen[r.no]) track('example_open', { recipe_number: r.no });
      exOpen[r.no] = d.open;
    });
    body.appendChild(d);
  }

  function renderRunner() {
    var RP = window.RecipePanel;
    var r = RP && RP.detail(runNo);
    if (!r) return;
    var tx = t();
    var body = runner.body;
    body.textContent = '';
    var doneN = r.steps.filter(function (x) { return RP.isDone(r.no, x.si); }).length;
    var next = null;
    for (var i = 0; i < r.steps.length; i++) if (!RP.isDone(r.no, r.steps[i].si)) { next = r.steps[i]; break; }

    var meta = el('p', 'rn-meta');
    meta.appendChild(el('span', 'rn-no', tx.recipe + ' ' + r.no));
    if (r.cat) meta.appendChild(el('span', 'rn-cat', r.cat));
    body.appendChild(meta);
    var h = el('h2', 'rn-title', r.name);
    h.id = 'runner-title';
    body.appendChild(h);

    var bar = el('div', 'rn-progress');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(r.steps.length));
    bar.setAttribute('aria-valuenow', String(doneN));
    var label = fmt(tx.progressLabel, { a: doneN, b: r.steps.length });
    bar.setAttribute('aria-label', label);
    var fill = el('span', 'rn-progress-fill');
    fill.style.width = (r.steps.length ? doneN / r.steps.length * 100 : 0) + '%';
    bar.appendChild(fill);
    body.appendChild(bar);
    body.appendChild(el('p', 'rn-progress-text', label));

    if (r.first && !doneN) {
      var ready = el('div', 'rn-ready');
      ready.appendChild(el('strong', '', tx.ready));
      ready.appendChild(el('span', '', fmt(tx.readyText, { x: r.first })));
      body.appendChild(ready);
    }

    loadExamples();
    renderExample(r, body, tx);

    if (window.Personas) body.appendChild(window.Personas.stepAllRow({ no: r.no, count: r.steps.length, source: 'runner_all' }));
    var ol = el('ol', 'rn-steps');
    r.steps.forEach(function (x, i) {
      var b = app.getButton(x.num);
      var isDone = RP.isDone(r.no, x.si);
      var li = el('li', 'rn-step' + (isDone ? ' is-done' : '') + (next === x ? ' is-next' : ''));
      var btn = el('button', 'rn-step-btn');
      btn.type = 'button';
      btn.appendChild(el('span', 'rn-step-n', String(i + 1)));
      var txt = el('span', 'rn-step-text');
      txt.appendChild(el('span', 'rn-step-label', (b && b.name) || x.label));
      txt.appendChild(el('span', 'rn-step-sub', pad(x.num) + (isDone ? ' · ' + tx.copyAgain : '')));
      btn.appendChild(txt);
      btn.insertAdjacentHTML('beforeend', '<svg class="rn-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      btn.setAttribute('aria-label', fmt(tx.copyStep, { n: i + 1, label: (b && b.name) || x.label }));
      btn.addEventListener('click', function () { copyStep(r, x, i); });
      var pid = stepPersona(r, i);
      if (pid) txt.appendChild(el('span', 'rn-step-persona', window.Personas.name(pid)));
      li.appendChild(btn);
      // 단계마다 다른 인물 (js/personas.js)
      if (window.Personas) li.appendChild(window.Personas.stepSelect({ no: r.no, step: i, source: 'runner' }));
      ol.appendChild(li);
    });
    body.appendChild(ol);

    var actions = el('div', 'rn-actions');
    if (next) {
      var idx = r.steps.indexOf(next);
      var nb = app.getButton(next.num);
      var go = el('button', 'pv-copy rn-next', fmt(tx.copyStep, { n: idx + 1, label: (nb && nb.name) || next.label }));
      go.type = 'button';
      go.disabled = !(nb && nb.prompt);
      go.addEventListener('click', function () { copyStep(r, next, idx); });
      actions.appendChild(go);
      if (window.AIOpen) {
        var nx = next, nxi = idx;
        actions.appendChild(window.AIOpen.row({
          getText: function () { var x = app.getButton(nx.num); return x && stepText(r, nxi, x.prompt); },
          item: { t: 'r', n: r.no, name: r.name },
          source: 'runner',
          onUse: function () { window.RecipePanel.markDone(r.no, nx.si, 'runner_ai'); }
        }));
      }
      actions.appendChild(el('p', 'rn-howto', tx.howto));
      if (doneN) { // 하던 중이라도 새 작업이면 체크 표시를 지우고 처음부터
        var fresh = el('button', 'rn-link', tx.restart);
        fresh.type = 'button';
        fresh.addEventListener('click', function () { RP.reset(r.no); track('recipe_restart', { recipe_number: r.no, done: doneN }); });
        actions.appendChild(fresh);
      }
    } else {
      actions.appendChild(el('p', 'rn-done', tx.allDone));
      var again = el('button', 'rn-link', tx.restart);
      again.type = 'button';
      again.addEventListener('click', function () { RP.reset(r.no); });
      actions.appendChild(again);
    }
    body.appendChild(actions);

    var all = el('div', 'rn-all');
    var allBtn = el('button', 'rn-all-btn', tx.copyAll);
    allBtn.type = 'button';
    allBtn.addEventListener('click', function () { copyAll(r, allBtn); });
    all.appendChild(allBtn);
    all.appendChild(el('p', 'rn-all-hint', tx.copyAllHint));
    if (window.AIOpen) all.appendChild(window.AIOpen.row({
      getText: function () { return allText(r); },
      item: { t: 'r', n: r.no, name: r.name },
      source: 'runner_all',
      compact: true
    }));
    body.appendChild(all);
  }

  // 레시피 단계 i에 고른 인물 (없으면 '')
  function stepPersona(r, i) { return window.Personas ? window.Personas.stepGet(r.no, i) : ''; }
  function stepText(r, i, prompt) { var pid = stepPersona(r, i); return pid ? window.Personas.apply(prompt, pid) : prompt; }

  function copyStep(r, x, i) {
    var pid = stepPersona(r, i);
    var done = pid ? copyPersona(x.num, pid, 'runner') : app.copyButton(x.num, 'runner');
    done.then(function (ok) {
      if (!ok) return;
      remember('r', r.no, r.name);
      window.RecipePanel.markDone(r.no, x.si, 'runner'); // recipe:progress 알림 → 다시 그림
    });
  }

  // 레시피 전체를 한 프롬프트로. 아직 못 불러온 버튼이 있으면 ''
  function allText(r) {
    var tx = t();
    var parts = [fmt(tx.allHead, { n: r.steps.length, name: r.name })];
    for (var i = 0; i < r.steps.length; i++) {
      var b = app.getButton(r.steps[i].num);
      if (!b || !b.prompt) return '';
      parts.push(fmt(tx.allStep, { n: i + 1, label: b.name }) + '\n' + stepText(r, i, b.prompt));
    }
    return parts.join('\n\n');
  }

  function copyAll(r, btn) {
    var tx = t();
    var text = allText(r);
    if (!text) { app.toast(tx.loading); return; }
    app.copyText(text).then(function (ok) {
      if (!ok) return;
      remember('r', r.no, r.name);
      app.toast(tx.copiedAll);
      btn.textContent = tx.copiedAll;
      srv({ e: 'copy', t: 'r', n: r.no, v: 'all' });
      track('recipe_copy_all', { recipe_number: r.no, steps_total: r.steps.length, personas: window.Personas ? window.Personas.stepCount(r.no) : 0 });
    });
  }

  function openRunner(no, from) {
    if (!window.RecipePanel || !window.RecipePanel.detail(no)) return;
    if (window.RecipePanel.close) window.RecipePanel.close();
    runNo = no;
    // 다 끝낸 레시피를 다시 열면 새 작업으로 보고 처음부터 (체크 표시 지움)
    if (window.RecipePanel.isComplete && window.RecipePanel.isComplete(no)) window.RecipePanel.reset(no);
    renderRunner();
    runner.open();
    runner.box.scrollTop = 0;
    runner.box.focus({ preventScroll: true });
    track('recipe_start', { recipe_number: no, from: from || 'other' });
  }

  document.addEventListener('recipe-persona:change', function () {
    if (!runner.isOpen()) return;
    var a = document.activeElement, keep = a && a.classList && a.classList.contains('step-persona') ? Array.prototype.indexOf.call(runner.body.querySelectorAll('.step-persona'), a) : -1;
    renderRunner();
    if (keep >= 0) { var f = runner.body.querySelectorAll('.step-persona')[keep]; if (f) f.focus({ preventScroll: true }); }
  });
  document.addEventListener('recipe:progress', function () {
    if (runner.isOpen()) renderRunner();
    renderHomeRecipes();
  });

  // ===== (5) 원하는 레시피 요청: 직무 + 결과물 종류를 하나씩 골라 보냄 (개수로만 집계) =====
  var request = makeSheet('request-sheet', 'request-title');
  var reqFrom = '';
  function renderRequest() {
    var tx = t();
    var body = request.body;
    body.textContent = '';
    var h = el('h2', 'pv-title', tx.reqTitle);
    h.id = 'request-title';
    body.appendChild(h);
    body.appendChild(el('p', 'pv-intro', tx.reqLead));
    var pick = { c: '', k: '' };
    function group(label, opts, key) {
      var fs = el('fieldset', 'req-group');
      fs.appendChild(el('legend', 'pv-sub', label));
      var wrap = el('div', 'req-chips');
      Object.keys(opts).forEach(function (code) {
        var b = el('button', 'req-chip', opts[code]);
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          pick[key] = code;
          wrap.querySelectorAll('.req-chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        });
        wrap.appendChild(b);
      });
      fs.appendChild(wrap);
      body.appendChild(fs);
    }
    group(tx.reqJob, tx.reqJobs, 'c');
    group(tx.reqKind, tx.reqKinds, 'k');
    var send = el('button', 'pv-copy req-send', tx.reqSend);
    send.type = 'button';
    send.addEventListener('click', function () {
      if (!pick.c || !pick.k) { app.toast(tx.reqPick); return; }
      if (window.Feedback) window.Feedback.log({ e: 'req', t: pick.c, n: 0, v: pick.k });
      track('recipe_request', { job: pick.c, kind: pick.k, from: reqFrom, search_term: reqFrom === 'search_none' ? input.value.trim().slice(0, 60) : '' });
      body.textContent = '';
      var done = el('h2', 'pv-title', tx.reqThanks);
      done.id = 'request-title';
      body.appendChild(done);
    });
    body.appendChild(send);
  }
  function openRequest(from) {
    reqFrom = from || '';
    renderRequest();
    request.open();
    request.box.scrollTop = 0;
    request.box.focus({ preventScroll: true });
    track('recipe_request_open', { from: reqFrom });
  }
  var reqHome = document.getElementById('home-recipes-request');
  if (reqHome) reqHome.addEventListener('click', function () { openRequest('home'); });

  // ===== (4) 첫 화면 레시피 섹션: 이어서 하기 + 추천 레시피 =====
  // 추천은 분야별로 많이 찾을 만한 결과물 6개 (조회 데이터가 쌓이면 바꿀 것)
  var FEATURED = [86, 91, 90, 92, 48, 67]; // 원페이지 보고서, 회의록, 업무 요청 메일, 임원 보고 PPT, 카드뉴스, B2B 제안서
  // 시즌 레시피: 기간 안에만 첫 화면 레시피 위에 따로 보여 줌. 시즌이 바뀌면 이 목록만 바꾸면 됨
  var SEASON = {
    from: '2026-12-01', until: '2027-01-31',
    nos: [161, 163, 162, 164, 166, 168],
    ko: '지금 시즌: 연말·연초', en: 'This season: year-end and new year',
    subKo: '평가, 회고, 내년 계획, 감사 인사까지 이맘때 꼭 하는 일', subEn: 'Reviews, retros, next year\'s plan and thank-you notes'
  };
  function seasonOn() {
    var d = new Date(), pad2 = function (x) { return x < 10 ? '0' + x : String(x); };
    var today = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    return today >= SEASON.from && today <= SEASON.until;
  }
  function renderSeason(box, tx, card, cont) {
    var wrap = document.getElementById('home-season');
    if (!seasonOn()) { if (wrap) wrap.remove(); return null; }
    if (!wrap) {
      wrap = el('div', 'home-season');
      wrap.id = 'home-season';
      box.parentNode.insertBefore(wrap, box);
    }
    wrap.textContent = '';
    var ko = lang() === 'ko';
    var shown = {};
    // 이어서 하던 레시피는 시즌 목록보다 위에
    if (cont.length) {
      var cu = el('ul', 'home-recipes hs-continue');
      cont.forEach(function (c) {
        shown[c.no] = true;
        cu.appendChild(card(c.no, c.name, fmt(tx.progressLabel, { a: c.done, b: c.total }), true));
      });
      wrap.appendChild(cu);
    }
    wrap.appendChild(el('h3', 'hs-title', ko ? SEASON.ko : SEASON.en));
    wrap.appendChild(el('p', 'hs-sub', ko ? SEASON.subKo : SEASON.subEn));
    var ul = el('ul', 'home-recipes hs-list');
    SEASON.nos.forEach(function (no) {
      var r = window.RecipePanel.detail(no);
      if (!r || shown[no]) return;
      shown[no] = true;
      ul.appendChild(card(no, r.name, r.steps.length + ' ' + tx.steps, false, 'home_season'));
    });
    if (!ul.children.length) { wrap.remove(); return null; }
    wrap.appendChild(ul);
    wrap.appendChild(el('h3', 'hs-title hs-popular', ko ? '많이 찾는 레시피' : 'Popular recipes'));
    return shown;
  }
  function renderHomeRecipes() {
    ['home-examples', 'examples-open', 'how-examples'].forEach(function (id) {
      var exLink = document.getElementById(id);
      if (exLink) exLink.href = (lang() === 'ko' ? '/ko' : '') + '/examples/';
    });
    var allLink = document.getElementById('home-recipes-all');
    if (allLink && allLink.tagName === 'A') allLink.href = (lang() === 'ko' ? '/ko' : '') + '/recipes/';
    var box = document.getElementById('home-recipes');
    if (!box || !window.RecipePanel) return;
    var tx = t();
    box.textContent = '';
    var cont = window.RecipePanel.inProgress().slice(0, 1);
    var inSeason = renderSeason(box, tx, card, cont);
    var seen = {};
    if (inSeason) cont = []; // 시즌 칸 맨 위에 이미 그림
    else inSeason = {};
    cont.forEach(function (c) {
      seen[c.no] = true;
      box.appendChild(card(c.no, c.name, fmt(tx.progressLabel, { a: c.done, b: c.total }), true));
    });
    FEATURED.forEach(function (no) {
      if (seen[no] || inSeason[no]) return;
      var r = window.RecipePanel.detail(no);
      if (!r) return;
      box.appendChild(card(no, r.name, (r.cat ? r.cat + ' · ' : '') + r.steps.length + ' ' + tx.steps, false));
    });
    function card(no, name, sub, isCont, from) {
      var li = el('li');
      var a = el('button', 'hr-card' + (isCont ? ' is-continue' : ''));
      a.type = 'button';
      a.appendChild(el('span', 'hr-no', tx.recipe + ' ' + no));
      a.appendChild(el('span', 'hr-name', name));
      a.appendChild(el('span', 'hr-sub', sub));
      a.addEventListener('click', function () { openRunner(no, from || (isCont ? 'home_continue' : 'home')); });
      li.appendChild(a);
      return li;
    }
  }

  // 헤더 "레시피" 버튼: 레시피 전체 목록(사이드바)을 엶
  var recipesBtn = document.getElementById('recipes-open');
  if (recipesBtn) recipesBtn.addEventListener('click', function () {
    var tab = document.getElementById('panel-tab');
    if (tab) tab.click();
    track('recipes_open', { from: 'header' });
  });
  // 첫 화면 "레시피 168개 모두 보기"는 레시피 전체 페이지(/recipes/, /ko/recipes/)로 가는 링크
  var allRecipes = document.getElementById('home-recipes-all');
  if (allRecipes) allRecipes.addEventListener('click', function () { track('recipes_open', { from: 'home' }); });
  // 사용법 칸의 "이 레시피로 회의록 만들기": 예시와 같은 레시피를 진행기로 엶
  var howTry = document.getElementById('how-try');
  if (howTry) howTry.addEventListener('click', function () { openRunner(parseInt(howTry.getAttribute('data-recipe'), 10) || 91, 'home_how'); });
  renderHomeRecipes();

  // 언어를 바꾸거나 시트에서 프롬프트가 새로 오면 열린 창을 다시 그림
  function refresh() {
    renderHomeRecipes();
    if (runner.isOpen()) renderRunner();
    if (preview.isOpen()) renderPreview();
    if (request.isOpen()) renderRequest();
    if (search.isOpen()) {
      if (chipKey) { var c = document.querySelector('.make-chip[data-chip="' + chipKey + '"]'); if (c) input.value = c.textContent.trim(); }
      input.placeholder = t().placeholder;
      runSearch();
    }
  }
  new MutationObserver(function () { setTimeout(refresh, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('buttons:loaded', refresh);
  document.addEventListener('recipes:loaded', refresh);

  window.Finder = { preview: openPreview, search: openSearch, recipe: openRunner, nextButtons: nextButtons, sheet: makeSheet };
})();
