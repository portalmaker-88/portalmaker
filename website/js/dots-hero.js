// 첫 화면 점 조형 모션 (2026-12, cone.js 대신)
// 빨간 끝점의 단순한 원에서 시작해 넓은 쪽으로 갈수록 꽃잎 많은 도형으로 펼쳐지는 점 수만 개
// window.motionRest(main.js)의 쉬기/깨기, 화면 밖·다른 탭에서 멈춤은 그대로 따름
(() => {
  const cv = document.getElementById('hero-cone');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPhone = Math.min(innerWidth, innerHeight) < 700;
  const N = isPhone ? 26000 : 42000;
  const DPR = Math.min(devicePixelRatio || 1, isPhone ? 1.5 : 1.25);
  // 세로로 긴 화면(휴대폰)은 세로 팽이, 가로로 넓은 화면(PC)은 가로 원뿔
  const shape = innerWidth < innerHeight ? 'top' : 'cone';
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const redRGB = [200, 70, 60];
  let dotRGB;
  let wFront = 3, wBack = 2;
  // 밝은 바탕에선 점이 옅어 보여서 조금 더 진하게 쌓음
  const tone = () => { const l = document.documentElement.classList.contains('site-light'); dotRGB = l ? hex('#2a2620') : hex('#ece6da'); wFront = l ? 5 : 3; wBack = l ? 3 : 2; };
  tone();

  const RAT = [[1,0],[1,2],[2,3],[3,4],[3,5],[4,5],[5,6],[5,7]];
  const S = new Float32Array(N), T = new Float32Array(N), J = new Float32Array(N), JA = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    S[i] = i / N; T[i] = i * 2 * Math.PI / 211;
    const d = Math.random() < .035;
    J[i] = d ? (Math.random() - .5) * .3 : (Math.random() - .5) * .012;
    JA[i] = d ? (Math.random() - .5) * .08 : 0;
  }
  const flare = (s, c, w, h) => h * Math.exp(-(((s - c) / w) ** 2));
  const radius = (s) => (.03 + 1.15 * Math.pow(s, .85)) * (1 + .10 * Math.sin(s * Math.PI * 7)) + flare(s, .42, .012, .38) + flare(s, .995, .01, .35);
  const sm = (x) => x * x * (3 - 2 * x);
  function fig(p, q, t, ph, out) {
    const k = q ? .5 : 0;
    out[0] = (Math.cos(p * t) + k * Math.cos(q * t + ph)) / (1 + k);
    out[1] = (Math.sin(p * t) - k * Math.sin(q * t + ph)) / (1 + k);
  }
  const A = [0, 0], B = [0, 0];
  const lut = new Float32Array(256).map((_, n) => 1 - Math.exp(-n * .5));

  let W = 0, H = 0, img, buf, acc, red, box = null;
  function layout() {
    box = null;
    // 휴대폰 세로: 제목·한 줄 소개 바로 아래 자리(.dots-slot)에만 그려서 글자와 겹치지 않게
    const slot = document.querySelector('.dots-slot');
    if (slot && slot.offsetHeight > 0) {
      const hb = cv.getBoundingClientRect(), sb = slot.getBoundingClientRect();
      box = { x: 0, y: (sb.top - hb.top) * DPR, w: W, h: sb.height * DPR };
    }
  }
  function size() {
    W = Math.max(1, Math.round(cv.clientWidth * DPR)); H = Math.max(1, Math.round(cv.clientHeight * DPR));
    cv.width = W; cv.height = H;
    img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
    acc = new Uint16Array(W * H); red = new Uint16Array(W * H);
    layout();
  }
  let yawOff = 0, yawVel = 0;
  function render(time, reveal) {
    acc.fill(0); red.fill(0);
    const b = box || { x: 0, y: 0, w: W, h: H }, full = !box;
    const top = shape === 'top', L = top ? 2.3 : 2.6;
    const spin = time * .18, ph = time * .35;
    const yaw = (top ? 0 : -.55 + .5 * Math.sin(time * 2 * Math.PI / 36)) + yawOff;
    const pitch = top ? .32 + .06 * Math.sin(time * .2) : .12;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const big = top ? Math.min(b.w * .95 / 2.8, b.h * (full ? .78 : .74) / L) : Math.min(b.w * (full ? .55 : .9) / L, b.h * .72 / 2.6);
    const cx0 = b.x + (top ? b.w * (full ? .62 : .5) : b.w * (full ? .64 : .5)), cy0 = b.y + (top ? b.h * .5 : b.h * .54), dist = 7;
    const head = reveal < 1 ? reveal : (time * .11) % 1.25;
    const cnt = Math.floor(N * Math.min(1, reveal));
    for (let i = 0; i < cnt; i++) {
      const s = S[i], seg = s * (RAT.length - 1), k = Math.min(RAT.length - 2, seg | 0), w = sm(seg - k);
      const t = T[i] + spin;
      fig(RAT[k][0], RAT[k][1], t, ph, A); fig(RAT[k + 1][0], RAT[k + 1][1], t, ph, B);
      const r = radius(s) * (1 + J[i]);
      const u = (A[0] + (B[0] - A[0]) * w) * r, v = (A[1] + (B[1] - A[1]) * w) * r;
      const ax = (s - .5) * L + JA[i];
      let x, y, z;
      if (top) { x = u; z = v; y = -ax; } else { x = -ax; y = u; z = v; }
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const f = dist / (dist - z2);
      const px = (cx0 + x1 * big * f) | 0, py = (cy0 + y1 * big * f) | 0;
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const idx = py * W + px;
      if (Math.abs(s - head) < .012) red[idx] += 4; else acc[idx] += z2 > 0 ? wFront : wBack;
    }
    { // 끝의 빨간 점
      const ax = -.5 * L; let x, y, z;
      if (top) { x = 0; z = 0; y = -ax; } else { x = -ax; y = 0; z = 0; }
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, f = dist / (dist - z2);
      const px = cx0 + x1 * big * f, py = cy0 + y1 * big * f, rr = Math.max(2, 3 * DPR);
      for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
        if (dx * dx + dy * dy > rr * rr) continue;
        const X = (px + dx) | 0, Y = (py + dy) | 0;
        if (X >= 0 && Y >= 0 && X < W && Y < H) red[Y * W + X] = 40;
      }
    }
    const [dr, dg, db] = dotRGB, [rr2, rg, rb] = redRGB;
    for (let i = 0, n = W * H; i < n; i++) {
      const a = acc[i], c = red[i];
      if (!a && !c) { buf[i] = 0; continue; }
      let al = lut[a > 255 ? 255 : a], ar = lut[c > 255 ? 255 : c];
      let R = dr, G = dg, Bc = db;
      if (ar > 0) { R += (rr2 - R) * ar; G += (rg - G) * ar; Bc += (rb - Bc) * ar; al = Math.max(al, ar); }
      buf[i] = ((al * 255) | 0) << 24 | ((Bc | 0) << 16) | ((G | 0) << 8) | (R | 0);
    }
    ctx.putImageData(img, 0, 0);
  }

  let start = performance.now(), last = 0, running = false, visible = true;
  const resting = () => !!(window.motionRest && window.motionRest.resting);
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const t = (now - start) / 1000, intro = reduce ? 1 : Math.min(1, t / 5);
    if (intro >= 1 && now - last < 1000 / 30 - 2) return; // 다 그려진 뒤엔 30fps
    last = now;
    yawOff += yawVel; yawVel *= .94;
    // 동작 줄이기 설정(윈도우 애니메이션 효과 끔 등)이어도 멈추지 않음: 그려지는 과정은 건너뛰고 절반 속도로 천천히 돎 (사용자 요청 2026-12-24)
    render(reduce ? 4 + t * 0.5 : t + 4, intro < 1 ? intro : 2);
  }
  function go() { if (!running && visible && !document.hidden && !resting()) { running = true; last = 0; requestAnimationFrame(frame); } }
  function stop() { running = false; }
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; visible ? go() : stop(); }).observe(cv);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : go()));
  document.addEventListener('motion:rest', stop);
  document.addEventListener('motion:wake', go);
  document.addEventListener('theme:change', () => { tone(); if (!running && W) render(((performance.now() - start) / 1000) + 4, 2); });
  let dragX = null; // 손가락으로 좌우로 끌면 돌아감
  cv.addEventListener('pointerdown', (e) => { dragX = e.clientX; });
  addEventListener('pointermove', (e) => { if (dragX == null) return; const d = e.clientX - dragX; dragX = e.clientX; yawOff += d * .006; yawVel = d * .002; });
  addEventListener('pointerup', () => { dragX = null; });
  // 크기는 캔버스가 실제로 그려진 크기를 따라감. 밝은 톤 CSS(js/theme.js가 바꿔 끼움)가 이 스크립트보다 늦게 적용되면
  // 처음 잰 크기가 기본값(300×150)이라 PC에서 점 조형이 멈춘 듯 작게 보였음 → 크기가 바뀔 때마다 다시 잼
  let rt; const resize = () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (!running && W > 1) render(((performance.now() - start) / 1000) + 4, 2); go(); }, 120); };
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv); else addEventListener('resize', resize);
  addEventListener('load', resize);
  size(); go();
  if (document.fonts) document.fonts.ready.then(layout);
  setTimeout(layout, 600); // 언어가 바뀌어 글 길이가 달라진 뒤 다시 맞춤
})();
