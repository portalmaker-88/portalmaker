// 쓰고 난 뒤 한 줄 피드백 + 사용 기록
//
// - 버튼이나 레시피를 복사하거나 AI 앱에서 열면 Feedback.remember()로 "방금 쓴 것"을 기억해 둠.
// - AI 앱에 다녀와서 이 탭으로 돌아오면(20초 이상 지난 뒤), 또는 나중에 다시 방문하면(1분~3일 안)
//   화면 아래에 "결과가 쓸 만했나요? 👍 / 👎" 카드를 한 번 띄움. 👎이면 이유를 한 번 더 고를 수 있음.
// - 결과는 구글 애널리틱스(feedback, ai_open 이벤트)와 서버 기록(/e.txt?…)에 남김.
//   서버의 deploy/site-stats.py가 /e.txt 요청을 세어 /stats/events.txt 로 내보내고, 대시보드가 그걸 읽음.
// - 너무 자주 묻지 않게: 30분에 한 번까지, ✕로 닫으면 하루 동안 묻지 않음.
(function () {
  var KEY = 'fb-pending';
  var LAST = 'fb-last-ask';
  var MUTE = 'fb-mute-until';
  var MIN_AWAY = 20 * 1000;
  var GAP = 30 * 60 * 1000;
  var MAX_AGE = 3 * 24 * 3600 * 1000;

  var TEXT = {
    ko: {
      ask: '방금 쓴 「{name}」, 결과가 쓸 만했나요?',
      up: '👍 좋았어요',
      down: '👎 아쉬웠어요',
      why: '어떤 점이 아쉬웠나요?',
      reasons: { q: '질문이 너무 많아요', generic: '결과가 뻔해요', off: '원하던 결과가 아니에요', long: '너무 길어요' },
      thanks: '알려 주셔서 고마워요. 버튼을 고치는 데 씁니다.',
      close: '닫기'
    },
    en: {
      ask: 'You just used "{name}". Was the result useful?',
      up: '👍 Useful',
      down: '👎 Not really',
      why: 'What went wrong?',
      reasons: { q: 'Too many questions', generic: 'Too generic', off: 'Not what I wanted', long: 'Too long' },
      thanks: 'Thanks. We use this to improve the buttons.',
      close: 'Close'
    }
  };

  function lang() { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }
  function now() { return Date.now(); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function pending() { try { return JSON.parse(get(KEY) || 'null'); } catch (e) { return null; } }

  // 서버 기록: 숫자와 짧은 영문 값만 보냄 (개인 정보 없음)
  function log(params) {
    var q = [];
    for (var k in params) if (params[k] != null && params[k] !== '') q.push(k + '=' + encodeURIComponent(String(params[k]).slice(0, 24)));
    q.push('l=' + lang());
    q.push('_=' + now().toString(36) + Math.random().toString(36).slice(2, 6));
    var url = '/e.txt?' + q.join('&');
    try {
      if (window.fetch) fetch(url, { keepalive: true, cache: 'no-store', credentials: 'omit' }).catch(function () {});
      else new Image().src = url;
    } catch (e) {}
  }

  // item: { t: 'b'(버튼) | 'r'(레시피), n: 번호, name: 화면에 보일 이름 }
  function remember(item) {
    if (!item || !item.n) return;
    set(KEY, JSON.stringify({ t: item.t, n: item.n, name: item.name || '', at: now(), asked: false }));
  }

  var card = null;
  function hide() {
    if (!card) return;
    var c = card;
    card = null;
    c.classList.remove('show');
    setTimeout(function () { c.remove(); }, 250);
  }

  function btn(cls, text, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  }

  function show(p) {
    if (card || document.querySelector('.sheet:not([hidden])')) return;
    var tx = TEXT[lang()];
    p.asked = true;
    set(KEY, JSON.stringify(p));
    set(LAST, String(now()));

    card = document.createElement('div');
    card.className = 'fb-card';
    card.setAttribute('role', 'region');
    card.setAttribute('aria-live', 'polite');
    card.setAttribute('aria-label', tx.ask.replace('{name}', p.name));
    var q = document.createElement('p');
    q.className = 'fb-q';
    q.textContent = tx.ask.replace('{name}', p.name);
    var row = document.createElement('div');
    row.className = 'fb-row';
    var x = btn('fb-x', '', function () {
      set(MUTE, String(now() + 24 * 3600 * 1000));
      log({ e: 'fb', t: p.t, n: p.n, v: 'skip' });
      hide();
    });
    x.setAttribute('aria-label', tx.close);
    x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

    function done() {
      q.textContent = tx.thanks;
      row.textContent = '';
      del(KEY);
      setTimeout(hide, 1800);
    }
    function send(v) {
      log({ e: 'fb', t: p.t, n: p.n, v: v });
      if (window.gtag) gtag('event', 'feedback', { item_type: p.t === 'r' ? 'recipe' : 'button', item_number: p.n, value: v });
    }

    row.appendChild(btn('fb-btn', tx.up, function () { send('up'); done(); }));
    row.appendChild(btn('fb-btn', tx.down, function () {
      send('down');
      q.textContent = tx.why;
      row.textContent = '';
      Object.keys(tx.reasons).forEach(function (k) {
        row.appendChild(btn('fb-btn fb-reason', tx.reasons[k], function () { send(k); done(); }));
      });
    }));
    card.appendChild(x);
    card.appendChild(q);
    card.appendChild(row);
    document.body.appendChild(card);
    requestAnimationFrame(function () { if (card) card.classList.add('show'); });
  }

  function maybeAsk(minAge) {
    var p = pending();
    if (!p || p.asked) return;
    var age = now() - (p.at || 0);
    if (age < minAge || age > MAX_AGE) { if (age > MAX_AGE) del(KEY); return; }
    if (now() < parseInt(get(MUTE) || '0', 10)) return;
    if (now() - parseInt(get(LAST) || '0', 10) < GAP) return;
    show(p);
  }

  // AI 앱에 다녀와서 돌아왔을 때
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = now(); return; }
    if (hiddenAt && now() - hiddenAt >= MIN_AWAY) setTimeout(function () { maybeAsk(MIN_AWAY); }, 600);
  });
  // 나중에 다시 방문했을 때
  setTimeout(function () { maybeAsk(60 * 1000); }, 1500);

  window.Feedback = { remember: remember, log: log };
})();
