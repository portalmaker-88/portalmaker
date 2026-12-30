// 버튼 90개 화면(/buttons/)의 찾기: 묶음 칩(전체 / 01–30 / 31–60 / 61–90) + 이름·번호 검색
// - 묶음을 고르면 그 화면만 남기고, 글자를 넣으면 이름(한글·영어)이나 번호가 맞는 버튼만 남김
// - 검색 중에는 화면 높이를 꽉 채우지 않고 맞는 버튼만 촘촘히 보여 줌 (css .buttons.is-searching)
// - 주소에 ?g=2 처럼 묶음이 붙어 오면 그 묶음만 보여 줌 (첫 화면의 묶음 카드에서 들어올 때)
(function () {
  var q = document.getElementById('bf-q');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.bf-chips [data-group]'));
  var wrap = document.querySelector('.buttons');
  var empty = document.getElementById('bf-empty');
  var dots = document.querySelector('.page-dots');
  if (!q || !wrap) return;
  var pages = Array.prototype.slice.call(wrap.querySelectorAll('.button-page'));
  var group = 0;
  var logTimer = 0;

  function norm(x) { return String(x || '').toLowerCase().replace(/\s+/g, ''); }

  function apply() {
    var term = norm(q.value);
    var hits = 0;
    pages.forEach(function (page, pi) {
      var inGroup = !group || group === pi + 1;
      var n = 0;
      Array.prototype.forEach.call(page.querySelectorAll('.button-grid > li'), function (li) {
        var a = li.querySelector('.tile');
        var num = a ? parseInt((a.getAttribute('href') || '').replace(/\D/g, ''), 10) : 0;
        var ok = !term || (a && (norm(a.getAttribute('data-ko')).indexOf(term) >= 0 ||
          norm(a.getAttribute('data-en')).indexOf(term) >= 0 ||
          norm(a.textContent).indexOf(term) >= 0 ||
          String(num) === term.replace(/^0+/, '')));
        li.hidden = !ok;
        if (ok) n++;
      });
      page.hidden = !inGroup || !n;
      if (!page.hidden) hits += n;
    });
    wrap.classList.toggle('is-searching', !!term);
    if (dots) dots.hidden = !!term || !!group;
    if (empty) empty.hidden = hits > 0;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(parseInt(c.getAttribute('data-group'), 10) === group)); });
    document.dispatchEvent(new Event('buttons:filtered'));
    clearTimeout(logTimer);
    if (term) logTimer = setTimeout(function () {
      if (window.gtag) gtag('event', 'buttons_filter', { search_term: q.value.trim().slice(0, 80), results: hits });
    }, 1200);
  }

  q.addEventListener('input', apply);
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      group = parseInt(c.getAttribute('data-group'), 10) || 0;
      apply();
      if (window.gtag) gtag('event', 'buttons_group', { group: group });
    });
  });

  // 첫 화면 묶음 카드에서 /buttons/?g=2 로 오면 그 묶음을 골라 둔 상태로 보여 줌 (맨 위 찾기 줄이 보이게)
  var m = location.search.match(/[?&]g=([123])\b/);
  if (m) { group = parseInt(m[1], 10); apply(); }
})();
