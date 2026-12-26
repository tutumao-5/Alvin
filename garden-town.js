// 小镇地图。开局只有测量花园亮着，修好以后变样；还没做好的地方显示未开放。
const Town = (() => {
  const W0 = 1920, H0 = 1488;
  const ZONES = [
    { id: 'garden', name: '测量花园', at: [430, 560], r: [330, 235], pin: [430, 440] },
    { id: 'puzzle', name: '拼图工坊', at: [1520, 900], r: [330, 290], pin: [1500, 770], site: [1537, 938, 210, 140] },
    { id: 'tiling', name: '密铺设计室', at: [390, 930], r: [270, 220], pin: [390, 900], site: [400, 978, 210, 130] },
    { id: 'farm', name: '农田测算站', at: [1500, 510], r: [290, 270], pin: [1500, 520], site: [1510, 590, 270, 150] },
    { id: 'sky', name: '探索天文台', at: [960, 290], r: [260, 250], pin: [960, 300], site: [960, 345, 190, 108] },
    { id: 'bay', name: '沙滩海湾', at: [960, 1200], r: [390, 230], pin: [960, 1180], site: [964, 1221, 250, 130] }
  ];
  const HOME = { at: [960, 700], r: [430, 330] };
  const root = document.createElement('section'); root.id = 'town'; root.innerHTML = '<canvas aria-label="小镇地图"></canvas><div class="tp"></div><div class="ta"><p></p><img alt="艾文"></div>'; document.body.insertBefore(root, document.getElementById('bar'));
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), off = document.createElement('canvas'), o = off.getContext('2d');
  let on = false, k = 1, ox = 0, oy = 0, amt = {}, last = 0;
  const G = () => window.Garden, st = () => G().state;
  const ready = { garden: () => true, puzzle: () => !!window.Workshop && G().fixedCount() === 7 };
  const open = z => ready[z.id] ? ready[z.id]() : false;
  const done = z => z.id === 'garden' ? G().fixedCount() / 7 : z.id === 'puzzle' ? (window.Workshop && open(z) ? .55 + .45 * Workshop.progress() : 0) : 0;
  function size() { const D = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * D; cv.height = innerHeight * D; g.setTransform(D, 0, 0, D, 0, 0); k = Math.min(innerWidth / 1790, (innerHeight - 58) / 1330); ox = innerWidth / 2 - 960 * k; oy = 58 + (innerHeight - 58) / 2 - 775 * k; off.width = 960; off.height = 744; place(); }
  function place() { root.querySelectorAll('.tpin').forEach(b => { const z = ZONES.find(z => z.id === b.dataset.z); b.style.transform = `translate(${ox + z.pin[0] * k}px,${oy + z.pin[1] * k}px)`; }); const a = root.querySelector('.ta'); a.style.transform = `translate(${ox + 700 * k}px,${oy + 1000 * k}px)`; a.style.setProperty('--h', Math.max(96, 190 * k) + 'px'); }
  function mask() { // 已经修好的地方才露出新样子
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, 960, 744); let any = 0;
    const spot = (z, a) => { if (a <= .01) return; any = 1; o.save(); o.translate(z.at[0] / 2, z.at[1] / 2); o.scale(z.r[0] / 2, z.r[1] / 2); const c = o.createRadialGradient(0, 0, .55, 0, 0, 1.12); c.addColorStop(0, `rgba(0,0,0,${a})`); c.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = c; o.beginPath(); o.arc(0, 0, 1.15, 0, 7); o.fill(); o.restore(); };
    ZONES.forEach(z => spot(z, amt[z.id] || 0)); spot(HOME, amt.home || 0); if (!any) return false;
    o.globalCompositeOperation = 'destination-out'; ZONES.forEach(z => { const a = 1 - (amt[z.id] || 0); if (!z.site || a < .01) return; o.save(); o.translate(z.site[0] / 2, z.site[1] / 2); o.scale(z.site[2] / 2, z.site[3] / 2); const c = o.createRadialGradient(0, 0, .82, 0, 0, 1.08); c.addColorStop(0, `rgba(0,0,0,${a})`); c.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = c; o.beginPath(); o.arc(0, 0, 1.1, 0, 7); o.fill(); o.restore(); }); // 没开放的地方保持原样
    o.globalCompositeOperation = 'source-in'; const { im } = Scene.spr('town_new'); if (im && im.naturalWidth) o.drawImage(im, 0, 0, 960, 744); return true;
  }
  function frame(ts) {
    if (!on) return; requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last) / 1000 || .016), t = ts / 1000; last = ts;
    for (const z of ZONES) { const a = amt[z.id] || 0, b = done(z); amt[z.id] = a + (b - a) * (1 - Math.exp(-dt * 1.5)); } amt.home = (amt.home || 0) + ((G().fixedCount() === 7 && amt.garden > .8 ? 1 : amt.home || 0) - (amt.home || 0)) * (1 - Math.exp(-dt * .9));
    g.clearRect(0, 0, innerWidth, innerHeight); g.imageSmoothingQuality = 'high'; const { im } = Scene.spr('town_ruin'); g.fillStyle = 'rgba(30,50,45,.16)'; g.beginPath(); g.ellipse(ox + 960 * k, oy + 1330 * k, 760 * k, 120 * k, 0, 0, 7); g.fill();
    if (im && im.naturalWidth) g.drawImage(im, ox, oy, W0 * k, H0 * k); if (mask()) g.drawImage(off, ox, oy, W0 * k, H0 * k);
    const z0 = ZONES[0]; if (amt.garden < .98) { const p = .5 + .5 * Math.sin(t * 2.4), c = g.createRadialGradient(ox + z0.at[0] * k, oy + z0.at[1] * k, 40 * k, ox + z0.at[0] * k, oy + z0.at[1] * k, 330 * k); c.addColorStop(0, `rgba(255,226,130,${.3 + p * .18})`); c.addColorStop(1, 'rgba(255,226,130,0)'); g.fillStyle = c; g.fillRect(ox + (z0.at[0] - 340) * k, oy + (z0.at[1] - 340) * k, 680 * k, 680 * k); }
    for (const z of ZONES) if (!open(z)) for (let i = 0; i < 7; i++) { const x = ox + (z.at[0] + Math.sin(t * .22 + i * 2.1) * z.r[0] * .42 + (i - 3) * z.r[0] * .24) * k, y = oy + (z.at[1] + 30 + Math.cos(t * .3 + i * 1.7) * z.r[1] * .28) * k, r = z.r[0] * (.42 + .07 * (i % 3)) * k, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(236,240,234,.34)'); c.addColorStop(1, 'rgba(236,240,234,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  function pins() {
    root.querySelector('.tp').innerHTML = ZONES.map(z => { const op = open(z), n = G().fixedCount(), sub = z.id === 'garden' ? (n === 7 ? '随时能进' : n ? `修好 ${n} / 7` : '等你来修') : z.id === 'puzzle' && op ? (Workshop.progress() >= 1 ? '随时能进' : '新开放') : '未开放'; return `<button class="tpin ${op ? 'on' : ''}" data-z="${z.id}"><b>${z.name}</b><em>${sub}</em></button>`; }).join('');
    root.querySelectorAll('.tpin').forEach(b => b.onclick = () => { G().snd.tap(); const z = ZONES.find(z => z.id === b.dataset.z); if (!open(z)) return G().toast(z.id === 'puzzle' && window.Workshop ? '花园全部修好，这里就开放' : `${z.name}还没开放`); enter(z); }); place();
  }
  function speech() { const n = G().fixedCount(), a = root.querySelector('.ta'); a.querySelector('img').src = Scene.src('alvin', n ? 'happy' : 'alvin'); a.querySelector('p').textContent = !n ? window.GARDEN_TASKS.intro : n < 7 ? `花园还差 ${7 - n} 处，我们接着修吧！` : window.Workshop && Workshop.progress() < 1 ? '花园修好了，小镇亮起来一角！拼图工坊也开门啦。' : window.Workshop ? '花园和工坊都修好啦，随时能进去看看。' : '花园修好了，随时能进去看看。'; }
  function enter(z) {
    root.style.setProperty('--zx', ox + z.at[0] * k + 'px'); root.style.setProperty('--zy', oy + z.at[1] * k + 'px'); root.classList.add('zoom');
    setTimeout(() => { hide(); if (z.id === 'puzzle') return Workshop.open(); const s = st(); s.place = 'garden'; s.met = true; G().save(); Scene.start(); G().bar(); G().pins(); s.open ? G().open(s.open, true) : G().nudge(); }, 420);
  }
  function hide() { on = false; root.className = ''; document.body.classList.remove('intown'); }
  function show() { if (window.Workshop) Workshop.hide(); if (G().view) G().close(); const s = st(); s.place = 'town'; G().save(); on = true; Scene.stop(); document.body.classList.add('intown'); root.className = 'on'; amt = { ...s.seen }; s.seen = { ...Object.fromEntries(ZONES.map(z => [z.id, done(z)])), home: G().fixedCount() === 7 ? 1 : 0 }; G().save(); size(); pins(); speech(); G().bar(); requestAnimationFrame(frame); }
  addEventListener('resize', () => on && size());
  return {
    show, leave() { hide(); st().place = 'garden'; G().save(); Scene.start(); }, get on() { return on; },
    buttons: tea => on || tea ? '' : '<button data-a="town">小镇</button>',
    boot() { if (st().place === 'garden') return false; if (st().place === 'puzzle' && window.Workshop) Workshop.open(); else show(); return true; },
    fresh() { show(); }
  };
})();
window.Town = Town;
