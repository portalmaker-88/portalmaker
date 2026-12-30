// 언어 전환 (한국어 / English) + 구글 스프레드시트에서 버튼 이름 불러오기 + 버튼 누르면 프롬프트 복사
//
// 스프레드시트 열 순서: A 버튼 번호 | B 한글 이름 | C 영어 이름 | D 한글 프롬프트 | E 영어 프롬프트
// 시트는 "링크가 있는 모든 사용자: 뷰어"로 공유돼 있어야 방문자 브라우저가 읽을 수 있음.
// 시트를 못 읽거나 칸이 비어 있으면 기본 이름(버튼 01 / Button 01)을 보여줌.
(function () {
  var SHEET_ID = '1i6BL3RqnmG1aaqI3XsPE_uBmIE19MvkHk2U7_QltjaE';
  var SHEET_GID = '0';
  var LANG_KEY = 'lang';
  var CACHE_KEY = 'sheet-buttons';
  var LANGS = ['ko', 'en'];

  // 페이지의 고정 문구 (data-i18n="키"가 붙은 요소)
  var TEXT = {
    ko: {
      skip: '본문으로 건너뛰기',
      eyebrow: 'Back to home',
      lead: '생각은 버튼이 할게요. 당신은 누르기만 하세요.',
      primary: 'How to Use',
      buttonsLabel: '버튼 목록',
      langLabel: '언어 선택',
      logoLabel: '맨 위로',
      homeLabel: '홈으로',
      cue: '어떻게 쓰는지 보기',
      dotsLabel: '버튼 화면',
      tile: '버튼',
      copied: '프롬프트를 복사했어요',
      noPrompt: '아직 입력된 프롬프트가 없어요',
      copyFail: '복사하지 못했어요. 다시 눌러 주세요',
      sub: '보고서·기획서·메일, AI에게 뭐라고 해야 할지 막막하셨죠? 버튼을 눌러 AI 대화창에 붙여넣기만 하면, AI가 필요한 걸 먼저 묻고 답하면 문서를 써 줘요.',
      heroSearchPh: '예: 회의록, 주간 보고',
      heroSearchGo: '찾기',
      makeTitle: '또는 만들 것을 골라 보세요',
      chipReport: '보고서',
      chipPlan: '기획·제안서',
      chipEmail: '이메일',
      chipSlides: '발표자료',
      chipMarketing: '마케팅·SNS',
      chipAnalysis: '분석',
      search: '검색',
      searchLabel: '버튼과 레시피 검색',
      g1: '생각 열기',
      g1d: '아이디어 · 기획 · 조사',
      g2: '분석 · 다듬기',
      g2d: '분석 틀 · 검토 · 문장 다듬기',
      g3: '결과물 만들기',
      g3d: '보고서 · 메일 · 발표 · 콘텐츠',
      recipesNav: '레시피',
      recipesNavLabel: '레시피 전체 보기',
      examplesNav: '예시',
      examplesNavLabel: '예시 결과 모아 보기',
      hrKind: '레시피',
      hrTitle: '버튼 몇 개로 결과물 하나를 끝까지',
      hrLead: '레시피는 결과물 하나를 만드는 버튼 순서예요. 하나를 고르면 단계마다 복사할 프롬프트를 차례로 안내해요.',
      hrAll: '레시피 168개 모두 보기',
      hrExamples: '예시 결과 모아 보기',
      hrRequest: '찾는 레시피가 없나요? 요청하기',
      buttonsNav: '버튼',
      buttonsNavLabel: '버튼 90개 전체 보기',
      howKind: '사용법',
      howTitle: '프롬프트를 몰라도 3단계면 끝나요',
      howLead: '빈칸을 채우거나 프롬프트를 공부할 필요가 없어요. 필요한 건 AI가 먼저 물어봐요.',
      how1t: '고르기',
      how1: '만들 결과물을 검색하거나, 레시피나 버튼을 고르세요.',
      how2t: '붙여넣기',
      how2: '누르면 프롬프트가 복사돼요. ChatGPT, Claude, Gemini 대화창에 붙여넣으세요.',
      how3t: '답하기',
      how3: 'AI가 먼저 몇 가지 물어봐요. 답하면 바로 쓸 수 있는 문서가 나와요.',
      howExTitle: '실제로 해 보면: 회의 메모 세 줄이 회의록으로',
      howExAsk: '내가 AI에 답한 것',
      howExRes: 'AI가 만든 회의록 (일부)',
      howTry: '이 레시피로 회의록 만들기',
      howMore: '결과 예시 20개 더 보기',
      bctaKind: '버튼 90개',
      bctaTitle: '한 단계만 필요하다면, 버튼 90개',
      bctaLead: '버튼 하나는 요약, 분석, 보고서처럼 한 가지 일을 하는 프롬프트예요. 묶음이나 이름으로 찾아 쓰세요.',
      bctaAll: '버튼 90개 전체 보기',
      bfTitle: 'AI 프롬프트 버튼 90개',
      bfLead: '버튼 하나가 한 가지 일을 하는 프롬프트예요. 누르면 무엇을 하는지 먼저 보여 주고, 복사해서 AI 대화창에 붙여넣으면 돼요.',
      bfPh: '이름이나 번호로 찾기',
      bfLabel: '버튼 찾기',
      bfGroups: '버튼 묶음',
      bfAll: '전체',
      bfEmpty: '맞는 버튼이 없어요. 위쪽 검색에서는 레시피까지 함께 찾을 수 있어요.'
    },
    en: {
      skip: 'Skip to content',
      eyebrow: 'Back to home',
      lead: 'Let the buttons do the thinking. You just press.',
      primary: 'How to Use',
      buttonsLabel: 'Button list',
      langLabel: 'Choose language',
      logoLabel: 'Back to top',
      homeLabel: 'Home',
      cue: 'See how it works',
      dotsLabel: 'Button screens',
      tile: 'Button',
      copied: 'Prompt copied',
      noPrompt: 'No prompt entered yet',
      copyFail: 'Could not copy. Please try again',
      sub: 'Not sure what to tell the AI for a report, plan or email? Copy a button, paste it into any AI chat, and the AI asks what it needs, then writes the document.',
      heroSearchPh: 'What do you need? e.g. meeting minutes, weekly report',
      heroSearchGo: 'Search',
      makeTitle: 'Or pick what to make',
      chipReport: 'Report',
      chipPlan: 'Plan & proposal',
      chipEmail: 'Email',
      chipSlides: 'Slides',
      chipMarketing: 'Marketing',
      chipAnalysis: 'Analysis',
      search: 'Search',
      searchLabel: 'Search buttons and recipes',
      g1: 'Start thinking',
      g1d: 'Ideas · planning · research',
      g2: 'Analyze & refine',
      g2d: 'Frameworks · review · polish',
      g3: 'Make the deliverable',
      g3d: 'Reports · email · slides · content',
      recipesNav: 'Recipes',
      recipesNavLabel: 'See all recipes',
      examplesNav: 'Examples',
      examplesNavLabel: 'See example results',
      hrKind: 'RECIPES',
      hrTitle: 'A few buttons, one finished deliverable',
      hrLead: 'A recipe is the button order for one deliverable. Pick one and it walks you through the prompt to copy at each step.',
      hrAll: 'See all 168 recipes',
      hrExamples: 'See example results',
      hrRequest: "Can't find one? Request a recipe",
      buttonsNav: 'Buttons',
      buttonsNavLabel: 'See all 90 buttons',
      howKind: 'HOW IT WORKS',
      howTitle: 'No prompt skills needed. Three steps.',
      howLead: 'No blanks to fill in and nothing to learn. The prompt makes the AI ask you what it needs first.',
      how1t: 'Pick',
      how1: 'Search for what you need to make, or pick a recipe or a button.',
      how2t: 'Paste',
      how2: 'Tap to copy the prompt, then paste it into ChatGPT, Claude or Gemini.',
      how3t: 'Answer',
      how3: 'The AI asks a few questions first. Answer them and get a document you can use.',
      howExTitle: 'Try it for real: three lines of meeting notes become minutes',
      howExAsk: 'What I told the AI',
      howExRes: 'Minutes the AI wrote (excerpt)',
      howTry: 'Make minutes with this recipe',
      howMore: 'See 20 more example results',
      bctaKind: '90 BUTTONS',
      bctaTitle: 'Need just one step? Use the 90 buttons',
      bctaLead: 'Each button is a prompt for one job, like summarizing, analyzing or writing a report. Find one by group or by name.',
      bctaAll: 'See all 90 buttons',
      bfTitle: '90 AI prompt buttons',
      bfLead: 'Each button is a prompt for one job. Tap one to see what it does, then copy it into your AI chat.',
      bfPh: 'Find by name or number',
      bfLabel: 'Find a button',
      bfGroups: 'Button groups',
      bfAll: 'All',
      bfEmpty: 'No button matches. The search at the top also finds recipes.'
    }
  };

  var tiles = Array.prototype.slice.call(document.querySelectorAll('.button-grid .tile'));
  var rows = {}; // 버튼 번호 -> { ko, en, promptKo, promptEn }
  var lang = 'ko'; // 기본 언어는 한국어. 직접 고른 언어가 있으면 아래에서 그걸로 바꿈

  function store(key, value) {
    try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch (e) {}
    return null;
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function apply() {
    var t = TEXT[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t[el.getAttribute('data-i18n')]; if (v != null) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var v = t[el.getAttribute('data-i18n-ph')]; if (v != null) el.setAttribute('placeholder', v);
    });
    document.querySelectorAll('[data-i18n-label]').forEach(function (el) {
      var v = t[el.getAttribute('data-i18n-label')]; if (v != null) el.setAttribute('aria-label', v);
    });
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    tiles.forEach(function (tile, i) {
      var n = i + 1;
      var row = rows[n] || {};
      // 시트 이름 앞의 "N. "은 떼고, 번호는 따로 작게 보여줌
      // 시트를 아직 못 읽었으면 HTML에 미리 넣어 둔 이름(data-ko / data-en)을 씀
      var name = ((lang === 'ko' ? row.ko : row.en) || '').replace(/^\s*\d+\s*[.)]\s*/, '') || tile.getAttribute('data-' + lang) || t.tile;
      var num = document.createElement('span');
      num.className = 'tile-num';
      num.textContent = pad(n);
      var label = document.createElement('span');
      label.className = 'tile-label';
      label.textContent = name;
      tile.textContent = '';
      tile.appendChild(num);
      tile.appendChild(label);
      var prompt = lang === 'ko' ? row.promptKo : row.promptEn;
      if (prompt) {
        tile.setAttribute('data-prompt', prompt);
        // PC에서 마우스를 올리면 프롬프트 앞부분을 미리 보여줌
        var flat = prompt.replace(/\s+/g, ' ');
        tile.title = flat.length > 140 ? flat.slice(0, 140) + '…' : flat;
      } else {
        tile.removeAttribute('data-prompt');
        tile.removeAttribute('title');
      }
    });
  }

  function setLang(next) {
    if (LANGS.indexOf(next) < 0) return;
    lang = next;
    store(LANG_KEY, next);
    store('langPicked', '1');
    apply();
  }

  // 시트 응답(gviz JSON)을 버튼 번호별로 정리
  function parse(res) {
    var out = {};
    var list = (res && res.table && res.table.rows) || [];
    list.forEach(function (r) {
      var c = r.c || [];
      var cell = function (j) { return c[j] && c[j].v != null ? String(c[j].v).trim() : ''; };
      var m = cell(0).match(/\d+/);
      if (!m) return;
      out[parseInt(m[0], 10)] = { ko: cell(1), en: cell(2), promptKo: cell(3), promptEn: cell(4) };
    });
    return out;
  }

  // JSONP 방식으로 불러옴: 별도 서버나 CORS 설정 없이 정적 사이트에서 바로 동작
  function loadSheet() {
    var cb = '__sheetCb' + Date.now();
    var script = document.createElement('script');
    var done = false;
    function cleanup() { done = true; try { delete window[cb]; } catch (e) { window[cb] = undefined; } script.remove(); }
    window[cb] = function (res) {
      if (done) return;
      cleanup();
      if (!res || res.status === 'error') return;
      rows = parse(res);
      store(CACHE_KEY, JSON.stringify(rows));
      apply();
      document.dispatchEvent(new Event('buttons:loaded'));
    };
    script.onerror = cleanup;
    setTimeout(function () { if (!done) cleanup(); }, 10000);
    script.src = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?gid=' + SHEET_GID +
      '&headers=1&tqx=responseHandler:' + cb + '&_=' + Date.now();
    document.head.appendChild(script);
  }

  // 지난 방문 때 받아둔 이름을 먼저 보여주고, 시트에서 새로 받아오면 바꿈
  try { rows = JSON.parse(store(CACHE_KEY) || '{}') || {}; } catch (e) { rows = {}; }
  var saved = store(LANG_KEY);
  if (LANGS.indexOf(saved) >= 0 && store('langPicked') === '1') lang = saved;

  // 버튼을 누르면 현재 언어의 프롬프트를 클립보드에 복사
  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  // 예전 브라우저나 http 주소에서는 clipboard API가 없어서 임시 입력칸으로 복사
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

  // 서버 기록용 복사 위치 (deploy/site-stats.py가 받는 값만)
  function copySrc(source) {
    var s = source || 'tile';
    return s === 'tile' || s === 'preview' || s === 'runner' ? s : 'other';
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  // 버튼 하나의 프롬프트 복사. 레시피 사이드바(side-panel.js)도 이걸 씀. 복사됐으면 true
  // source: 'tile'(본문 버튼) 또는 'recipe'(레시피 사이드바)
  function copyTile(tile, source) {
    var t = TEXT[lang];
    var prompt = tile && tile.getAttribute('data-prompt');
    if (!prompt) { showToast(t.noPrompt); return Promise.resolve(false); }
    return copy(prompt).then(function (ok) {
      showToast(ok ? t.copied : t.copyFail);
      if (ok) {
        tile.classList.add('copied', 'used'); // used: 이번 방문에서 복사한 버튼 표시 (새로고침하면 사라짐)
        setTimeout(function () { tile.classList.remove('copied'); }, 600);
        // 구글 애널리틱스: 몇 번 버튼이 복사됐는지 기록
        if (window.gtag) gtag('event', 'button_copy', { button_number: tiles.indexOf(tile) + 1, source: source || 'tile' });
        // 서버 기록(대시보드 events 탭): 몇 번 버튼을 어디서 복사했는지
        if (window.Feedback) window.Feedback.log({ e: 'copy', t: 'b', n: tiles.indexOf(tile) + 1, v: copySrc(source) });
      }
      return ok;
    });
  }
  // 버튼 하나의 이름·프롬프트 (미리보기 창과 검색이 씀). 시트를 아직 못 읽었으면 prompt가 빈 문자열
  function getButton(n) {
    var tile = tiles[n - 1];
    if (!tile) return null;
    var row = rows[n] || {};
    var label = tile.querySelector('.tile-label');
    return {
      n: n,
      name: label ? label.textContent : '',
      nameKo: (row.ko || tile.getAttribute('data-ko') || '').replace(/^\s*\d+\s*[.)]\s*/, ''),
      nameEn: (row.en || tile.getAttribute('data-en') || '').replace(/^\s*\d+\s*[.)]\s*/, ''),
      prompt: tile.getAttribute('data-prompt') || '',
      promptKo: row.promptKo || '',
      promptEn: row.promptEn || ''
    };
  }

  window.ButtonApp = {
    // source: 'recipe'(레시피 사이드바, 기본) 또는 'preview'(미리보기 창)
    copyButton: function (n, source) { return copyTile(tiles[n - 1], source || 'recipe'); },
    getButton: getButton,
    count: tiles.length,
    lang: function () { return lang; },
    copyText: copy,
    toast: showToast
  };

  // 버튼을 누르면 바로 복사하지 않고 미리보기 창(js/finder.js)을 엶:
  // AI가 무엇을 묻고 무엇이 나오는지 본 뒤 복사. finder.js가 없으면 예전처럼 바로 복사
  tiles.forEach(function (tile, i) {
    tile.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.Finder && window.Finder.preview) window.Finder.preview(i + 1, 'tile');
      else copyTile(tile);
    });
  });

  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  apply();
  if (tiles.length) loadSheet(); // How to Use 페이지처럼 버튼이 없는 페이지는 시트를 안 읽음
})();
