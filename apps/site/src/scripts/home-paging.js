// 대문 · 터치 기기 넘김. 손을 뗄 때 방향만 보고 한 장면씩 넘긴다(키보드가 붙은 태블릿은 키로도).
// 브라우저 스냅은 터치에서 반응이 굼떠 끄고, 매 프레임 직접 그린다.
document.documentElement.style.scrollSnapType = 'none';
const stage = document.getElementById('stage');
const foot = document.querySelector('.home-foot');
const NCH = document.querySelectorAll('#home .pn').length;
const menuOpen = () => document.documentElement.classList.contains('menu-open');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 멈출 자리: 장면 NCH개(스테이지 안 등간격) + 연락 화면. 문서 끝보다 아래 자리는 끝으로 당긴다
function stops() {
  const top = stage.offsetTop, span = stage.offsetHeight - innerHeight;
  const s = Array.from({ length: NCH }, (_, k) => Math.round(top + (span * k) / (NCH - 1)));
  s.push(foot.offsetTop);
  const max = document.documentElement.scrollHeight - innerHeight;
  return s.map((y) => Math.min(y, max));
}
const nearest = (s, y) => s.reduce((b, v, i) => (Math.abs(v - y) < Math.abs(s[b] - y) ? i : b), 0);

// 그리기: 목표 위치를 두고 매 프레임 따라간다(프레임률과 무관하게 같은 시간에 도착)
let y = null, target = null, raf = 0, lastF = 0;
const FOLLOW = 0.12;
function frame(t) {
  raf = 0;
  if (target === null) return;
  const dt = lastF ? Math.min(100, t - lastF) : 16.7; lastF = t;
  y += (target - y) * (reduce ? 1 : 1 - Math.pow(1 - FOLLOW, dt / 16.7));
  if (Math.abs(target - y) < 0.5) y = target;
  window.scrollTo({ top: Math.round(y), behavior: 'instant' }); // html 의 scroll-behavior:smooth 를 끄고 직접 그린다
  if (y !== target) raf = requestAnimationFrame(frame);
  else { target = null; y = null; lastF = 0; }
}
const moving = () => target !== null;
function go(dir) {
  const s = stops(), i = nearest(s, scrollY), j = Math.min(s.length - 1, Math.max(0, i + dir));
  if (j === i) return;
  if (y === null) y = scrollY;
  target = s[j];
  if (!raf) raf = requestAnimationFrame(frame);
}

addEventListener('keydown', (e) => {
  if (menuOpen() || e.target.closest('input,textarea,select,[contenteditable]')) return;
  const down = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey;
  const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
  if (!down && !up) return;
  const s = stops();
  if (scrollY > s[s.length - 1] + 4 && down) return;
  e.preventDefault();
  if (!moving()) go(down ? 1 : -1);
});

// 연락 화면에 닿은 뒤 그 아래로(또는 그 아래에서) 움직이는 손가락은 보통 스크롤로 둔다
let ty = null;
addEventListener('touchstart', (e) => { ty = menuOpen() ? null : e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => {
  if (ty === null) return;
  const s = stops(), last = s[s.length - 1], dy = ty - e.touches[0].clientY;
  if (scrollY > last + 4 || (scrollY >= last - 4 && dy > 0)) { ty = null; return; }
  e.preventDefault();
}, { passive: false });
addEventListener('touchend', (e) => {
  if (ty === null) return;
  const dy = ty - e.changedTouches[0].clientY; ty = null;
  if (Math.abs(dy) > 30 && !moving()) go(Math.sign(dy));
}, { passive: true });
