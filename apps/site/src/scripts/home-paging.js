// 대문: 휠 한 번 · 키 한 번 · 스와이프 한 번에 장면 하나씩 넘긴다.
// CSS 스냅만 두면 브라우저(특히 Firefox)가 휠 한 칸을 가까운 스냅 자리로 되돌려 두 번을 굴려야 넘어간다.
const stage = document.getElementById('stage');
const foot = document.querySelector('.home-foot');
const NCH = document.querySelectorAll('#home .pn').length;
const menuOpen = () => document.documentElement.classList.contains('menu-open');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 멈출 자리: 장면 NCH개(스테이지 안 등간격) + 연락 화면
function stops() {
  const top = stage.offsetTop, span = stage.offsetHeight - innerHeight;
  const s = Array.from({ length: NCH }, (_, k) => Math.round(top + (span * k) / (NCH - 1)));
  s.push(foot.offsetTop);
  // 문서 끝보다 아래 자리는 닿을 수 없으므로 끝으로 당긴다
  const max = document.documentElement.scrollHeight - innerHeight;
  return s.map((y) => Math.min(y, max));
}
function nearest(list) {
  let best = 0;
  list.forEach((y, i) => { if (Math.abs(y - scrollY) < Math.abs(list[best] - scrollY)) best = i; });
  return best;
}

// 입력 두 갈래를 다르게 받는다.
// · 마우스 휠(윈도우 등): 한 칸 = 한 이벤트, 큰 값(≥50), 칸 사이 간격이 있다 → 관성이 없으므로 이동이 끝나면 바로 다음 칸을 받고,
//   이동 중에 굴린 칸은 하나까지 줄 세웠다가 이어서 넘긴다.
// · 트랙패드: 작은 값이 촘촘히 이어지고, 손을 뗀 뒤에도 관성 이벤트가 길게(윈도우는 수 초) 온다.
//   「조용해질 때까지」를 기다리면 관성이 끝날 때까지 잠긴다. 그래서 관성과 새 제스처를 값의 추세로 가른다 —
//   관성은 값이 줄어들기만 하고, 새로 쓸어내리면 값이 다시 커진다(또는 잠시 끊겼다가 다시 시작한다).
let moving = false, queued = 0, lastWheel = 0, prev = 0, low = 0, armed = false;
const GAP_NEW = 200;   // 이만큼 끊겼다 오면 새 제스처
const RISE = 1.6;      // 줄어들던 값의 바닥에서 이 배수(+6)를 넘어 다시 커지면 새 제스처
const MIN_NEW = 12;   // 끊겼다 온 첫 값이 이 이상이어야 새 제스처(꼬리 값은 작다)
const MIN_RISE = 10;  // 다시 커진 값의 최소 크기
// 마우스 휠 한 칸은 줄 단위(deltaMode 1)이거나 정수 휠 단위값(100 · 120 · 125 …)이다. 터치패드 값은 보통 소수라 여기 걸리지 않는다.
// 크기 · 간격만으로 가르면 빠르게 쓸어내린 터치패드(값 50↑ · 렌더 부하로 간격 30ms↑)를 휠로 오판해 한 번 더 넘긴다.
const isNotch = (e) => { const m = Math.abs(e.deltaY); return e.deltaMode === 1 || (Number.isInteger(e.deltaY) && m >= 50 && (m % 20 === 0 || m % 25 === 0)); };
function go(dir) {
  const s = stops();
  const i = nearest(s);
  const j = Math.min(s.length - 1, Math.max(0, i + dir));
  if (j === i) return false;
  moving = true;
  let done = false;
  const finish = () => {
    if (done) return; done = true; removeEventListener('scrollend', finish);
    moving = false;
    if (queued) { const d = queued; queued = 0; go(d); }
  };
  addEventListener('scrollend', finish, { once: true });
  setTimeout(finish, 900); // scrollend 미지원 브라우저
  scrollTo({ top: s[j], behavior: reduce ? 'auto' : 'smooth' });
  return true;
}

addEventListener('wheel', (e) => {
  if (menuOpen() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // 확대 · 가로 스크롤은 그대로
  const s = stops();
  if (scrollY > s[s.length - 1] + 4 && e.deltaY > 0) return; // 연락 화면 아래는 보통 스크롤
  e.preventDefault();
  const now = performance.now(), gap = now - lastWheel; lastWheel = now;
  const mag = Math.abs(e.deltaY);
  if (mag < 1) return;
  const dir = Math.sign(e.deltaY);
  if (isNotch(e)) {                       // 마우스 휠 한 칸
    prev = 0; armed = false;
    if (moving) { if (!queued) queued = dir; return; }
    go(dir); return;
  }
  // 트랙패드 — 줄어드는 구간을 본 뒤(armed)에 바닥보다 확실히 커지면 새로 쓸어내린 것이다
  // 관성의 꼬리는 간격이 벌어지며 작은 값으로 온다 → 끊겼다 와도 값이 작으면 새 제스처가 아니다
  let fresh;
  if (gap > GAP_NEW) { fresh = mag >= MIN_NEW; if (!fresh) { armed = true; low = mag; } }
  else fresh = armed && mag >= MIN_RISE && mag > low * RISE + 6;
  if (fresh) { armed = false; low = mag; }
  else if (mag < prev) { low = armed ? Math.min(low, mag) : mag; armed = true; }
  prev = mag;
  if (!fresh) return;
  if (moving) { if (!queued) queued = dir; return; } // 이동 중에 새로 쓸어내린 것은 이어서 넘긴다
  go(dir);
}, { passive: false });

addEventListener('keydown', (e) => {
  if (menuOpen() || e.target.closest('input,textarea,select,[contenteditable]')) return;
  const down = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey;
  const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
  if (!down && !up) return;
  e.preventDefault();
  if (!moving) go(down ? 1 : -1);
});

// 터치: 손을 뗄 때 방향만 보고 한 장면 넘긴다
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
  if (Math.abs(dy) > 30 && !moving) go(Math.sign(dy));
}, { passive: true });
