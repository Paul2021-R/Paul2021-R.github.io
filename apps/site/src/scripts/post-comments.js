// 글 화면 댓글 — utterances. Jekyll(_includes/extensions/comments/utterances.html)과 같은 repo · issue-term · label 이라
// 글 주소(pathname)가 같으면 기존 스레드가 그대로 붙는다.
// 첫 화면을 늦추지 않도록 댓글 자리가 화면에 가까워질 때 불러오고, 사이트 테마(data-theme)를 따라간다.
const box = document.getElementById('comments');
const root = document.documentElement;
const ORIGIN = 'https://utteranc.es';
const themeNow = () => (root.getAttribute('data-theme') === 'dark' ? 'github-dark' : 'github-light');

function load() {
  if (!box || box.dataset.loaded) return;
  box.dataset.loaded = '1';
  const s = document.createElement('script');
  s.src = ORIGIN + '/client.js';
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.setAttribute('repo', box.dataset.repo);
  s.setAttribute('issue-term', box.dataset.issueTerm);
  s.setAttribute('label', box.dataset.label);
  s.setAttribute('theme', themeNow());
  box.appendChild(s);
}

if (box) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: '600px 0px' });
    io.observe(box);
  } else load();

  // 테마가 바뀌면(토글 · 자동 모드 타이머) iframe 에 알린다. iframe 이 아직 없으면 불러올 때의 theme 속성이 맞춘다
  const send = () => {
    const f = box.querySelector('iframe.utterances-frame');
    f?.contentWindow?.postMessage({ type: 'set-theme', theme: themeNow() }, ORIGIN);
  };
  let last = themeNow();
  new MutationObserver(() => {
    const t = themeNow();
    if (t === last) return;
    last = t;
    send();
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  // iframe 이 뜨는 사이에 테마가 바뀌었으면 위 메시지를 놓친다 — iframe 이 처음 말을 걸어올 때(높이 맞춤) 한 번 더 맞춘다
  const onMsg = (e) => {
    if (e.origin !== ORIGIN) return;
    removeEventListener('message', onMsg);
    send();
  };
  addEventListener('message', onMsg);
}
