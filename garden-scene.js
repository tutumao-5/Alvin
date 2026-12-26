// 花园场景：正交投影，一米一格。孩子写的数字直接决定摆多少件材料。
const Scene = (() => {
  const TH = 24 * Math.PI / 180, EL = 52 * Math.PI / 180, C = Math.cos(TH), S = Math.sin(TH), SE = Math.sin(EL), CE = Math.cos(EL);
  const TASKS = window.GARDEN_TASKS.tasks, META = window.GARDEN_SPRITES, ART = window.GARDEN_ART;
  const POLY = Object.fromEntries(TASKS.map(t => [t.id, t.poly]));
  const V = (x, y, z = 0) => [x * C - y * S, (x * S + y * C) * SE - z * CE];
  const back = (vx, vy) => { const q = vy / SE; return [vx * C + q * S, q * C - vx * S]; };
  const depth = (x, y) => x * S + y * C;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - (1 - t) ** 3;
  const bounce = t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };
  const rand = seed => () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;

  // ---------- 图片 ----------
  const imgs = {};
  let theme = 'farm';
  const src = (set, n) => ART ? ART[set][n] : `assets/garden/${set}/${n}.webp`;
  function load(set) {
    if (!imgs[set]) imgs[set] = {};
    return Promise.all(Object.keys(META[set]).map(n => imgs[set][n] ? 0 : new Promise(ok => {
      const im = new Image(); im.onload = im.onerror = ok; im.src = src(set, n); imgs[set][n] = im;
    })));
  }
  const spr = n => { const set = META[theme][n] ? theme : META.alvin[n] ? 'alvin' : 'farm'; return { im: imgs[set] && imgs[set][n], m: META[set][n] }; };

  // ---------- 相机 ----------
  const cv = document.getElementById('stage'), g = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, D = 1, inset = { l: 0, r: 0, t: 64, b: 0 };
  const cam = { x: 4, y: 4.6, k: 60 }, aim = { x: 4, y: 4.6, k: 60 };
  let focus = null;
  const BG = { x0: -11.15, y0: -5.2, x1: 18.85, y1: 14.8 };
  function resize() { W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; frameTo(focus, true); }
  function rectOf(poly, pad, up = 0) { const p = poly.map(q => V(...q)); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs) - pad, Math.min(...ys) - pad - up, Math.max(...xs) + pad, Math.max(...ys) + pad]; }
  function frameTo(id, snap) {
    focus = id;
    const r = !id || id === 'fence' || id === 'sea' ? rectOf(id === 'fence' ? [...POLY.fence, [4, 9.8]] : POLY.fence, id ? .8 : .7, id ? .5 : 1.2) : rectOf(POLY[id], { path: 1.6, pavilion: 1.5 }[id] || 1.35, id === 'pavilion' ? 1.6 : .9);
    const aw = Math.max(200, W - inset.l - inset.r), ah = Math.max(200, H - inset.t - inset.b);
    let k = Math.min(aw / (r[2] - r[0]), ah / (r[3] - r[1]));
    k = clamp(k, Math.max(W / (BG.x1 - BG.x0), H / (BG.y1 - BG.y0)), 150);
    aim.k = k;
    aim.x = clamp((r[0] + r[2]) / 2 - (inset.l - inset.r) / 2 / k, BG.x0 + W / 2 / k, BG.x1 - W / 2 / k);
    aim.y = clamp((r[1] + r[3]) / 2 - (inset.t - inset.b) / 2 / k, BG.y0 + H / 2 / k, BG.y1 - H / 2 / k);
    if (snap) Object.assign(cam, aim);
  }
  const toScreen = (x, y, z = 0) => { const v = V(x, y, z); return [(v[0] - cam.x) * cam.k + W / 2, (v[1] - cam.y) * cam.k + H / 2]; };
  const toGround = (px, py) => back((px - W / 2) / cam.k + cam.x, (py - H / 2) / cam.k + cam.y);

  // ---------- 几何：把区域切成一格格 ----------
  function clipPoly(p, inside, cross) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = inside(a), ib = inside(b); if (ia) o.push(a); if (ia !== ib) o.push(cross(a, b)); } return o; }
  function clipBox(p, x0, y0, x1, y1) {
    const cx = X => (a, b) => [X, a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0])], cy = Y => (a, b) => [a[0] + (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]), Y];
    p = clipPoly(p, q => q[0] >= x0, cx(x0)); if (p.length) p = clipPoly(p, q => q[0] <= x1, cx(x1)); if (p.length) p = clipPoly(p, q => q[1] >= y0, cy(y0)); if (p.length) p = clipPoly(p, q => q[1] <= y1, cy(y1)); return p;
  }
  const areaOf = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const inPoly = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  function cells(poly, d, order) {
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), out = [];
    for (let y = Math.min(...ys); y < Math.max(...ys) - 1e-6; y += d) for (let x = Math.min(...xs); x < Math.max(...xs) - 1e-6; x += d) { const p = clipBox(poly, x, y, x + d, y + d); if (p.length > 2 && areaOf(p) > 1e-4) out.push({ p, a: areaOf(p), x: x + d / 2, y: y + d / 2 }); }
    return out.sort(order);
  }
  const BRICKS = []; for (const j of [2, 1, 3, 0, 4]) for (let i = 0; i < 30; i++) { const x = i * .2, y = 4 + j * .2; BRICKS.push({ p: [[x, y], [x + .2, y], [x + .2, y + .2], [x, y + .2]], a: 1, x: x + .1, y: y + .1 }); }
  const TURF = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const q = (u, v) => [3 - .75 * v + u, v]; TURF.push({ p: [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], a: 1, x: 3 - .75 * (j + .5) + i + .5, y: j + .5 }); }
  const TILES = cells(POLY.pond, .5, (a, b) => a.y - b.y || a.x - b.x);
  const PLANKS = [...cells([[6, 4], [9, 4], [9, 8], [6, 8]], .5, (a, b) => a.x - b.x || a.y - b.y), ...cells([[9, 4], [11, 6], [9, 8]], .5, (a, b) => a.x - b.x || a.y - b.y)];
  const SEGS = []; // 38 米，每件半米，从门边开始绕一圈回到门边
  for (let y = 5.5; y < 8; y += .5) SEGS.push(['y', 0, y]);
  for (let x = 0; x < 12; x += .5) SEGS.push(['x', x, 8]);
  for (let y = 8; y > 0; y -= .5) SEGS.push(['y', 12, y - .5]);
  for (let x = 12; x > 0; x -= .5) SEGS.push(['x', x - .5, 0]);
  for (let y = 0; y < 3.5; y += .5) SEGS.push(['y', 0, y]);
  const GATESEG = [0, .5, 1, 1.5].map(d => ['y', 0, 3.5 + d]);
  function spread(poly, n, seed, gap, ok = () => true) { // 近似均匀撒点，正好 n 个
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    for (let d = gap; d > .05; d *= .97) {
      const r = rand(seed), o = []; let row = 0;
      for (let y = Math.min(...ys) + d * .55; y < Math.max(...ys); y += d * .86, row++) for (let x = Math.min(...xs) + (row % 2) * d / 2; x < Math.max(...xs); x += d) {
        const px = x + (r() - .5) * d * .34, py = y + (r() - .5) * d * .3; if (inPoly(poly, px, py) && ok(px, py)) o.push([px, py]);
      }
      if (o.length >= n) { while (o.length > n) o.splice(Math.floor(r() * o.length), 1); return o; }
    }
    return [];
  }
  const shrink = (poly, k) => { const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]); return poly.map(p => [lerp(p[0], c[0], k), lerp(p[1], c[1], k)]); };
  const PLANTS = spread(shrink(POLY.flowerbed, .11), 90, 5, .5).sort((a, b) => (a[0] - a[1] * .2) - (b[0] - b[1] * .2));
  const used = ['path', 'lawn', 'flowerbed', 'pond', 'pavilion'].map(k => POLY[k]);
  const near = (p, x, y, m) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(o => inPoly(p, x + o[0], y + o[1]));
  const SEA = spread(POLY.sea, 31 * 6, 11, .7, (x, y) => x > .25 && x < 11.8 && y > .2 && y < 7.85 && !used.some(p => near(p, x, y, .16)));
  const SEAPATH = spread(POLY.path, 36, 8, .6), SEAMORE = [...spread(POLY.lawn, 90, 9, .7), ...spread(POLY.pavilion, 60, 3, .7), ...spread(POLY.pond, 36, 4, .7)];
  const PILE = { // 多出来的材料堆在哪
    fence: [[3.6, 9.1], [4.7, 9.2], [5.8, 9.1], [6.9, 9.2], [4.1, 9.9], [5.2, 10], [6.3, 9.9], [7.9, 9.1], [7.4, 9.9], [8.9, 9.2]],
    path: [[4.6, 5.5], [5.1, 5.6], [4.8, 6], [5.4, 6.1], [4.5, 6.4], [5, 6.6], [5.5, 6.7], [4.7, 7], [5.2, 7.2], [5.6, 7.5]],
    lawn: [[1.0, .5], [.6, 1.5], [1.5, 1.0], [.3, 2.4], [.2, .3], [2.0, .25], [10.4, .5], [11.2, .9], [10.6, 1.4], [11.4, 1.9]],
    flowerbed: [[10.5, .4], [11.4, .7], [10.7, 1.2], [11.5, 1.6], [11.1, 2.3], [11.6, 3.0], [9.9, -.7], [11, -.6], [12.8, 1.2], [12.9, 2.2]],
    pond: [[4.7, 5.6], [5.3, 5.9], [4.8, 6.4], [5.4, 6.7], [4.9, 7.2], [5.5, 7.5]],
    pavilion: [[11.2, 4.5], [11.5, 7.2], [10.8, 7.7], [11.6, 5.2], [4.9, 6.2], [5, 7]],
    sea: []
  };
  const STEP = { fence: 6, path: 12, lawn: 1, flowerbed: 10, pond: 1, pavilion: 1 };
  const RUIN = [['fence_broken', .2, 8], ['fence_down', 2.2, 8.15], ['fence_broken', 5, 8], ['fence_down', 7.4, 8.1], ['fence_broken', 10, 8], ['fence_down', 12.1, 7], ['fence_broken', 12, 5], ['fence_down', 12.1, 2.4], ['fence_broken', 10.2, 0], ['fence_down', 7.6, -.1], ['fence_broken', 5, 0], ['fence_down', 1.6, -.1], ['fence_broken', -.1, 1.4], ['fence_down', -.3, 6.4]];
  const STAND = { fence: [1.9, 9.1], path: [4.9, 7.3], lawn: [1, 1.3], flowerbed: [11.1, 2.2], pond: [5, 6.7], pavilion: [5.1, 6.9], sea: [5.1, 6.6], home: [-1.2, 6.1] };

  // ---------- 各处状态 ----------
  const st = Object.fromEntries(TASKS.map(t => [t.id, { n: null, ok: false, style: 0, t0: -1e9, dur: 0, fin: -1e9, deco: null }]));
  let renew = 0, renewAim = 0, sign = null, night = 0, showDecoFor = null, highlight = null;
  const now = () => performance.now() / 1000;
  const total = { fence: 38, path: 150, lawn: 24, flowerbed: 90, pond: 9, pavilion: 16, sea: 31 };
  function set(id, o) { Object.assign(st[id], o); }
  function build(id, n, ok) { // 按这个数施工
    const s = st[id]; Object.assign(s, { n, ok, t0: now(), dur: clamp(1.6 + Math.sqrt(Math.min(n, total[id] * 2)) * .14, 1.7, 3.8), fin: 1e9 });
    return new Promise(done => { s.done = () => { s.fin = now(); s.done = null; done(); }; });
  }
  const skip = () => { for (const k in st) if (st[k].done) st[k].dur = Math.min(st[k].dur, now() - st[k].t0 + .3); };
  const prog = s => s.dur ? clamp((now() - s.t0) / s.dur, 0, 1) : 1;
  const count = id => { const s = st[id]; return s.n == null ? 0 : Math.round(s.n * Math.min(1, prog(s) * 1.04)); };

  // ---------- 画 ----------
  function draw(n, x, y, z = 0, o = {}) {
    const { im, m } = spr(n); if (!im || !im.naturalWidth || !m) return;
    const v = V(x, y, z), k = cam.k / m[4] * (o.s || 1), X = (v[0] - cam.x) * cam.k + W / 2, Y = (v[1] - cam.y) * cam.k + H / 2;
    if (X + m[0] * k < -300 || X - m[0] * k > W + 300) return;
    if (o.a != null) g.globalAlpha = clamp(o.a, 0, 1);
    if (o.r || o.sx || o.sy) { g.save(); g.translate(X, Y); if (o.r) g.rotate(o.r); g.scale(o.sx || 1, o.sy || 1); g.drawImage(im, -m[2] * k, -m[3] * k, m[0] * k, m[1] * k); g.restore(); }
    else g.drawImage(im, X - m[2] * k, Y - m[3] * k, m[0] * k, m[1] * k);
    if (o.a != null) g.globalAlpha = 1;
  }
  function trace(p, z, grow = 0) { p.forEach((q, i) => { const s = toScreen(q[0], q[1], z); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.closePath(); }
  const tick = {}; // 落地声与尘土
  function patch(id, sprite, list, full, z, origin = [0, 0]) { // 一格格铺出来
    const s = st[id], p = prog(s); let sum = 0; const use = [];
    for (const c of list) { if (sum + c.a * .5 > s.n) break; sum += c.a; use.push(c); }
    if (p >= 1 && s.n >= full) return draw(sprite, ...origin);
    const N = use.length, fall = .32 / Math.max(.5, s.dur), land = [], air = [];
    use.forEach((c, i) => { const q = (p - i / N * (1 - fall)) / fall; if (q >= 1) land.push(c); else if (q > 0) air.push([c, q]); });
    if (land.length) { g.save(); g.beginPath(); land.forEach(c => trace(c.p, z)); g.clip(); draw(sprite, ...origin); g.restore(); }
    for (const [c, q] of air) { const up = (1 - bounce(q)) * .9; g.save(); g.globalAlpha = Math.min(1, q * 3); g.beginPath(); trace(c.p, z + up); g.clip(); draw(sprite, ...origin, up); g.restore(); g.globalAlpha = 1; }
    thud(id, land.length, land[land.length - 1]);
  }
  function thud(id, n, c) { if (prog(st[id]) >= 1) return void (tick[id] = 0); if (n !== (tick[id] || 0)) { tick[id] = n; if (c && n % Math.ceil(n / 60 + 1) === 0) puff(c.x, c.y); Scene.onTick && Scene.onTick(id, n); } }
  function ups(id, list, z0) { // 一件件落下的立体部件
    const s = st[id], p = prog(s), N = list.length, fall = .34 / Math.max(.5, s.dur); let landed = 0, last;
    list.forEach((e, i) => { const q = p >= 1 ? 1 : (p - i / N * (1 - fall)) / fall; if (q <= 0) return; if (q >= 1) { landed++; last = e; } push(e.x, e.y, () => draw(e.n, e.x, e.y, (1 - bounce(Math.min(1, q))) * 1.1, { a: q < 1 ? q * 3 : null, ...(e.o || {}) }), e.d || 0); });
    if (p < 1) thud(id, landed, last);
  }
  let layer = [];
  const push = (x, y, f, d = 0) => layer.push([depth(x, y) + d, f]);
  function extras(id, sprite) {
    const s = st[id], extra = s.n - total[id]; if (!(extra > 0) || !PILE[id].length) return;
    const p = prog(s); if (p < .82) return; const n = Math.min(PILE[id].length, Math.max(1, Math.round(extra / STEP[id])));
    for (let i = 0; i < n; i++) { const [x, y] = PILE[id][i], q = p >= 1 ? 1 : clamp((p - .82) / .18 * n - i * .8, 0, 1); if (q > 0) push(x, y, () => draw(sprite, x, y, (1 - bounce(q)) * 1.2, { a: q * 3 })); }
  }
  const drawers = {
    path(s) { if (s.n == null || s.n < 150 || prog(s) < 1) draw('mud', 0, 4); if (s.n != null) { patch('path', 'path' + s.style, BRICKS, 150, .05, [0, 4]); extras('path', 'pile_path'); } },
    lawn(s) { if (s.n == null || s.n < 24 || prog(s) < 1) draw('lawn_dry', 0, 0); if (s.n != null) { patch('lawn', 'lawn' + s.style, TURF, 24, .08); extras('lawn', 'pile_lawn'); } },
    flowerbed(s) {
      if (s.n == null) return draw('bed_weed', 0, 0); draw('bed_soil', 0, 0);
      if (s.n < 90 && s.n > 0) { /* 空着的地方就是没种上 */ }
      const sway = i => Math.sin(now() * 1.6 + i) * .035;
      ups('flowerbed', PLANTS.slice(0, Math.min(90, s.n)).map(([x, y], i) => ({ n: `plant${s.style}${i % 3}`, x, y, o: { r: sway(i) } }))); extras('flowerbed', 'pile_bed');
    },
    pond(s) {
      if (s.n == null) return draw('pond_dry', 0, 0);
      const w = s.ok ? clamp((now() - s.fin) / 1.6, 0, 1) : 0; if (w < 1) { draw('pond_dry', 0, 0); patch('pond', 'pond_tile', TILES, 9, -.33); }
      if (w > 0) { draw('pond' + s.style, 0, 0, 0, { a: ease(w) }); if (w >= 1) swim(s); }
      const over = Math.min(6, s.n - 9); if (over > 0 && prog(s) > .8) { const q = clamp((prog(s) - .8) / .2, 0, 1); SPILL.slice(0, Math.round(Math.min(3, over) * 4 * q)).forEach(([x, y]) => draw('patch_pond', x, y)); if (over > 3) { const keep = s.n; s.n -= 3; extras('pond', 'pile_pond'); s.n = keep; } }
    },
    pavilion(s) {
      if (s.n == null) return draw('deck_ruin', 0, 0); draw('deck_mud', 0, 0); patch('pavilion', 'deck', PLANKS, 16, .15); extras('pavilion', 'pile_deck');
      const lean = !s.ok && s.n >= 9 && s.n < 16, t = clamp((now() - s.fin) / 1, 0, 1);
      if ((s.ok || lean) && t > 0) push(7.7, 6, () => draw('pav' + s.style, 7.7, 6, (1 - bounce(t)) * 2.4, { a: t * 3, r: lean ? .13 + Math.sin(now() * 5) * .012 : 0 }), .5);
    },
    sea(s) {
      if (s.n == null) return; const a = clamp(prog(s) * 1.3, 0, 1) * Math.min(1, s.n / 31); if (s.ok) draw('sea_ground', 0, 0, 0, { a });
    },
    fence(s) {
      if (s.n == null) { RUIN.forEach(([n, x, y]) => push(x, y, () => draw(n, x, y))); push(0, 4.5, () => draw('gate_broken', 0, 3.6)); return; }
      const shut = s.n === 40, seg = SEGS.slice(0, Math.round(Math.min(38, s.n) * 2)).concat(shut ? GATESEG : []);
      ups('fence', seg.map(([d, x, y]) => ({ n: `fence${s.style}${d}`, x, y, d: d === 'x' ? .1 : .23 }))); extras('fence', 'pile_fence');
      const p = prog(s) * Math.min(1, s.n / 38), at = [[0, 5.5, 0], [0, 8, 2.5], [12, 8, 14.5], [12, 0, 22.5], [0, 0, 34.5], [0, 3.5, 38]];
      at.forEach(([x, y, m]) => { if (s.n >= m && p * 38 >= m - .01) push(x, y, () => draw('post', x, y), .02); });
      if (!shut) push(0, 5.4, () => draw(s.ok ? 'gate' : 'gate_broken', 0, s.ok ? 3.5 : 3.6, s.ok && now() - s.fin < .6 ? (1 - bounce(clamp((now() - s.fin) / .6, 0, 1))) * 1.5 : 0));
    }
  };
  const SPILL = [[0, 5], [.5, 5], [0, 5.5], [0, 6], [.3, 5.5], [0, 6.5], [3.5, 5], [3.1, 5], [3.5, 5.5], [3.7, 6], [3.6, 6.5], [3.8, 7]];
  function swim() { const t = now(); [[2.1, 7.0, 1.0, .5, .55, 0], [1.9, 6.4, .7, .45, -.42, 2]].forEach(([cx, cy, rx, ry, sp, ph], i) => { const a = t * sp + ph, vx = -Math.sin(a) * sp; draw(vx > 0 ? 'koi0' : 'koi1', cx + rx * Math.cos(a), cy + ry * Math.sin(a), -.12, { r: Math.sin(t * 6 + i) * .06 }); }); }

  // ---------- 艾文 ----------
  const al = { x: -1.2, y: 6.1, way: [], face: 1, mood: 'idle', hop: 0 };
  function go(id) { const p = STAND[id] || STAND.home; al.mood = 'idle'; al.way = [p]; return new Promise(ok => { al.done = ok; }); }
  function place(id) { const p = STAND[id] || STAND.home; al.x = p[0]; al.y = p[1]; al.way = []; }
  function mood(m) { al.mood = m; al.hop = now(); }
  function stepAlvin(dt) {
    if (!al.way.length) return; const [tx, ty] = al.way[0], dx = tx - al.x, dy = ty - al.y, d = Math.hypot(dx, dy), v = Math.max(3.4, d * 1.1) * dt;
    al.face = dx * C - dy * S >= 0 ? 1 : -1; if (d <= v) { al.x = tx; al.y = ty; al.way.shift(); if (!al.way.length && al.done) { const f = al.done; al.done = null; f(); } } else { al.x += dx / d * v; al.y += dy / d * v; }
  }
  function drawAlvin() {
    const walk = al.way.length, t = now(), busy = TASKS.some(q => st[q.id].done), s = 1.02;
    const v = toScreen(al.x, al.y); g.fillStyle = 'rgba(60,45,20,.26)'; g.beginPath(); g.ellipse(v[0] + cam.k * .1, v[1] - cam.k * .02, cam.k * .42, cam.k * .17, 0, 0, 7); g.fill();
    if (walk || busy) { const f = Math.floor(t * (busy && !walk ? 16 : 13)) % 12 + 1; draw('w' + (f + (al.face > 0 ? 0 : 12)), al.x, al.y, busy && !walk ? Math.abs(Math.sin(t * 9)) * .12 : 0, { s }); }
    else if (al.mood === 'happy') draw('happy', al.x, al.y, Math.max(0, Math.sin((t - al.hop) * 7)) * .28 * Math.max(0, 1 - (t - al.hop) / 2.4), { s: s * .98 });
    else if (al.mood === 'puzzle') draw('puzzle', al.x, al.y, 0, { s: s * .98, r: Math.sin(t * 2) * .03 });
    else draw('w25', al.x, al.y, Math.sin(t * 2.2) * .012, { s });
  }

  // ---------- 粒子 ----------
  let parts = [];
  function puff(x, y) { for (let i = 0; i < 3; i++) parts.push({ x, y, z: .05, vx: (Math.random() - .5) * 1.2, vy: (Math.random() - .5) * 1.2, vz: .5 + Math.random() * .5, r: .07 + Math.random() * .09, c: '235,214,170', life: .5, t: 0, soft: 1 }); }
  const PARTY = ['#ffb515', '#ff866b', '#64ffcc', '#ffffff', '#f4476b', '#54c4ea'];
  function party(x, y, n = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3.4; parts.push({ x, y, z: .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 3 + Math.random() * 4, r: .05 + Math.random() * .06, c: PARTY[i % 6], life: 1.5 + Math.random(), t: 0, spin: Math.random() * 9 }); } }
  function drawParts(dt) {
    parts = parts.filter(p => (p.t += dt) < p.life);
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!p.soft) { p.vz -= 9 * dt; if (p.z < 0) { p.z = 0; p.vx = p.vy = p.vz = 0; } } const q = toScreen(p.x, p.y, p.z), a = 1 - p.t / p.life;
      if (p.soft) { g.fillStyle = `rgba(${p.c},${a * .6})`; g.beginPath(); g.arc(q[0], q[1], p.r * cam.k * (1 + p.t * 2), 0, 7); g.fill(); }
      else { g.save(); g.globalAlpha = Math.min(1, a * 3); g.translate(q[0], q[1]); g.rotate(p.spin + p.t * 6); g.fillStyle = p.c; const r = p.r * cam.k; g.fillRect(-r, -r * .55 * Math.abs(Math.cos(p.t * 9 + p.spin)), r * 2, r * 1.1 * Math.abs(Math.cos(p.t * 9 + p.spin)) + 1); g.restore(); }
    }
  }
  function butterfly(i, t) {
    const a = t * .35 + i * 2.1, x = 6 + 5.2 * Math.sin(a * 1.1 + i), y = 4 + 3.4 * Math.cos(a * .9 + i * 1.7), z = 1 + .35 * Math.sin(t * 2.3 + i), q = toScreen(x, y, z), f = Math.abs(Math.sin(t * 11 + i)), k = cam.k * .15;
    g.save(); g.translate(q[0], q[1]); g.rotate(Math.sin(a) * .5); g.fillStyle = ['#ffb515', '#ff9bd2', '#ffffff', '#8ed0ff'][i % 4]; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * k * .55 * f, -k * .25, k * .6 * f + .5, k * .55, s * .5, 0, 7); g.ellipse(s * k * .42 * f, k * .35, k * .42 * f + .5, k * .38, -s * .4, 0, 7); g.fill(); } g.fillStyle = '#5a3a22'; g.fillRect(-1, -k * .5, 2, k); g.restore();
  }

  // ---------- 主循环 ----------
  let last = 0, running = false, beat = 0;
  function frame(ts) {
    if (!running) return; requestAnimationFrame(frame);
    const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts;
    const e = 1 - Math.exp(-dt * 5.5); cam.x = lerp(cam.x, aim.x, e); cam.y = lerp(cam.y, aim.y, e); cam.k = lerp(cam.k, aim.k, e); renew = lerp(renew, renewAim, 1 - Math.exp(-dt * 1.6));
    stepAlvin(dt); for (const k in st) if (st[k].done && now() - st[k].t0 >= st[k].dur) st[k].done();
    g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'high'; layer = [];
    const bg = (n, a) => { const { im } = spr(n); if (!im || !im.naturalWidth) return; g.globalAlpha = a; g.drawImage(im, (BG.x0 - cam.x) * cam.k + W / 2, (BG.y0 - cam.y) * cam.k + H / 2, 30 * cam.k, 20 * cam.k); g.globalAlpha = 1; };
    if (renew < .995) bg('bg_ruin', 1); else g.clearRect(0, 0, W, H); if (renew > .005) bg('bg_new', Math.min(1, renew));
    for (const id of ['sea', 'lawn', 'flowerbed', 'path', 'pond', 'pavilion', 'fence']) drawers[id](st[id]);
    const s7 = st.sea; if (s7.n != null) { const ext = Math.max(0, s7.n - 31), list = SEA.slice(0, Math.round(Math.min(31, s7.n) * 6)).concat(SEAPATH.slice(0, Math.round(Math.min(6, ext) * 6)), ext > 6 ? SEAMORE.slice(0, Math.round((ext - 6) * 3)) : []); ups('sea', list.map(([x, y], i) => ({ n: 'sea' + i % 6, x, y, o: { r: Math.sin(now() * 1.4 + i) * .03 } }))); }
    if (highlight) { const z = 0, a = .55 + .35 * Math.sin(now() * 4); g.save(); g.lineJoin = 'round'; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = Math.max(3, cam.k * .07); g.setLineDash([cam.k * .22, cam.k * .16]); g.lineDashOffset = -now() * 22; g.beginPath(); trace(POLY[highlight], z); g.stroke(); g.restore(); }
    for (const t of TASKS) { const d = st[t.id].deco; if (d) push(d[0], d[1], () => draw('deco' + t.no, d[0], d[1], showDecoFor === t.id ? .12 + .08 * Math.sin(now() * 5) : 0)); }
    if (sign) push(sign.x, sign.y, () => { draw('sign' + sign.style, sign.x, sign.y, 0, { s: .95 }); const q = toScreen(sign.x, sign.y, [.97, .97, .8][sign.style]); g.fillStyle = sign.style === 1 ? '#fff4d8' : '#4a2a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = [...sign.name].length || 1; g.font = `900 ${Math.min(cam.k * .42, cam.k * 1.95 / L)}px "Alvin Round","PingFang SC",sans-serif`; g.fillText(sign.name, q[0], q[1]); });
    push(al.x, al.y, drawAlvin, .05);
    layer.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
    if (night > .01) glow();
    if (renew > .25) for (let i = 0; i < Math.round(renew * 7); i++) butterfly(i, now());
    drawParts(dt); Scene.onFrame && Scene.onFrame();
  }
  function glow() { g.save(); g.globalCompositeOperation = 'lighter'; const pts = [[0, 0], [4, 0], [8, 0], [12, 0], [12, 4], [12, 8], [8, 8], [4, 8], [0, 8], [7.7, 6]]; pts.forEach(([x, y], i) => { const q = toScreen(x, y, i === 9 ? 1.2 : .8), r = cam.k * (i === 9 ? 2.4 : 1.1), a = night * (.34 + .08 * Math.sin(now() * 2 + i)), c = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); c.addColorStop(0, `rgba(255,206,110,${a})`); c.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = c; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); }); g.restore(); }

  // ---------- 样式缩略图 ----------
  function thumb(canvas, id, opt) {
    const w = canvas.width = 264, h = canvas.height = 172, c = canvas.getContext('2d');
    const put = (n, x, y, k, z = 0) => { const { im, m } = spr(n); if (!im || !im.naturalWidth) return; const v = V(x, y, z), q = k / m[4]; c.drawImage(im, w / 2 + v[0] * k - m[2] * q, h * .62 + v[1] * k - m[3] * q, m[0] * q, m[1] * q); };
    if (id === 'fence') { for (let i = -3; i < 3; i++) put(`fence${opt}x`, i * .5, 0, 92); put('post', 1.5, 0, 92); put('post', -1.5, 0, 92); }
    else if (id === 'path') put('path' + opt, -3, -.5, 108);
    else if (id === 'lawn') put('lawn' + opt, -4.5, -2, 78);
    else if (id === 'flowerbed') { const r = rand(4), l = Array.from({ length: 22 }, () => [(r() - .5) * 2.2, (r() - .5) * 1.1]).sort((a, b) => depth(...a) - depth(...b)); l.forEach(([x, y], i) => put(`plant${opt}${i % 3}`, x, y + .25, 124)); }
    else if (id === 'pond') put('pond' + opt, -2, -6.4, 47);
    else if (id === 'pavilion') put('pav' + opt, 0, .8, 58);
    else put('sign' + opt, 0, .4, 88);
  }
  addEventListener('resize', resize);
  return {
    TASKS, load, setTheme: t => load(t).then(() => { theme = t; }), get theme() { return theme; }, start() { resize(); if (!running) { running = true; requestAnimationFrame(frame); } }, stop() { running = false; },
    set, st, build, skip, count, prog, frameTo, setInset(o) { inset = { ...inset, ...o }; frameTo(focus); }, toScreen, toGround, go, place, mood, al, party, thumb, src, spr, V, POLY, inPoly, resize,
    setRenew(v, snap) { renewAim = v; if (snap) renew = v; }, setNight(v) { night = v; }, setSign(s) { sign = s; }, setHighlight(id) { highlight = id; }, setDecoFocus(id) { showDecoFor = id; }, cam
  };
})();
