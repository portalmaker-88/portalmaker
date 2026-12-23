// 바탕 톤: 어둡게 / 밝게 (2026-12)
// - <head>에서 스타일시트 바로 다음에 불러옴. 그래서 첫 화면이 그려지기 전에 톤이 정해짐
// - 고른 값은 localStorage 'site-theme'에 저장. 아직 안 골랐으면 기기의 다크 모드 설정을 따름
// - 밝은 톤 CSS(css/light-*.css)는 tools/build_light_css.py 가 style.css·pages.css에서 만들어 둔 것.
//   data-theme-css 가 붙은 <link>의 주소만 style.css ↔ light-style.css 로 바꿔 끼움 (?v= 값은 그대로)
// - 헤더의 #theme-btn(해/달)을 누르면 바로 바뀌고, 'theme:change' 이벤트를 보냄 (점 조형·흐름 배경이 받음)
(function () {
  var root = document.documentElement;
  function saved() { try { return localStorage.getItem('site-theme'); } catch (e) { return null; } }
  function pick() {
    var t = saved();
    if (t === 'light' || t === 'dark') return t;
    return window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  function swap(light) {
    var links = document.querySelectorAll('link[data-theme-css]');
    for (var i = 0; i < links.length; i++) {
      var l = links[i], href = l.getAttribute('href');
      var next = light
        ? href.replace(/(^|\/)(?:light-)?(style|pages)\.css/, '$1light-$2.css')
        : href.replace(/(^|\/)light-(style|pages)\.css/, '$1$2.css');
      if (next !== href) l.setAttribute('href', next);
    }
  }
  function apply(t) {
    var light = t === 'light';
    root.classList.toggle('site-light', light);
    swap(light);
    var b = document.getElementById('theme-btn');
    if (b) {
      var ko = (root.lang || 'ko') === 'ko';
      b.setAttribute('aria-label', light ? (ko ? '어둡게 보기' : 'Dark mode') : (ko ? '밝게 보기' : 'Light mode'));
      b.setAttribute('aria-pressed', String(light));
    }
  }
  var theme = pick();
  apply(theme);
  window.siteTheme = function () { return theme; };
  document.addEventListener('DOMContentLoaded', function () {
    apply(theme);
    var b = document.getElementById('theme-btn');
    if (!b) return;
    b.addEventListener('click', function () {
      theme = theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('site-theme', theme); } catch (e) {}
      apply(theme);
      document.dispatchEvent(new Event('theme:change'));
      if (window.gtag) gtag('event', 'theme_change', { theme: theme });
    });
  });
})();
