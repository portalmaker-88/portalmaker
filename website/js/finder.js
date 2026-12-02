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
      steps: '단계'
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
      steps: 'steps'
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
    if (openSheet) openSheet.hide(true);
    lastFocus = null;
    track('search_select', { result_type: 'recipe', recipe_number: no, from: from });
    if (window.RecipePanel) window.RecipePanel.open(no);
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
      app.copyButton(n, 'preview').then(function (ok) {
        if (!ok) return;
        copyBtn.textContent = tx.copied;
        copyBtn.classList.add('is-done');
      });
    });
    actions.appendChild(copyBtn);
    var detail = el('a', 'pv-detail', tx.detail);
    detail.href = (lang() === 'ko' ? '/ko' : '') + '/prompts/' + n + '/';
    actions.appendChild(detail);
    body.appendChild(actions);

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
      .sort(function (a, b) { return b.s - a.s || a.r.no - b.r.no; });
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

  // 언어를 바꾸거나 시트에서 프롬프트가 새로 오면 열린 창을 다시 그림
  function refresh() {
    if (preview.isOpen()) renderPreview();
    if (search.isOpen()) {
      if (chipKey) { var c = document.querySelector('.make-chip[data-chip="' + chipKey + '"]'); if (c) input.value = c.textContent.trim(); }
      input.placeholder = t().placeholder;
      runSearch();
    }
  }
  new MutationObserver(function () { setTimeout(refresh, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('buttons:loaded', refresh);

  window.Finder = { preview: openPreview, search: openSearch };
})();
