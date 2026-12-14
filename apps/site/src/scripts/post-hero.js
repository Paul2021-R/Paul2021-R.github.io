// 글 화면: 배경 이미지는 제자리에 두고, 둥근 윗모서리의 본문 시트가 그 위를 덮으며 올라온다.
// 제목 띠는 메뉴 바로 아래에 고정돼, 시트 윗변을 따라 줄어든다. 가장 작아지면 「분류 · 제목 · 날짜」 한 줄의 흰 띠가 된다.
const bg = document.getElementById('pbg');
const bar = document.getElementById('ptitlebar');
const big = document.getElementById('ptbig');
const row = document.getElementById('ptrow');
const title = document.getElementById('ptitle');
const prose = document.getElementById('prose');
const root = document.documentElement;

// 본문 첫 h1 이 제목과 같으면 지운다
const first = prose?.firstElementChild;
if (first?.tagName === 'H1' && first.textContent.trim() === title.textContent.trim()) first.remove();

// 1) 밝기 판정 — 제목이 놓이는 가운데 영역. 교차 출처로 막히면 어두운 판 유지
(function pickTone() {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const W = 96, H = 54;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      const d = g.getImageData(Math.floor(W * 0.15), Math.floor(H * 0.25), Math.floor(W * 0.7), Math.floor(H * 0.5)).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) {
        const [r, gg, b] = [d[i], d[i + 1], d[i + 2]].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        sum += 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      }
      const light = sum / (d.length / 4) > 0.18;
      for (const el of [bg, bar]) { el.classList.toggle('is-light', light); el.classList.toggle('is-dark', !light); }
    } catch { /* 기본 유지 */ }
  };
  img.src = bg.dataset.bg;
})();

// 2) 크기 — 첫 화면 높이의 절반에서 시작해 한 줄(MIN)까지
const MIN = 56, OVERLAP = 28;
// 줄어드는 구간을 시트가 실제로 움직인 거리보다 STRETCH배 길게 잡는다. 터치패드 관성 한 번에 다 접혀 버리지 않게 하려는 것이다.
// 그동안 시트는 그만큼 느리게 올라와 띠 아래에 붙어 있고, 구간이 끝나면 보통 스크롤로 돌아온다.
const STRETCH = 1.5;
const sheet = document.getElementById('sheet');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let H0 = 0, bigH = 0, lastW = 0;
function measure() {
  if (innerWidth === lastW && H0) return; // 모바일 주소창이 접히며 생기는 높이 변화에는 다시 재지 않는다
  lastW = innerWidth;
  const head = parseFloat(getComputedStyle(root).getPropertyValue('--head')) || 66;
  H0 = Math.max(300, Math.round(innerHeight * 0.5 - head + OVERLAP * 0.5));
  root.style.setProperty('--h0', H0 + 'px');
  // 늘린 구간만큼 시트 앞에 자리를 더 둔다(끝에서 transform 0이 되어 바닥글과 겹치지 않는다)
  sheet.style.marginTop = Math.round(H0 + (H0 - MIN) * (STRETCH - 1)) + 'px';
  big.style.transform = 'translate(-50%,-50%)';
  bigH = big.offsetHeight;
  update();
}
let ticking = false;
function update() {
  ticking = false;
  const span = H0 - MIN;
  const p = Math.min(1, Math.max(0, scrollY / (span * STRETCH)));
  // 시트 윗변 = 띠 아랫변. 구간 안에서는 덜 올라온 만큼 끌어올려 둔다
  sheet.style.transform = p < 1 ? `translateY(${-Math.round(span * (STRETCH - 1) * (1 - p))}px)` : '';
  // 띠 높이 = 시트 윗변까지. 시트가 움직인 만큼 정확히 줄어든다
  const h = Math.round(H0 - span * p);
  bar.style.height = h + 'px';
  // 큰 제목은 띠 안에 들어가도록 줄어든다 — 메뉴 아래로 넘어가지 않는다
  const fit = Math.min(1, (h - 16) / bigH);
  const k = reduce ? 1 : Math.max(0.3, fit);
  big.style.transform = `translate(-50%,-50%) scale(${k})`;
  // 끝 무렵(띠가 가장 작아질 때) 흰 띠 · 한 줄 배치로 넘어간다
  const w = Math.min(1, Math.max(0, (p - 0.78) / 0.22));
  bar.style.setProperty('--w', w.toFixed(3));
  big.style.opacity = String(1 - Math.min(1, w * 1.6));
  row.style.opacity = String(Math.max(0, w * 1.4 - 0.4));
  bar.classList.toggle('min', p >= 1);
  bg.style.setProperty('--p', p.toFixed(3));
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
addEventListener('resize', measure);
document.fonts?.ready.then(() => { lastW = 0; measure(); });
measure();
