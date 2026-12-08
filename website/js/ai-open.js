// "AI에서 바로 열기": 프롬프트가 입력창에 미리 채워진 채로 AI 채팅을 새 탭에서 엶
//
// - ChatGPT(chatgpt.com/?q=), Claude(claude.ai/new?q=), Perplexity(perplexity.ai/search?q=)는 주소에 프롬프트를 실어 보냄.
//   공식 기능이 아니라 바뀔 수 있으므로, 누를 때마다 프롬프트를 클립보드에도 복사해 둠 (입력창이 비어 있으면 붙여넣기).
// - Gemini는 주소로 미리 채우는 방법이 없어 앱만 열고 복사해 둠.
// - 주소가 너무 길면(레시피 전체 등) 미리 채우지 않고 앱만 열고 복사해 둠.
// 사용: AIOpen.row({ getText: fn, item: {t, n, name}, source: 'preview', onUse: fn }) → 줄 하나(div) 반환
(function () {
  var MAX_URL = 7000;
  var APPS = [
    { id: 'chatgpt', name: 'ChatGPT', q: 'https://chatgpt.com/?q=', home: 'https://chatgpt.com/' },
    { id: 'claude', name: 'Claude', q: 'https://claude.ai/new?q=', home: 'https://claude.ai/new' },
    { id: 'gemini', name: 'Gemini', q: null, home: 'https://gemini.google.com/app' },
    { id: 'perplexity', name: 'Perplexity', q: 'https://www.perplexity.ai/search?q=', home: 'https://www.perplexity.ai/' }
  ];
  var TEXT = {
    ko: {
      label: 'AI에서 바로 열기',
      filled: '프롬프트를 채워서 열었어요. 입력창이 비어 있으면 붙여넣으세요 (복사해 뒀어요).',
      pasteOnly: '복사해 뒀어요. 열린 AI 입력창에 붙여넣으세요.',
      loading: '프롬프트를 불러오는 중이에요…',
      aria: '{app}에서 열기 (새 탭)'
    },
    en: {
      label: 'Open in AI',
      filled: 'Opened with the prompt filled in. If the box is empty, paste it (already copied).',
      pasteOnly: 'Copied. Paste it into the AI chat that just opened.',
      loading: 'Loading the prompt…',
      aria: 'Open in {app} (new tab)'
    }
  };
  function lang() { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }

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
    if (window.ButtonApp && window.ButtonApp.copyText) return window.ButtonApp.copyText(text);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  var ownToast, timer;
  function toast(msg) {
    if (window.ButtonApp && window.ButtonApp.toast) return window.ButtonApp.toast(msg);
    ownToast = ownToast || document.querySelector('.toast');
    if (!ownToast) return;
    ownToast.textContent = msg;
    ownToast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { ownToast.classList.remove('show'); }, 2600);
  }

  function urlFor(app, text) {
    if (!app.q) return { href: app.home, filled: false };
    var href = app.q + encodeURIComponent(text);
    if (href.length > MAX_URL) return { href: app.home, filled: false };
    return { href: href, filled: true };
  }

  function row(opts) {
    var tx = TEXT[lang()];
    var wrap = document.createElement('div');
    wrap.className = 'ai-open' + (opts.compact ? ' is-compact' : '');
    var label = document.createElement('span');
    label.className = 'ai-open-label';
    label.textContent = tx.label;
    wrap.appendChild(label);
    var list = document.createElement('div');
    list.className = 'ai-open-list';
    APPS.forEach(function (app) {
      var a = document.createElement('a');
      a.className = 'ai-open-btn';
      a.textContent = app.name;
      a.href = app.home;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', tx.aria.replace('{app}', app.name));
      a.addEventListener('click', function (e) {
        var text = opts.getText && opts.getText();
        if (!text) { e.preventDefault(); toast(tx.loading); return; }
        var u = urlFor(app, text);
        a.href = u.href; // 기본 동작(새 탭 열기)이 이 주소로 감
        copy(text).then(function () { toast(u.filled ? tx.filled : tx.pasteOnly); });
        var it = opts.item || {};
        if (window.gtag) gtag('event', 'ai_open', { app: app.id, item_type: it.t === 'r' ? 'recipe' : 'button', item_number: it.n, source: opts.source || '', prefilled: u.filled });
        if (window.Feedback) { window.Feedback.log({ e: 'open', t: it.t, n: it.n, v: app.id }); window.Feedback.remember(it); }
        // 다시 그리기가 링크를 지우면 새 탭이 안 열리므로, 클릭 처리가 끝난 뒤에 부름
        if (opts.onUse) setTimeout(function () { opts.onUse(app.id); }, 0);
      });
      list.appendChild(a);
    });
    wrap.appendChild(list);
    return wrap;
  }

  window.AIOpen = { row: row, apps: APPS };
})();
