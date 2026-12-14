// 대문 · 휠과 트랙패드 넘김(트랙패드 · 마우스 기기). 한 손놀림 = 한 장면.
// 브라우저 스냅만으로는 세게 민 트랙패드나 무한 휠이 장면을 건너뛰므로, 신호를 손놀림 단위로 묶어 직접 넘긴다.
// 기준값은 맥 크롬 실측 기록에서 잡았다 —
// · 트랙패드: 신호가 약 7ms 간격. 손가락이 닿은 처음 0.1~0.3초는 값이 크게 들쭉날쭉하고, 그 뒤 관성이 매끄럽게 1까지 줄어든다.
//   두 신호가 합쳐지면 값과 간격이 함께 두 배가 된다(그래서 값을 간격으로 나눠 「속도」로 본다).
//   새 손놀림은 바닥(속도 한 자릿수)에서 갑자기 몇 배로 튀어 오른다. 관성 꼬리 뒤 27~63ms 만에 오기도 한다.
// · 마우스 휠: wheelDeltaY 가 120 단위 계단으로 오고 -3 × deltaY 와 어긋난다. 무한 휠은 신호가 끊길 때까지 한 묶음이다.
const stage = document.getElementById('stage');
const foot = document.querySelector('.home-foot');
const NCH = document.querySelectorAll('#home .pn').length;

function stops() {
  const top = stage.offsetTop, span = stage.offsetHeight - innerHeight;
  const s = Array.from({ length: NCH }, (_, k) => Math.round(top + (span * k) / (NCH - 1)));
  s.push(foot.offsetTop);
  const max = document.documentElement.scrollHeight - innerHeight;
  return s.map((y) => Math.min(y, max));
}
const nearest = (s, y) => s.reduce((b, v, i) => (Math.abs(v - y) < Math.abs(s[b] - y) ? i : b), 0);

// 마우스 휠 신호인가 — 묶음 첫 PROBE 개 중 하나라도 맞으면 그 묶음을 마우스로 본다(마우스도 어쩌다 -3 배와 맞는 신호가 섞인다)
const mouseSig = (e) => e.deltaMode !== 0 || (e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && Math.abs(e.wheelDeltaY + 3 * e.deltaY) >= 2);
const PROBE = 3;
const END = { mouse: 300, pad: 150 }; // 이만큼 신호가 끊기면 손놀림이 끝난다
const MOUSE_RESTART = 100;           // 마우스 다시 굴림 표지를 믿는 최소 끊김
const LOCK = 400;                     // 손놀림 시작 뒤 이 시간 안의 들쭉날쭉함은 같은 손놀림이다(손가락이 닿아 있는 구간)
const WIN = 35;                       // 속도는 최근 이 시간 안 이동량의 합으로 잰다(전달이 몰리거나 밀려도 흔들리지 않게)
const FLOOR = 12, JUMP = 3, MIN_RISE = 12; // 바닥(최근 3개 속도의 최솟값)이 FLOOR 이하일 때 JUMP 배 넘게 · MIN_RISE 이상으로 튀면 새 손놀림
const MOVE = 24;                      // 이만큼 밀어야 넘긴다(살짝 스친 것은 무시)

let log = () => {};
if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) {
  import('./home-paging-debug.js').then(({ makeDebug }) => { log = makeDebug(() => ({ scene: nearest(stops(), scrollY), target: to, g, rested: !!g?.moved, floor: g ? Math.min(...g.recent) : 0 })); });
}

let g = null; // 지금 손놀림 { t0, mouse, probe, acc, moved, recent }
let lastT = -1e9, to = null, arrive = 0, hist = [];
const clearTo = () => { to = null; clearTimeout(arrive); };
addEventListener('scrollend', clearTo);

function go(dir) {
  const s = stops();
  const i = nearest(s, to !== null && Math.abs(scrollY - to) > 4 ? to : scrollY); // 미끄러지는 중이면 도착할 장면에서 센다
  const j = Math.min(s.length - 1, Math.max(0, i + dir));
  if (j === i) return null;
  to = s[j]; clearTimeout(arrive); arrive = setTimeout(clearTo, 1200);
  window.scrollTo({ top: to, behavior: 'smooth' });
  return j;
}

addEventListener('wheel', (e) => {
  if (document.documentElement.classList.contains('menu-open') || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  const s = stops();
  if (scrollY > s[s.length - 1] + 4 && e.deltaY > 0) return; // 연락 화면 아래는 보통 스크롤
  e.preventDefault();

  const now = e.timeStamp, gap = now - lastT; lastT = now;
  if (gap > WIN) hist = [];
  hist.push([now, Math.abs(e.deltaY)]); while (hist[0][0] <= now - WIN) hist.shift();
  const v = (hist.reduce((a, h) => a + h[1], 0) / WIN) * 7; // 7ms 당 이동량 — 합쳐지거나 밀린 신호도 같은 눈금으로 본다
  const ev = { deltaY: e.deltaY, deltaMode: e.deltaMode, gap };
  const why = `속도 ${v.toFixed(1)} wheelDeltaY ${e.wheelDeltaY}`;

  let fresh = !g || gap > (g.mouse ? END.mouse : END.pad);
  // 맥 마우스 휠은 손가락으로 다시 굴리기 시작하면 첫 신호가 4(wheelDeltaY 120)로 온다. 앞 굴림이 300ms 안 쪽으로 끝났어도 새 손놀림이다
  if (!fresh && g.mouse && gap > MOUSE_RESTART && Math.abs(e.deltaY) < 5 && Math.abs(e.wheelDeltaY) === 120) fresh = true;
  if (!fresh && !g.mouse && now - g.t0 > LOCK && gap >= 3) { // 간격 0에 가까운 신호는 밀렸다 몰려온 것이라 튐으로 보지 않는다
    const floor = Math.min(...g.recent);
    fresh = floor <= FLOOR && v >= MIN_RISE && v > floor * JUMP; // 관성 바닥에서 튀어 오름
  }
  // 관성 · 휠 회전은 방향을 바꾸지 않는다 — 반대 방향 신호는 새 손놀림(마우스는 되돌려 굴린 첫 신호가 작게 온다)
  if (!fresh && g.moved && Math.sign(e.deltaY) !== Math.sign(g.acc) && (g.mouse ? Math.abs(e.deltaY) >= 5 : v >= MIN_RISE)) fresh = true;
  if (fresh) g = { t0: now, mouse: false, probe: 0, acc: 0, moved: false, recent: [v, v, v] };
  g.recent.shift(); g.recent.push(v);
  if (!g.mouse && g.probe < PROBE) { g.probe++; if (mouseSig(e)) g.mouse = true; }
  const kind = g.mouse ? '휠' : '패드';
  if (fresh) log('새 손놀림', ev, why);

  if (g.moved) return log(`${kind} 흡수`, ev, why);
  g.acc += e.deltaY;
  if (Math.abs(g.acc) < MOVE) return log(`${kind} 모으는중`, ev, `acc ${Math.round(g.acc)}`);
  g.moved = true;
  const j = go(Math.sign(g.acc));
  log(`${kind} 넘김`, ev, j === null ? '끝 장면' : `→ 장면 ${j}`);
}, { passive: false });
