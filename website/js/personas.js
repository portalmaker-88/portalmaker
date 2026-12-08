// 인물 카드 (사람 버튼): 같은 버튼을 다른 사람의 눈으로 쓰게 함
//
// - 인물을 고르면 복사·AI 열기에 쓰는 프롬프트 맨 위에 "[시선: 깐깐한 팀장] …" 한 단락을 붙임.
//   원래 프롬프트는 그대로 두므로 AI가 먼저 질문하고(빈칸 없음) 답을 받은 뒤 쓰는 흐름은 같음.
// - 고른 인물은 이 탭에서 기억함(sessionStorage). 다른 버튼을 열어도 같은 인물이 골라져 있음.
// - 쓰는 곳: 버튼 미리보기 창, 오늘의 버튼 뽑기(js/daily.js), 버튼 페이지(/prompts/N/, js/pages.js)
// 사용: Personas.row({ onChange: fn, source: 'preview' }) → 줄 하나(div)
//       Personas.apply(text) → 지금 고른 인물을 붙인 프롬프트 (안 골랐으면 그대로)
(function () {
  var KEY = 'persona';
  var LIST = [
    {
      id: 'boss', icon: '🧐',
      ko: { name: '깐깐한 팀장', lens: '결론이 먼저 나오는지, 숫자와 근거가 있는지, 모호한 표현과 빠진 위험은 없는지 하나하나 따집니다', tail: '팀장이 바로 던질 날카로운 질문 3개와 각각에 대한 짧은 답변' },
      en: { name: 'Picky team lead', lens: 'checks that the conclusion comes first, every claim has numbers or evidence, and no vague wording or missing risk slips through', tail: '3 sharp questions this team lead would ask right away, each with a short prepared answer' }
    },
    {
      id: 'kid', icon: '🧒',
      ko: { name: '초등학생 조카', lens: '열 살도 이해하게 쉬운 말과 짧은 문장, 생활 속 비유로 설명해야 알아듣습니다. 전문용어는 쓰지 말고, 꼭 써야 하면 바로 뒤에 쉬운 말로 풀어 줍니다', tail: '조카에게 한 문장으로 다시 설명한 버전' },
      en: { name: 'Curious 10-year-old', lens: 'only follows plain words, short sentences and everyday comparisons. Avoid jargon; if a term is unavoidable, explain it right after in simple words', tail: 'a one-sentence version a 10-year-old would get' }
    },
    {
      id: 'investor', icon: '💰',
      ko: { name: '투자자', lens: '시장이 얼마나 큰지, 어떻게 돈을 버는지, 왜 우리가 이기는지, 그걸 숫자로 보여 줄 수 있는지, 가장 큰 위험이 무엇인지를 봅니다', tail: '투자자가 망설일 이유 3개와 각각에 대한 대응' },
      en: { name: 'Investor', lens: 'looks at market size, how this makes money, why we win, whether numbers back it up, and the single biggest risk', tail: '3 reasons an investor would hesitate, each with a response' }
    },
    {
      id: 'customer', icon: '🛒',
      ko: { name: '까다로운 고객', lens: '"그래서 나한테 뭐가 좋은데?"부터 묻습니다. 가격, 귀찮음, 믿을 수 있는지, 지금 쓰는 것을 바꿀 이유가 있는지를 따집니다', tail: '고객이 망설이는 이유 3개와 그 망설임에 답하는 문장' },
      en: { name: 'Skeptical customer', lens: 'starts with "so what\'s in it for me?" and weighs price, hassle, trust, and whether it is worth switching from what they use now', tail: '3 reasons this customer would hesitate, each with a line that answers it' }
    },
    {
      id: 'rival', icon: '🥷',
      ko: { name: '경쟁사 기획자', lens: '우리 안의 약점과 빈틈을 찾아 그곳을 공격하려고 읽습니다. 쉽게 따라 할 수 있는 부분과 과장된 주장을 먼저 찾아냅니다', tail: '경쟁사가 노릴 약점 3개와 각각을 막는 방법' },
      en: { name: 'Rival strategist', lens: 'reads to find our weak spots and gaps to attack, starting with anything easy to copy or overstated', tail: '3 weak spots a rival would target, each with how to defend it' }
    },
    {
      id: 'newbie', icon: '🌱',
      ko: { name: '첫 출근 신입', lens: '배경 지식이 없어 단계별로 따라 할 수 있어야 합니다. 줄임말과 업계 용어는 풀어 쓰고, 바로 해 볼 수 있는 순서로 정리합니다', tail: '신입이 헷갈릴 만한 부분 3개를 미리 풀어 준 설명과 따라 하기 체크리스트' },
      en: { name: 'First-day new hire', lens: 'has no background, so everything must be followable step by step. Spell out acronyms and industry terms, and order it so they can act right away', tail: '3 points a new hire would find confusing, explained up front, plus a follow-along checklist' }
    },
    {
      id: 'ceo', icon: '⏱️',
      ko: { name: '바쁜 대표', lens: '30초 안에 읽고 결정해야 합니다. 무엇을 결정하면 되는지, 비용과 효과가 얼마인지, 안 하면 어떻게 되는지만 봅니다', tail: '맨 위에 붙일 3줄 요약과 "대표님이 결정해 주실 것" 한 줄' },
      en: { name: 'Busy CEO', lens: 'has 30 seconds to read and decide, and only wants to know what to decide, the cost and payoff, and what happens if we do nothing', tail: 'a 3-line summary to put at the very top, plus one line on "the decision needed from you"' }
    },
    {
      id: 'legal', icon: '⚖️',
      ko: { name: '꼼꼼한 법무 담당', lens: '법과 규정, 개인정보, 약속처럼 읽힐 수 있는 표현, 과장 광고, 출처 없는 주장을 찾아냅니다 (실제 법률 자문을 대신하지는 않습니다)', tail: '위험할 수 있는 표현 3개와 더 안전한 대안 문장' },
      en: { name: 'Careful legal reviewer', lens: 'flags anything touching laws or rules, personal data, wording that reads like a promise, overclaiming, and unsourced claims (this does not replace real legal advice)', tail: '3 risky phrases and a safer alternative for each' }
    }
  ];
  var TEXT = {
    ko: {
      label: '누구의 눈으로 볼까요?',
      none: '기본',
      hint: '고르면 복사·AI 열기에 이 시선이 붙어요',
      on: '「{name}」의 시선으로 바꿨어요',
      off: '기본 프롬프트로 돌아왔어요',
      block: '[시선: {name}] 이번 작업은 "{name}"의 눈으로 해 주세요. 이 사람은 {lens}. 아래 질문은 늘리지 말고 그대로 하되, 답을 받은 뒤 쓰는 결과물은 이 사람이 읽고 바로 납득할 수 있게 써 주세요. 결과물 끝에는 {tail}을(를) 덧붙여 주세요.'
    },
    en: {
      label: 'Whose eyes?',
      none: 'Default',
      hint: 'Pick one and copy / open in AI uses this viewpoint',
      on: 'Switched to the "{name}" viewpoint',
      off: 'Back to the default prompt',
      block: '[Viewpoint: {name}] Do this task through the eyes of a "{name}", who {lens}. Ask the questions below as they are, without adding more, but once I answer, write the result so this person would accept it at first read. At the end of the result, add {tail}.'
    }
  };
  function lang() { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }
  function fmt(s, m) { return s.replace(/\{(\w+)\}/g, function (x, k) { return m[k] != null ? m[k] : x; }); }
  function find(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return null; }
  function current() { try { return find(sessionStorage.getItem(KEY)) ? sessionStorage.getItem(KEY) : ''; } catch (e) { return ''; } }
  function set(id) {
    try { if (id) sessionStorage.setItem(KEY, id); else sessionStorage.removeItem(KEY); } catch (e) {}
    document.dispatchEvent(new CustomEvent('persona:change', { detail: { id: id } }));
  }
  function block(id, lg) {
    var p = find(id);
    if (!p) return '';
    var d = p[lg || lang()];
    return fmt(TEXT[lg || lang()].block, { name: d.name, lens: d.lens, tail: d.tail });
  }
  // 프롬프트에 인물 단락을 붙임. id를 안 주면 지금 고른 인물
  function apply(text, id, lg) {
    if (!text) return text;
    var b = block(id == null ? current() : id, lg);
    return b ? b + '\n\n' + text : text;
  }
  function name(id) { var p = find(id); return p ? p.icon + ' ' + p[lang()].name : ''; }

  function toast(msg) { if (window.ButtonApp && window.ButtonApp.toast) window.ButtonApp.toast(msg); }

  // 인물 고르기 줄. opts.onChange(id), opts.source(기록용), opts.compact
  function row(opts) {
    opts = opts || {};
    var tx = TEXT[lang()];
    var wrap = document.createElement('div');
    wrap.className = 'persona' + (opts.compact ? ' is-compact' : '');
    var head = document.createElement('div');
    head.className = 'persona-head';
    var lb = document.createElement('span');
    lb.className = 'persona-label';
    lb.id = 'persona-label-' + Math.random().toString(36).slice(2, 7);
    lb.textContent = tx.label;
    head.appendChild(lb);
    var hint = document.createElement('span');
    hint.className = 'persona-hint';
    hint.textContent = tx.hint;
    head.appendChild(hint);
    wrap.appendChild(head);
    var list = document.createElement('div');
    list.className = 'persona-list';
    list.setAttribute('role', 'group');
    list.setAttribute('aria-labelledby', lb.id);
    var btns = [];
    function chip(id, icon, label) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'persona-chip';
      b.setAttribute('data-persona', id);
      if (icon) {
        var i = document.createElement('span');
        i.className = 'persona-icon';
        i.setAttribute('aria-hidden', 'true');
        i.textContent = icon;
        b.appendChild(i);
      }
      b.appendChild(document.createTextNode(label));
      b.addEventListener('click', function () {
        var was = current();
        var next = was === id ? '' : id;
        set(next);
        sync();
        toast(next ? fmt(tx.on, { name: find(next)[lang()].name }) : tx.off);
        if (window.gtag) gtag('event', 'persona_select', { persona: next || 'none', source: opts.source || '', item_number: opts.n || 0 });
        if (next && window.Feedback && opts.n) window.Feedback.log({ e: 'persona', t: 'b', n: opts.n, v: next });
        if (opts.onChange) opts.onChange(next);
      });
      btns.push(b);
      list.appendChild(b);
    }
    chip('', '', tx.none);
    LIST.forEach(function (p) { chip(p.id, p.icon, p[lang()].name); });
    function sync() {
      var c = current();
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-persona') === c)); });
    }
    sync();
    wrap.appendChild(list);
    return wrap;
  }

  // ===== 레시피: 단계마다 다른 인물 =====
  // localStorage 'recipe-personas' = { 레시피 번호: { 단계 순서(0부터): 인물 id } }
  // 레시피 진행 창(js/finder.js)과 레시피 페이지(js/pages.js)가 같은 값을 씀
  var RKEY = 'recipe-personas';
  var STEP_TEXT = {
    ko: { all: '모든 단계에 같은 인물', allNone: '모든 단계 시선 없음', mixed: '단계마다 다름', step: '{n}단계 시선', none: '시선 없음',
          intro: '단계마다 다른 사람의 눈으로 볼 수 있어요. 예: 초안은 신입 눈높이로, 검토는 깐깐한 팀장, 마무리는 바쁜 대표.' },
    en: { all: 'Same person for all steps', allNone: 'No viewpoint on any step', mixed: 'Differs by step', step: 'Step {n} viewpoint', none: 'No viewpoint',
          intro: 'Each step can use a different person\'s eyes. For example: draft for a new hire, review as a picky team lead, finish for a busy CEO.' }
  };
  function rload() { try { return JSON.parse(localStorage.getItem(RKEY) || '{}') || {}; } catch (e) { return {}; } }
  function rsave(m) { try { localStorage.setItem(RKEY, JSON.stringify(m)); } catch (e) {} }
  function stepGet(no, i) { var m = rload(); var id = m[no] && m[no][i]; return find(id) ? id : ''; }
  function stepSet(no, i, id) {
    var m = rload();
    m[no] = m[no] || {};
    if (id) m[no][i] = id; else delete m[no][i];
    if (!Object.keys(m[no]).length) delete m[no];
    rsave(m);
    document.dispatchEvent(new CustomEvent('recipe-persona:change', { detail: { no: no } }));
  }
  function stepAll(no, count, id) {
    var m = rload();
    if (id) { m[no] = {}; for (var i = 0; i < count; i++) m[no][i] = id; } else delete m[no];
    rsave(m);
    document.dispatchEvent(new CustomEvent('recipe-persona:change', { detail: { no: no } }));
  }
  function stepCount(no) { var m = rload(); return m[no] ? Object.keys(m[no]).length : 0; }
  // 모든 단계가 같은 인물이면 그 id, 다 비었으면 '', 섞였으면 null
  function stepCommon(no, count) {
    var first = stepGet(no, 0);
    for (var i = 1; i < count; i++) if (stepGet(no, i) !== first) return null;
    return first;
  }
  function track(id, opts) {
    if (window.gtag) gtag('event', 'persona_select', { persona: id || 'none', source: opts.source || '', item_number: opts.no || 0, step: opts.step == null ? 'all' : opts.step + 1 });
    if (id && window.Feedback && opts.no) window.Feedback.log({ e: 'persona', t: 'r', n: opts.no, v: id });
  }
  function option(sel, value, label) { var o = document.createElement('option'); o.value = value; o.textContent = label; sel.appendChild(o); return o; }
  // 단계 하나의 인물 고르기 (작은 선택 상자). opts: { no, step(0부터), source }
  function stepSelect(opts) {
    var st = STEP_TEXT[lang()];
    var sel = document.createElement('select');
    sel.className = 'step-persona';
    sel.setAttribute('aria-label', fmt(st.step, { n: opts.step + 1 }));
    option(sel, '', '👤 ' + st.none);
    LIST.forEach(function (p) { option(sel, p.id, p.icon + ' ' + p[lang()].name); });
    sel.value = stepGet(opts.no, opts.step);
    sel.classList.toggle('is-set', !!sel.value);
    sel.addEventListener('click', function (e) { e.stopPropagation(); });
    sel.addEventListener('change', function () {
      stepSet(opts.no, opts.step, sel.value);
      sel.classList.toggle('is-set', !!sel.value);
      track(sel.value, opts);
    });
    return sel;
  }
  // 레시피 위쪽: 설명 + "모든 단계에 같은 인물" 상자. opts: { no, count, source }
  function stepAllRow(opts) {
    var st = STEP_TEXT[lang()];
    var wrap = document.createElement('div');
    wrap.className = 'step-persona-all';
    var p = document.createElement('p');
    p.className = 'step-persona-intro';
    p.textContent = st.intro;
    wrap.appendChild(p);
    var sel = document.createElement('select');
    sel.className = 'step-persona step-persona-wide';
    sel.setAttribute('aria-label', st.all);
    function fill() {
      sel.textContent = '';
      var c = stepCommon(opts.no, opts.count);
      if (c === null) option(sel, '__mixed', '🎭 ' + st.mixed);
      option(sel, '', '👤 ' + st.all + ': ' + st.none);
      LIST.forEach(function (x) { option(sel, x.id, x.icon + ' ' + st.all + ': ' + x[lang()].name); });
      sel.value = c === null ? '__mixed' : c;
      sel.classList.toggle('is-set', c !== '');
    }
    fill();
    sel.addEventListener('change', function () {
      if (sel.value === '__mixed') return;
      stepAll(opts.no, opts.count, sel.value);
      track(sel.value, opts);
    });
    document.addEventListener('recipe-persona:change', function (e) { if (e.detail && e.detail.no === opts.no && document.activeElement !== sel) fill(); });
    wrap.appendChild(sel);
    return wrap;
  }

  window.Personas = {
    list: LIST, current: current, set: set, apply: apply, block: block, name: name, find: find, row: row,
    stepGet: stepGet, stepSet: stepSet, stepAll: stepAll, stepCount: stepCount, stepSelect: stepSelect, stepAllRow: stepAllRow
  };
})();
