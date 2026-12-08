// 버튼·레시피 페이지 (/prompts/…, /recipes/…, /ko/…) 전용
// - "프롬프트 복사" 버튼: 옆에 있는 프롬프트 글을 클립보드에 복사하고 알림을 띄움
// - 이 페이지의 언어를 기억해, 첫 화면으로 가도 같은 언어로 보이게 함
(function () {
  var body = document.body;
  var lang = document.documentElement.lang === 'ko' ? 'ko' : 'en';
  function store(v) { try { localStorage.setItem('lang', v); } catch (e) {} }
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
        getText: function () { return src ? withPersona(src.textContent) : ''; },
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
  // 인물을 고른 상태면 버튼 프롬프트 앞에 시선 단락을 붙임 (레시피 페이지는 그대로)
  function withPersona(text) { return !recipeNo && window.Personas ? window.Personas.apply(text) : text; }

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = document.getElementById(btn.getAttribute('data-copy'));
      if (!src) return;
      copy(withPersona(src.textContent)).then(function (ok) {
        show(ok ? body.getAttribute('data-copied') : body.getAttribute('data-copy-fail'));
        if (!ok) return;
        btn.classList.add('done');
        if (window.Feedback) window.Feedback.remember(item(btn));
        var step = btn.closest('.seo-step');
        if (step) step.classList.add('done');
        if (window.gtag) gtag('event', 'button_copy', {
          button_number: parseInt(btn.getAttribute('data-n'), 10),
          source: btn.getAttribute('data-source') || 'page',
          language: lang,
          persona: (!recipeNo && window.Personas && window.Personas.current()) || 'none'
        });
      });
    });
  });
})();
