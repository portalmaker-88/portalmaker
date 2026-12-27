// 광고 확인 기록 (2026-12-27, 수익화 점검)
// - 서버 기록의 조회수에는 브라우저인 척하는 봇이 섞여 있어서(하루 1,200회가 한 브라우저 이름에서 나온 날도 있음)
//   애드센스 페이지뷰와 크게 다름. 그래서 자바스크립트가 실제로 돈 화면만 따로 셈.
// - 한 화면에 한 번만 /e.txt?e=pv 를 보냄: 8초 뒤, 또는 그 전에 화면을 떠나면 그때.
//   t=p, n=화면 종류(1 홈, 2 프롬프트, 3 레시피, 4 예시, 5 지원사업, 6 사용법, 7 그 밖)
//   v=ad     광고 스크립트가 돌았고 광고가 하나 이상 채워짐
//     adnone 광고 스크립트는 돌았지만 채워진 광고가 없음
//     noads  광고 스크립트가 안 돎 (광고 차단, 네트워크 문제 등)
// - 개인 정보는 보내지 않음. deploy/site-stats.py 가 /stats/events.txt 로 셈.
(function () {
  var sent = false;

  function kind() {
    var p = location.pathname.replace(/^\/ko(?=\/)/, '');
    if (p === '/' || p === '/index.html') return 1;
    if (p.indexOf('/prompts/') === 0) return 2;
    if (p.indexOf('/recipes/') === 0) return 3;
    if (p.indexOf('/examples/') === 0) return 4;
    if (p.indexOf('/support/') === 0) return 5;
    if (p.indexOf('/how-to-use') === 0) return 6;
    return 7;
  }

  function adState() {
    var a = window.adsbygoogle;
    if (!a || a.loaded !== true) return 'noads';
    var filled = document.querySelectorAll('ins.adsbygoogle[data-ad-status="filled"]').length;
    return filled > 0 ? 'ad' : 'adnone';
  }

  function send() {
    if (sent) return;
    sent = true;
    var url = '/e.txt?e=pv&t=p&n=' + kind() + '&v=' + adState() +
      '&_=' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try {
      if (window.fetch) fetch(url, { keepalive: true, cache: 'no-store', credentials: 'omit' }).catch(function () {});
      else new Image().src = url;
    } catch (e) {}
  }

  setTimeout(send, 8000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') send();
  });
  window.addEventListener('pagehide', send);
})();
