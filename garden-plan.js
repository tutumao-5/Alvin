// 艾文屏幕上的图纸：按真实比例画，求助后可以动手拆拼。
const Plan = (() => {
  const VB = { fence: [-1.6, -2.0, 16.4, 11.0], path: [-.5, 2.95, 7.8, 3.7], lawn: [-1.3, -1.35, 12.3, 7.2], flowerbed: [4.2, -.7, 10.8, 6.5], pond: [-1.2, 3.9, 8.8, 5.5], pavilion: [4.6, 3.1, 7.8, 6.1], sea: [-1.0, -1.5, 14.8, 10.2] };
  const pts = p => p.map(q => q.join(',')).join(' ');
  const F = window.GARDEN_TASKS;
  const COLORS = { path: '#c9ced1', lawn: '#7fbf6a', flowerbed: '#ee9bb0', pond: '#74bfe0', pavilion: '#e0a566' };
  function mount(node, task, hint = 0, o = {}) {
    const id = task.id, [vx, vy, vw, vh] = VB[id], u = vw / 100, fs = vw / 19;
    const T = (x, y, s, c = '', a = 'middle') => `<text x="${x}" y="${y}" class="t ${c}" font-size="${fs}" text-anchor="${a}">${s}</text>`;
    const dim = (x1, y1, x2, y2, s, dx = 0, dy = 0, c = '') => { const a = Math.atan2(y2 - y1, x2 - x1), k = u * 1.6, n = [-Math.sin(a) * k, Math.cos(a) * k]; return `<g class="dim ${c}"><path d="M${x1} ${y1}L${x2} ${y2}M${x1 - n[0]} ${y1 - n[1]}L${x1 + n[0]} ${y1 + n[1]}M${x2 - n[0]} ${y2 - n[1]}L${x2 + n[0]} ${y2 + n[1]}"/>${T((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy + fs * .35, s)}</g>`; };
    const right = (x, y, a, b) => `<path class="sq" d="M${x + a} ${y}V${y + b}H${x}"/>`;
    let grid = ''; for (let x = Math.ceil(vx); x < vx + vw; x++) grid += `<path d="M${x} ${vy}V${vy + vh}"/>`; for (let y = Math.ceil(vy); y < vy + vh; y++) grid += `<path d="M${vx} ${y}H${vx + vw}"/>`;
    const P = task.poly; let b = '', after = '';
    if (id === 'fence') {
      b = (hint === 1 ? `<polygon class="fill soft" points="${pts(P)}"/>` : `<polygon class="fill" points="${pts(P)}"/>`) + `<path class="line${hint === 1 ? ' pulse' : ''}" d="M0 3.5V0H12V8H0V5.5"/>` + dim(0, -.75, 12, -.75, '12 米', 0, -.62) + dim(12.7, 0, 12.7, 8, '8 米', .82, 0) + `<g class="${hint === 3 ? 'pulse' : ''}"><path class="gate" d="M0 3.5V5.5"/>${T(.35, 4.5 + fs * .35, '门 2 米', 'hot', 'start')}</g>`;
      if (hint === 2) after = `<path id="walk" d="M0 5.5V8H12V0H0V3.5" class="trail"/><circle r="${u * 2.6}" class="dot"><animateMotion dur="5s" repeatCount="indefinite" path="M0 5.5V8H12V0H0V3.5"/></circle>`;
    } else if (id === 'path') {
      b = `<polygon class="fill" points="${pts(P)}"/><polygon class="line" points="${pts(P)}"/>` + dim(0, 3.72, 6, 3.72, '6 米', 0, -.32) + dim(6.25, 4, 6.25, 5, '1 米', .5, 0, hint === 1 ? 'pulse' : '');
      b += `<rect x="1.1" y="5.42" width=".6" height=".6" class="brick"/>` + T(1.95, 5.72 + fs * .35, '方砖边长 20 厘米', '', 'start');
      if (hint === 1) b += `<rect class="hotfill" x="0" y="4.4" width="6" height=".2"/>`;
      if (hint === 2) { for (let i = 0; i < 5; i++) b += `<rect class="brick pop" style="animation-delay:${i * .22}s" x="${i * .2 + .01}" y="4.4" width=".18" height=".18"/>`; b += `<path class="dash" d="M1 4V5"/>` + T(.5, 4.27, '1 米', 'hot'); }
      if (hint === 3) { for (let j = 0; j < 5; j++) b += `<rect class="brick pop" style="animation-delay:${j * .28}s" x=".01" y="${4.01 + j * .2}" width=".18" height=".18"/>`; b += `<rect class="hotline" x="0" y="4" width="6" height=".2"/>` + T(3.2, 4.68, '一排几块？要几排？', 'hot'); }
    } else if (id === 'lawn') {
      const cut = hint >= 2;
      b = cut ? `<polygon class="fill" points="3,0 9,0 6,4 3,4"/><polygon class="ghost" points="9,0 9,4 6,4"/><path class="line" d="M3 4V0H9L6 4H3"/>` : `<polygon class="fill" points="${pts(P)}"/><polygon class="line" points="${pts(P)}"/>`;
      b += `<g class="${hint === 1 ? 'pulse' : ''}">${dim(0, 4.62, 6, 4.62, '底 6 米', 0, .55)}<path class="dash" d="M3 0V4"/>${right(3, 4, .35, -.35)}${T(3.2, 2.1, '高 4 米', '', 'start')}${T(7.7, 2.6, '斜边 5 米', '', 'start')}</g>`;
      if (cut) after = `<g id="corner" class="grab" tabindex="0" role="button" aria-label="把剪下的角拼到右边"><polygon points="3,0 3,4 0,4"/>${T(2.12, 3.2, '拖我', 'ink')}</g>` + (hint === 3 ? T(6, -.45, '长方形的宽是哪一个数？', 'hot') : '');
    } else if (id === 'flowerbed') {
      b = `<polygon class="fill" points="${pts(P)}"/><polygon class="line" points="${pts(P)}"/>` + dim(6, 4.55, 11, 4.55, '底 5 米', 0, .5) + `<path class="dash" d="M9 0V4"/>${right(9, 4, -.3, -.3)}` + T(8.85, 2.7, '高 4 米', '', 'end');
      if (hint >= 1) after = `<g class="twin${hint === 1 ? ' play' : ''}" style="transform-origin:10px 2px"><polygon points="${pts(P)}"/></g>`;
      if (hint === 2) after += T(8.6, 3.4, '一半', 'hot') + T(11.6, 1.2, '一半', 'hot');
      if (hint === 3) { after = `<g class="pulse"><rect x="8" y="2.9" width="1" height="1" class="hotline"/>`; for (let i = 0; i < 9; i++) after += `<circle cx="${8.2 + (i % 3) * .3}" cy="${3.1 + Math.floor(i / 3) * .3}" r=".09" class="dotf"/>`; after += '</g>' + T(12.6, 2.3, '1 平方米', 'hot') + T(12.6, 2.95, '种 9 株', 'hot'); }
    } else if (id === 'pond') {
      b = `<polygon class="fill" points="${pts(P)}"/><polygon class="line" points="${pts(P)}"/><g class="${hint === 1 ? 'pulse' : ''}">` + dim(1, 4.72, 3, 4.72, '上底 2 米', 0, -.32) + dim(0, 8.4, 4, 8.4, '下底 4 米', 0, .42) + `</g><path class="dash" d="M1 5V8"/>${right(1, 8, .25, -.25)}` + T(1.12, 6.6, '高 3 米', '', 'start');
      if (hint === 2) after = `<g class="twin play" style="transform-origin:3.5px 6.5px"><polygon points="${pts(P)}"/></g>`;
      if (hint === 3) after = `<polygon class="part a" points="1,5 3,5 0,8"/><polygon class="part b" points="3,5 4,8 0,8"/><path class="hotline" d="M3 5L0 8"/>`;
    } else if (id === 'pavilion') {
      b = `<polygon class="fill" points="${pts(P)}"/><polygon class="line" points="${pts(P)}"/>` + dim(5.6, 4, 5.6, 8, '4 米', -.42, 0) + dim(6, 3.72, 9, 3.72, '3 米', 0, -.32) + dim(9, 8.4, 11, 8.4, '2 米', 0, .4) + `<path class="dash" d="M11 6V8.4M9 8V8.4"/>`;
      if (hint >= 2) after = `<path class="hotline" d="M9 4V8"/>`;
      if (hint === 3) after = `<polygon class="part a pulse" points="6,4 9,4 9,8 6,8"/><polygon class="part b pulse" points="9,4 11,6 9,8"/><path class="hotline" d="M9 4V8"/>`;
    } else {
      b = `<polygon class="fill${hint === 1 ? ' pulse' : ''}" points="${pts(P)}"/>`;
      F.tasks.filter(t => COLORS[t.id]).forEach(t => { const on = (o.ticks || []).includes(t.id), nm = { path: '小路', lawn: '草坪', flowerbed: '花坛', pond: '水池', pavilion: '凉亭' }[t.id], [cx, cy] = t.id === 'path' ? [3, 4.5] : t.pin; b += `<g class="zone${on ? ' on' : ''}" data-zone="${t.id}" ${hint === 3 ? 'tabindex="0" role="button"' : ''}><polygon points="${pts(t.poly)}" fill="${COLORS[t.id]}"/>${T(cx, cy + (hint >= 2 && t.id !== 'path' ? -.05 : .25), t.id === 'path' && hint >= 2 ? nm + ' ' + F.areas.path : nm, 'ink')}${hint >= 2 && t.id !== 'path' ? T(cx, cy + .78, F.areas[t.id], 'ink') : ''}${on ? `<path class="tick" d="M${cx - .5} ${cy - .1}l.4 .45 .8 -1"/>` : ''}</g>`; });
      b += `<polygon class="line" points="${pts(P)}"/>` + dim(0, -.42, 12, -.42, '12 米', 0, -.3) + dim(12.4, 0, 12.4, 8, '8 米', .42, 0);
    }
    node.innerHTML = `<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="${task.title}图纸" style="--u:${u}"><g class="grid">${grid}</g>${b}${after}</svg>`;
    const svg = node.firstChild;
    const co = svg.querySelector('#corner'); if (co) cutter(svg, co, o.onCut);
    if (hint === 3 && id === 'sea') svg.querySelectorAll('.zone').forEach(z => { const f = () => o.onTick && o.onTick(z.dataset.zone); z.onclick = f; z.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
  }
  function cutter(svg, el, done) {
    let x0 = 0, off = 0, drag = false, fin = false; const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return p; };
    const put = (x, y = 0) => { off = x; el.setAttribute('transform', `translate(${x} ${y})`); };
    const finish = () => { if (fin) return; fin = true; el.classList.add('set'); const s = off, t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 420); put(s + (6 - s) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); else { svg.classList.add('joined'); el.querySelector('text').textContent = ''; done && done(); } })(t0); };
    el.addEventListener('pointerdown', e => { if (fin) return; drag = true; x0 = at(e).x - off; el.setPointerCapture(e.pointerId); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (drag) { const x = Math.max(-.4, Math.min(6.3, at(e).x - x0)); put(x); if (x > 5.1) { drag = false; finish(); } } });
    el.addEventListener('pointerup', () => { if (!drag) return; drag = false; if (off < .3) finish(); else if (!fin) { put(0); } });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } });
  }
  return { mount };
})();
