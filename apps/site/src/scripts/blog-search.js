// 블로그 검색: 입력과 분류 칩으로 목록을 바로 거른다. 상태는 주소(?q= · ?c=)에 남겨 공유 · 뒤로 가기가 된다.
const q = document.getElementById('q');
const items = [...document.querySelectorAll('#bposts > li')];
const chips = [...document.querySelectorAll('#bchips .chip')];
const count = document.getElementById('bcount');
const empty = document.getElementById('bempty');
const params = new URLSearchParams(location.search);
let cat = params.get('c') ?? '';
q.value = params.get('q') ?? '';

function apply() {
  // 띄어쓰기로 나눈 낱말이 모두 들어 있어야 맞는다
  const terms = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let n = 0;
  for (const li of items) {
    const ok = (!cat || li.dataset.c === cat) && terms.every((t) => li.dataset.h.includes(t));
    li.hidden = !ok;
    if (ok) n++;
  }
  chips.forEach((c) => c.classList.toggle('on', c.dataset.c === cat));
  count.textContent = `${n}편`;
  empty.hidden = n > 0;
  const u = new URL(location.href);
  q.value ? u.searchParams.set('q', q.value) : u.searchParams.delete('q');
  cat ? u.searchParams.set('c', cat) : u.searchParams.delete('c');
  history.replaceState(null, '', u);
}
q.addEventListener('input', apply);
chips.forEach((c) => c.addEventListener('click', () => { cat = c.dataset.c; apply(); }));
// 「/」로 검색칸에 바로 들어간다
addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== q && !e.target.closest('input,textarea')) { e.preventDefault(); q.focus(); }
});
apply();
