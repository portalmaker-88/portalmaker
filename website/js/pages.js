// 버튼·레시피 페이지 (/prompts/…, /recipes/…, /ko/…) 전용
// - "프롬프트 복사" 버튼: 옆에 있는 프롬프트 글을 클립보드에 복사하고 알림을 띄움
// - 이 페이지의 언어를 기억해, 첫 화면으로 가도 같은 언어로 보이게 함
(function () {
  var body = document.body;
  var lang = document.documentElement.lang === 'ko' ? 'ko' : 'en';
  function store(v) { try { localStorage.setItem('lang', v); localStorage.setItem('langPicked', '1'); } catch (e) {} }
  store(lang);
  document.querySelectorAll('[data-set-lang]').forEach(function (a) {
    a.addEventListener('click', function () { store(a.getAttribute('data-set-lang')); });
  });

  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  body.appendChild(toast);
  var timer;
  function show(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
    body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  // 지금 페이지가 레시피면 그 번호 (피드백은 레시피 단위로 받음)
  var recipeNo = (location.pathname.match(/\/recipes\/(\d+)\//) || [])[1];
  var h1 = document.querySelector('h1');
  var pageName = h1 ? h1.textContent.trim() : '';
  function item(btn) {
    if (recipeNo) return { t: 'r', n: parseInt(recipeNo, 10), name: pageName };
    return { t: 'b', n: parseInt(btn.getAttribute('data-n'), 10), name: pageName };
  }

  // 복사 버튼 옆에 "AI에서 바로 열기" (버튼 페이지는 첫 복사 버튼에만)
  if (window.AIOpen) {
    var seen = {};
    document.querySelectorAll('.copy-btn').forEach(function (btn) {
      var id = btn.getAttribute('data-copy');
      if (seen[id]) return;
      seen[id] = true;
      var src = document.getElementById(id);
      var row = btn.closest('.seo-copy-row') || btn.parentNode;
      var aiRow = window.AIOpen.row({
        getText: function () { return src ? withPersona(src.textContent, btn) : ''; },
        item: item(btn),
        source: btn.getAttribute('data-source') || 'page',
        compact: !!recipeNo
      });
      row.insertAdjacentElement('afterend', aiRow);
      // 버튼 페이지: 인물 카드 줄 (고르면 복사·AI 열기에 그 사람의 시선이 붙음, js/personas.js)
      if (!recipeNo && window.Personas) {
        aiRow.insertAdjacentElement('afterend', window.Personas.row({ source: 'prompt_page', n: parseInt(btn.getAttribute('data-n'), 10) }));
      }
    });
  }
  // 인물을 고른 상태면 프롬프트 앞에 시선 단락을 붙임
  // 버튼 페이지: 고른 인물 하나 / 레시피 페이지: 단계마다 고른 인물(btn이 그 단계의 복사 버튼)
  function withPersona(text, btn) {
    if (!window.Personas) return text;
    if (!recipeNo) return window.Personas.apply(text);
    var i = stepIndex(btn);
    var pid = i >= 0 ? window.Personas.stepGet(+recipeNo, i) : '';
    return pid ? window.Personas.apply(text, pid) : text;
  }
  var steps = Array.prototype.slice.call(document.querySelectorAll('.seo-step'));
  function stepIndex(btn) { var st = btn && btn.closest('.seo-step'); return st ? steps.indexOf(st) : -1; }
  // 레시피 페이지: 단계마다 인물 고르기 + 모든 단계에 같은 인물
  if (recipeNo && window.Personas && steps.length) {
    var no = +recipeNo;
    var list = steps[0].parentNode;
    list.insertAdjacentElement('beforebegin', window.Personas.stepAllRow({ no: no, count: steps.length, source: 'recipe_page_all' }));
    steps.forEach(function (st, i) {
      var actions = st.querySelector('.seo-step-actions');
      if (actions) actions.appendChild(window.Personas.stepSelect({ no: no, step: i, source: 'recipe_page' }));
    });
    // "모든 단계" 상자로 바꾸면 단계 상자들도 맞춤
    document.addEventListener('recipe-persona:change', function () {
      steps.forEach(function (st, i) {
        var sel = st.querySelector('.step-persona');
        if (sel && document.activeElement !== sel) { sel.value = window.Personas.stepGet(no, i); sel.classList.toggle('is-set', !!sel.value); }
      });
    });
  }

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = document.getElementById(btn.getAttribute('data-copy'));
      if (!src) return;
      copy(withPersona(src.textContent, btn)).then(function (ok) {
        show(ok ? body.getAttribute('data-copied') : body.getAttribute('data-copy-fail'));
        if (!ok) return;
        btn.classList.add('done');
        if (window.Feedback) window.Feedback.remember(item(btn));
        var step = btn.closest('.seo-step');
        // 서버 기록: 레시피 페이지에서 단계 첫 복사·모든 단계 완료 (대시보드 events 탭)
        if (step && recipeNo && window.Feedback && !step.classList.contains('done')) {
          window.Feedback.log({ e: 'step', t: 'r', n: +recipeNo, v: 'copy' });
          step.classList.add('done');
          var all = document.querySelectorAll('.seo-step');
          if (all.length && document.querySelectorAll('.seo-step.done').length === all.length) window.Feedback.log({ e: 'done', t: 'r', n: +recipeNo, v: 'done' });
        }
        if (step) step.classList.add('done');
        if (window.Feedback) window.Feedback.log({ e: 'copy', t: 'b', n: parseInt(btn.getAttribute('data-n'), 10), v: 'page' });
        if (window.gtag) gtag('event', 'button_copy', {
          button_number: parseInt(btn.getAttribute('data-n'), 10),
          source: btn.getAttribute('data-source') || 'page',
          language: lang,
          persona: (window.Personas && (recipeNo ? window.Personas.stepGet(+recipeNo, stepIndex(btn)) : window.Personas.current())) || 'none'
        });
      });
    });
  });
})();
