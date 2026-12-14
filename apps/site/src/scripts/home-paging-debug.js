// 개발 서버에서 주소 뒤에 ?debug 를 붙였을 때만 켜지는 휠 판정 기록기. 배포 빌드에는 들어가지 않는다.
// 같은 판정이 이어지면 한 줄로 접는다(「흡수 ×37 24→1」). 「복사」를 누르면 전체 원본 기록이 클립보드로 간다.
export function makeDebug(state) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;width:min(560px,calc(100vw - 16px));max-height:46vh;overflow:auto;background:rgba(0,0,0,.82);color:#cfe;font:11px/1.45 ui-monospace,Menlo,monospace;padding:8px 10px;border-radius:8px;pointer-events:auto;white-space:pre';
  const head = document.createElement('div'); head.style.cssText = 'color:#fd8;margin:0 120px 6px 0;white-space:normal';
  const btn = document.createElement('button'); btn.textContent = '복사'; btn.style.cssText = 'float:right;font:inherit;margin-left:6px';
  const clr = document.createElement('button'); clr.textContent = '지우기'; clr.style.cssText = 'float:right;font:inherit';
  const list = document.createElement('div');
  box.append(btn, clr, head, list); document.body.appendChild(box);
  // 기록기 위에서 굴린 휠도 그대로 판정 대상이다(상자 안 스크롤은 하지 않는다)
  const raw = [], lines = []; let t0 = performance.now();
  btn.onclick = (e) => { e.stopPropagation(); navigator.clipboard.writeText(raw.map((r) => r.join('\t')).join('\n')).then(() => { btn.textContent = '복사됨'; setTimeout(() => (btn.textContent = '복사'), 1200); }); };
  clr.onclick = (e) => { e.stopPropagation(); raw.length = 0; lines.length = 0; render(); };
  function render() {
    const st = state();
    head.textContent = `장면 ${st.scene}  scrollY ${Math.round(scrollY)}  target ${st.target ?? '-'}  제스처 ${st.g ? (st.g.done ? '넘김끝(흡수중)' : `끄는중 acc ${Math.round(st.g.acc)}`) : '없음'}  rested ${st.rested} floor ${st.floor.toFixed(1)}  focus ${document.hasFocus()}`;
    list.textContent = lines.slice(-60).map((l) => l.text()).join('\n');
    box.scrollTop = box.scrollHeight;
  }
  let pending = 0;
  const schedule = () => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; render(); }); };
  return function log(tag, ev, extra = '') {
    const t = Math.round(performance.now() - t0);
    const dy = ev ? +ev.deltaY.toFixed(2) : '', gap = ev?.gap ?? '';
    raw.push([t, tag, dy, ev?.deltaMode ?? '', gap, extra]);
    const last = lines[lines.length - 1];
    if (last && last.tag === tag && ev && tag !== '새 손놀림' && tag !== '넘김' && tag !== '마우스칸') {
      last.n++; last.lastDy = dy; last.maxGap = Math.max(last.maxGap, +gap || 0); last.extra = extra;
    } else {
      const l = { tag, n: 1, firstDy: dy, lastDy: dy, t, gap, maxGap: +gap || 0, mode: ev?.deltaMode, extra,
        text() { const r = this.n > 1 ? ` ×${this.n} ${this.firstDy}→${this.lastDy} 최대틈 ${Math.round(this.maxGap)}ms` : (ev ? ` dy ${this.firstDy} 틈 ${Math.round(this.gap)}ms${this.mode ? ' mode' + this.mode : ''}` : ''); return `${String(this.t).padStart(7)}  ${this.tag}${r}  ${this.extra}`; } };
      lines.push(l); if (lines.length > 400) lines.shift();
    }
    if (raw.length > 20000) raw.splice(0, 5000);
    schedule();
  };
}
