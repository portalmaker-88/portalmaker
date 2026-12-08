// 오늘의 버튼 뽑기: 하루 한 번 버튼 3개 + 인물 카드 1장을 뽑아 "오늘의 조합"을 만듦
//
// - 뽑기 결과는 날짜와 이 기기의 무작위 값으로 정해져, 같은 날에는 몇 번을 와도 같은 조합이 나옴.
//   다음 날 0시(기기 시간)가 지나면 새로 뽑을 수 있음. 결과는 localStorage 'daily-draw'에 저장.
// - 버튼 3개는 아무렇게나가 아니라 레시피에서 실제로 이어서 쓰인 순서를 따라 고름
//   (첫 버튼 → 레시피에서 그 뒤에 자주 온 버튼 → 또 그 뒤). 이어지는 버튼이 없으면 결과물 만들기(61–90)에서 고름.
// - 인물 카드(js/personas.js) 한 장도 같이 뽑아, 켜 두면 조합 프롬프트 맨 위에 그 사람의 시선이 붙음.
// - 연속으로 뽑은 날 수를 'daily-streak'에 세서 보여 줌.
// - 기록: GA4 daily_draw / daily_copy, 서버 /e.txt?e=draw (deploy/site-stats.py)
(function () {
  var app = window.ButtonApp;
  var root = document.getElementById('daily-root');
  if (!app || !app.count || !root || !window.Personas) return;

  var KEY = 'daily-draw', SALT = 'daily-salt', STREAK = 'daily-streak';
  var TEXT = {
    ko: {
      kind: '오늘의 뽑기',
      title: '오늘의 버튼 뽑기',
      lead: '하루 한 번, 버튼 3개와 인물 카드 1장을 뽑아요. 오늘은 이 조합으로 일 하나를 끝내 보세요.',
      draw: '오늘의 버튼 뽑기',
      drawing: '뽑는 중…',
      persona: '오늘의 시선',
      step: '{n}번째',
      tapHint: '카드를 누르면 버튼 설명을 볼 수 있어요',
      copy: '조합 한 번에 복사',
      copied: '오늘의 조합을 복사했어요. AI 채팅에 붙여넣으세요',
      lensOn: '인물 시선 켜짐',
      lensOff: '인물 시선 꺼짐',
      streak: '{n}일 연속 뽑는 중',
      next: '내일 0시가 지나면 새로 뽑을 수 있어요.',
      loading: '버튼을 불러오는 중이에요…',
      comboName: '오늘의 조합',
      head: '오늘의 조합: 아래 버튼 {n}개를 차례로 진행해서 결과물 하나를 끝내 주세요.\n- 한 번에 한 단계만 진행하고, 단계가 끝나면 결과를 보여 준 뒤 멈춰 주세요. 제가 "다음"이라고 하면 다음 단계로 넘어가요.\n- 앞 단계에서 이미 답한 내용은 다시 묻지 말고 이어서 써 주세요.\n- 1단계를 시작하기 전에, 이 조합으로 무엇을 만들지와 1단계에 필요한 질문부터 해 주세요.',
      stepHead: '[{n}단계: {label}]',
      fortunes: [
        '오늘은 첫 버튼만 눌러도 반은 한 거예요.',
        '완벽한 초안보다 끝낸 초안이 이기는 날이에요.',
        'AI의 질문에 1번만 답해도 충분한 날이에요.',
        '세 번째 버튼에서 뜻밖의 결과물이 나올 운세예요.',
        '오늘의 행운 숫자는 첫 번째 카드의 번호예요.',
        '미뤄 둔 메일 하나를 끝내기 좋은 날이에요.',
        '남의 눈으로 보면 내 문서의 빈틈이 보이는 날이에요.',
        '점심 전에 버튼 하나, 퇴근 전에 버튼 하나면 충분해요.'
      ],
      cardLabel: '{step} 버튼 {num}, {name}. 눌러서 설명 보기'
    },
    en: {
      kind: "TODAY'S DRAW",
      title: "Today's button draw",
      lead: 'Once a day, draw 3 buttons and 1 character card. Use the combo to finish one piece of work today.',
      draw: 'Draw today\'s buttons',
      drawing: 'Drawing…',
      persona: "Today's eyes",
      step: 'Step {n}',
      tapHint: 'Tap a card to see what the button does',
      copy: 'Copy the whole combo',
      copied: "Today's combo copied. Paste it into your AI chat",
      lensOn: 'Viewpoint on',
      lensOff: 'Viewpoint off',
      streak: '{n}-day streak',
      next: 'A new draw unlocks after midnight.',
      loading: 'Loading the buttons…',
      comboName: "Today's combo",
      head: "Today's combo: work through the {n} buttons below in order to finish one deliverable.\n- Do one step at a time. When a step is done, show the result and stop. Move on when I say \"next\".\n- Don't ask again for anything I already answered in an earlier step.\n- Before step 1, ask me what I want to make with this combo and the questions step 1 needs.",
      stepHead: '[Step {n}: {label}]',
      fortunes: [
        'Pressing just the first button gets you halfway today.',
        'A finished draft beats a perfect one today.',
        'Answering only question 1 is enough today.',
        'The third button may surprise you today.',
        "Today's lucky number is the first card's number.",
        'A good day to finally send that email you put off.',
        "Someone else's eyes will spot the gaps in your doc today.",
        'One button before lunch, one before you leave. That\'s enough.'
      ],
      cardLabel: '{step}: button {num}, {name}. Tap to see details'
    }
  };
  function lang() { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }
  function t() { return TEXT[lang()]; }
  function fmt(s, m) { return s.replace(/\{(\w+)\}/g, function (x, k) { return m[k] != null ? m[k] : x; }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function track(name, p) { if (window.gtag) gtag('event', name, p || {}); }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return dateStr(new Date()); }
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return dateStr(d); }

  // 날짜 + 기기 값으로 정해지는 난수 (mulberry32)
  function rng(seedText) {
    var h = 1779033703 ^ seedText.length;
    for (var i = 0; i < seedText.length; i++) { h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    var a = h >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function salt() {
    var s = get(SALT);
    if (!s) { s = Math.random().toString(36).slice(2, 10); put(SALT, s); }
    return s;
  }

  // 레시피에서 a 바로 뒤에 온 버튼들 {번호: 횟수}
  function edges() {
    var out = {};
    var list = window.RecipePanel ? window.RecipePanel.list() : [];
    list.forEach(function (r) {
      for (var i = 0; i < r.steps.length - 1; i++) {
        var a = r.steps[i], b = r.steps[i + 1];
        if (a === b || !a || !b || a > app.count || b > app.count) continue;
        out[a] = out[a] || {};
        out[a][b] = (out[a][b] || 0) + 1;
      }
    });
    return out;
  }
  function weighted(map, skip, rand) {
    var keys = Object.keys(map).filter(function (k) { return skip.indexOf(+k) < 0; });
    var sum = keys.reduce(function (s, k) { return s + map[k]; }, 0);
    if (!sum) return 0;
    var x = rand() * sum;
    for (var i = 0; i < keys.length; i++) { x -= map[keys[i]]; if (x < 0) return +keys[i]; }
    return +keys[keys.length - 1];
  }
  function drawFor(day) {
    var rand = rng(day + '|' + salt());
    var E = edges();
    var starts = Object.keys(E).map(Number).filter(function (n) { return n <= 60; });
    if (!starts.length) starts = Array.apply(null, Array(60)).map(function (_, i) { return i + 1; });
    var nums = [starts[Math.floor(rand() * starts.length)]];
    while (nums.length < 3) {
      var nx = weighted(E[nums[nums.length - 1]] || {}, nums, rand);
      if (!nx) { // 이어지는 버튼이 없으면 결과물 만들기(61–90)에서
        do { nx = 61 + Math.floor(rand() * Math.min(30, app.count - 60)); } while (nums.indexOf(nx) >= 0);
      }
      nums.push(nx);
    }
    var P = window.Personas.list;
    return { d: day, nums: nums, p: P[Math.floor(rand() * P.length)].id, f: Math.floor(rand() * 8), lens: true };
  }

  function state() {
    try { var s = JSON.parse(get(KEY) || 'null'); return s && s.d === today() ? s : null; } catch (e) { return null; }
  }
  function save(s) { put(KEY, JSON.stringify(s)); }
  function streak() {
    try { var s = JSON.parse(get(STREAK) || 'null'); return s && (s.last === today() || s.last === yesterday()) ? s.n : 0; } catch (e) { return 0; }
  }
  function bumpStreak() {
    var s;
    try { s = JSON.parse(get(STREAK) || 'null'); } catch (e) { s = null; }
    if (s && s.last === today()) return s.n;
    var n = s && s.last === yesterday() ? s.n + 1 : 1;
    put(STREAK, JSON.stringify({ last: today(), n: n }));
    return n;
  }

  function comboText(s) {
    var tx = t();
    var parts = [fmt(tx.head, { n: s.nums.length })];
    for (var i = 0; i < s.nums.length; i++) {
      var b = app.getButton(s.nums[i]);
      if (!b || !b.prompt) return '';
      parts.push(fmt(tx.stepHead, { n: i + 1, label: b.name }) + '\n' + b.prompt);
    }
    var text = parts.join('\n\n');
    return s.lens ? window.Personas.apply(text, s.p) : text;
  }

  var revealing = false;
  function render(animate) {
    var tx = t();
    var s = state();
    root.textContent = '';
    var label = el('p', 'page-label');
    label.appendChild(el('span', 'page-label-kind', tx.kind));
    root.appendChild(label);
    var h = el('h2', 'daily-title', tx.title);
    h.id = 'daily-title';
    root.appendChild(h);
    root.appendChild(el('p', 'daily-lead', tx.lead));

    var cards = el('ol', 'daily-cards' + (s ? ' is-revealed' : '') + (animate ? ' is-animating' : ''));
    var shown = s || { nums: [0, 0, 0], p: '' };
    shown.nums.forEach(function (n, i) {
      var li = el('li');
      li.style.setProperty('--i', i);
      var c = el(s ? 'button' : 'div', 'dd-card');
      var inner = el('span', 'dd-inner');
      var back = el('span', 'dd-back');
      back.setAttribute('aria-hidden', 'true');
      back.appendChild(el('span', 'dd-q', '?'));
      back.appendChild(el('span', 'dd-brand', 'BUTTON'));
      inner.appendChild(back);
      if (s) {
        var b = app.getButton(n) || { name: '' };
        c.type = 'button';
        c.setAttribute('aria-label', fmt(tx.cardLabel, { step: fmt(tx.step, { n: i + 1 }), num: n, name: b.name }));
        var front = el('span', 'dd-front');
        front.appendChild(el('span', 'dd-step', fmt(tx.step, { n: i + 1 })));
        front.appendChild(el('span', 'dd-num', pad(n)));
        front.appendChild(el('span', 'dd-name', b.name));
        inner.appendChild(front);
        c.addEventListener('click', function () {
          track('daily_card', { button_number: n, step: i + 1 });
          if (window.Finder) window.Finder.preview(n, 'daily');
        });
      }
      c.appendChild(inner);
      li.appendChild(c);
      cards.appendChild(li);
    });
    // 인물 카드
    var pli = el('li', 'dd-persona-li');
    pli.style.setProperty('--i', 3);
    var pc = el('div', 'dd-card dd-persona' + (s && !s.lens ? ' is-off' : ''));
    var pin = el('span', 'dd-inner');
    var pback = el('span', 'dd-back');
    pback.setAttribute('aria-hidden', 'true');
    pback.appendChild(el('span', 'dd-q', '👤'));
    pback.appendChild(el('span', 'dd-brand', 'PERSONA'));
    pin.appendChild(pback);
    if (s) {
      var P = window.Personas.find(s.p);
      var pf = el('span', 'dd-front');
      pf.appendChild(el('span', 'dd-step', tx.persona));
      pf.appendChild(el('span', 'dd-icon', P.icon));
      pf.appendChild(el('span', 'dd-name', P[lang()].name));
      pin.appendChild(pf);
    }
    pc.appendChild(pin);
    pli.appendChild(pc);
    cards.appendChild(pli);
    root.appendChild(cards);

    if (!s) {
      var go = el('button', 'pv-copy daily-draw', tx.draw);
      go.type = 'button';
      go.addEventListener('click', function () {
        if (revealing) return;
        if (!window.RecipePanel) { app.toast(tx.loading); return; }
        revealing = true;
        go.disabled = true;
        go.textContent = tx.drawing;
        var ns = drawFor(today());
        save(ns);
        var n = bumpStreak();
        track('daily_draw', { buttons: ns.nums.join('-'), persona: ns.p, streak: n });
        if (window.Feedback) window.Feedback.log({ e: 'draw', t: 'b', n: ns.nums[0], v: 'reveal' });
        render(true);
        revealing = false;
      });
      root.appendChild(go);
      var st0 = streak();
      if (st0 > 0) root.appendChild(el('p', 'daily-streak', '🔥 ' + fmt(tx.streak, { n: st0 })));
      return;
    }

    root.appendChild(el('p', 'daily-fortune', '“' + tx.fortunes[s.f % tx.fortunes.length] + '”'));
    var row = el('div', 'daily-actions');
    var copyBtn = el('button', 'pv-copy', tx.copy);
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', function () {
      var text = comboText(state() || s);
      if (!text) { app.toast(tx.loading); return; }
      app.copyText(text).then(function (ok) {
        if (!ok) return;
        app.toast(tx.copied);
        copyBtn.textContent = tx.copied;
        copyBtn.classList.add('is-done');
        track('daily_copy', { buttons: s.nums.join('-'), persona: s.lens ? s.p : 'none' });
        if (window.Feedback) {
          window.Feedback.log({ e: 'draw', t: 'b', n: s.nums[0], v: 'copy' });
          window.Feedback.remember({ t: 'b', n: s.nums[0], name: tx.comboName });
        }
      });
    });
    row.appendChild(copyBtn);
    var lens = el('button', 'daily-lens', s.lens ? tx.lensOn : tx.lensOff);
    lens.type = 'button';
    lens.setAttribute('aria-pressed', String(!!s.lens));
    lens.addEventListener('click', function () {
      var cur = state() || s;
      cur.lens = !cur.lens;
      save(cur);
      track('daily_lens', { on: cur.lens });
      render(false);
      var again = root.querySelector('.daily-lens');
      if (again) again.focus();
    });
    row.appendChild(lens);
    root.appendChild(row);
    if (window.AIOpen) root.appendChild(window.AIOpen.row({
      getText: function () { return comboText(state() || s); },
      item: { t: 'b', n: s.nums[0], name: tx.comboName },
      source: 'daily'
    }));
    var foot = el('p', 'daily-note');
    var st = streak();
    foot.textContent = (st > 0 ? '🔥 ' + fmt(tx.streak, { n: st }) + ' · ' : '') + tx.tapHint + ' · ' + tx.next;
    root.appendChild(foot);
  }

  render(false);
  function refresh() { if (!revealing) render(false); }
  new MutationObserver(function () { setTimeout(refresh, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('buttons:loaded', refresh);
  document.addEventListener('recipes:loaded', refresh);
  // 자정을 넘겨 탭을 다시 보면 새 뽑기로
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      var had = root.querySelector('.daily-cards.is-revealed');
      if (had && !state()) render(false);
    }
  });
})();
