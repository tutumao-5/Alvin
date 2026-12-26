// 测量花园：听想法 → 写初想 → 施工 → 求助与修改 → 合成 → 挑样式 → 小题
(() => {
  const T = window.GARDEN_TASKS, TASKS = T.tasks, BY = Object.fromEntries(TASKS.map(t => [t.id, t])), KEY = 'alvin-garden-v1';
  const NO = '①②③④⑤⑥⑦', $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const DECO0 = { fence: [.9, 3.2], path: [5.6, 5.45], lawn: [1.2, .9], flowerbed: [10.9, 1.1], pond: [4.6, 6.2], pavilion: [5.2, 7.2], sea: [11.4, 7.5] };

  // ---------- 记录：只追加，不改写 ----------
  const blank = () => ({ v: 1, theme: 'farm', met: false, open: null, sound: true, name: '艾文的花园', spots: Object.fromEntries(TASKS.map(t => [t.id, { stage: 'new', log: [], hints: 0, style: 0, deco: null, draft: {} }])) });
  let s = blank(), storeOK = true;
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) { s = { ...s, ...o, spots: { ...s.spots, ...o.spots } }; } } catch { /* 记录读不出来时从头开始 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { if (storeOK) toast('这台设备存不下记录，先别关掉页面'); storeOK = false; } };
  const rec = (id, type, data) => { s.spots[id].log.push({ type, at: Date.now(), ...data }); save(); };
  const first = id => s.spots[id].log.find(e => e.type === 'first');
  const builds = id => s.spots[id].log.filter(e => e.type === 'build');
  const fixed = id => ['test', 'done'].includes(s.spots[id].stage);
  const passed = id => s.spots[id].log.some(e => e.type === 'transfer' && e.ok);
  const locked = id => BY[id].requires.filter(r => !fixed(r));
  const fixedCount = () => TASKS.filter(t => fixed(t.id)).length;
  let teacher = false, busy = false, view = null; // view: 当前打开的地方

  // ---------- 声音 ----------
  let ac; const tone = (f, d = .12, type = 'sine', v = .12, at = 0, to) => { if (!s.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); } catch { /* 没有声音也能玩 */ } };
  const snd = { tap: () => tone(520, .07, 'triangle', .1), drop: i => tone(230 + (i % 9) * 24, .07, 'triangle', .07, 0, 150), merge: k => { tone(440 + k * 160, .16, 'triangle', .16, 0, 880 + k * 200); tone(880 + k * 220, .2, 'sine', .1, .07); }, good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .26, 'triangle', .13, i * .09)), oops: () => { tone(330, .18, 'sine', .13, 0, 240); tone(240, .26, 'sine', .12, .16, 170); }, big: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .5, 'triangle', .12, i * .12)) };
  let tk = 0; Scene.onTick = (id, n) => { const t = performance.now(); if (t - tk > 55) { tk = t; snd.drop(n); } };
  function speak(text) { try { const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('zh') && v.localService); if (!v) return toast('这台设备没有中文朗读'); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/−/g, '减').replace(/×/g, '乘').replace(/÷/g, '除以').replace(/=/g, '等于')); u.voice = v; u.rate = .95; speechSynthesis.speak(u); } catch { /* 忽略 */ } }

  // ---------- 小组件 ----------
  const face = m => `<img alt="" src="${Scene.src('alvin', m)}">`;
  const pic = n => Scene.src(window.GARDEN_SPRITES[Scene.theme][n] ? Scene.theme : 'farm', n);
  let toastT; function toast(m) { const e = $('#toast'); e.textContent = m; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 2600); }
  function say(text, mood) { const e = $('#say'); if (!text) { e.className = ''; return; } e.innerHTML = `<p>${esc(text)}</p><button class="ear" aria-label="读给我听"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/></svg></button>`; e.querySelector('button').onclick = () => speak(text); e.className = 'on'; if (mood) Scene.mood(mood); }
  const numPad = (unit, val = '') => `<div class="num"><input id="n" inputmode="none" autocomplete="off" maxlength="6" aria-label="填一个数" value="${esc(val)}"><b>${unit}</b></div><div class="pad">${['1', '2', '3', '4', '5', 'del', '6', '7', '8', '9', '0', '.'].map(k => `<button type="button" data-k="${k}" ${k === 'del' ? 'aria-label="删掉一位"' : ''}>${k === 'del' ? '⌫' : k === '.' ? '·' : k}</button>`).join('')}</div>`;
  function wirePad(root, onChange) {
    const i = root.querySelector('#n'); if (!i) return; const fix = v => { v = v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').replace(/^0+(?=\d)/, ''); return v.slice(0, 6); };
    const upd = () => { i.value = fix(i.value); onChange && onChange(i.value); };
    i.addEventListener('input', upd);
    root.querySelectorAll('.pad button').forEach(b => b.onclick = () => { snd.tap(); i.value = b.dataset.k === 'del' ? i.value.slice(0, -1) : i.value + b.dataset.k; upd(); });
  }
  const words = t => `<div class="words">${t.words.map(w => `<button type="button" data-w="${w}">${w}</button>`).join('')}</div>`;
  function wireWords(root, box) { root.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { snd.tap(); const p = box.selectionStart ?? box.value.length; box.value = box.value.slice(0, p) + b.dataset.w + box.value.slice(p); box.focus({ preventScroll: true }); box.selectionStart = box.selectionEnd = p + b.dataset.w.length; box.dispatchEvent(new Event('input')); }); }
  const val = v => v === '' || v === '.' ? null : Number(v);
  const mistake = (t, n) => t.mistakes.find(m => m.value === n);
  const result = (t, n) => n === t.steps[0].answer ? t.repair.after : (mistake(t, n) || {}).scene || (n < t.steps[0].answer ? t.few : t.many);

  // ---------- 顶栏与标记 ----------
  function bar() {
    const n = fixedCount();
    $('#bar').innerHTML = `<div class="brand"><span class="leaf"></span><b>${teacher ? '老师查看' : esc(T.title)}</b></div>
      <div class="medals" aria-label="已经修好 ${n} 处">${TASKS.map(t => `<i class="${fixed(t.id) ? 'got' : ''}${passed(t.id) ? ' star' : ''}">${fixed(t.id) ? `<img alt="" src="${pic('ic' + (t.no === 7 ? '42' : t.no + '2'))}">` : NO[t.no - 1]}</i>`).join('')}</div>
      <nav>${window.Town ? Town.buttons(teacher) : ''}
      <button data-a="sound" aria-label="${s.sound ? '关掉声音' : '打开声音'}" class="ib ${s.sound ? '' : 'off'}"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path class="wv" d="M16.5 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/></svg></button>
      <button data-a="teacher" class="${teacher ? 'on' : ''}">${teacher ? '回到花园' : '老师'}</button>
      <button data-a="more" aria-label="更多" class="ib"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg></button></nav>`;
  }
  $('#bar').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || busy) return; snd.tap(); ({ sound() { s.sound = !s.sound; save(); bar(); }, teacher() { setTeacher(!teacher); }, more() { menu(); }, town() { Town.show(); }, style() { Town.pick(); } })[b.dataset.a](); });
  function pins() {
    const box = $('#pins'); box.innerHTML = '';
    for (const t of TASKS) {
      const q = s.spots[t.id], lk = locked(t.id), done = fixed(t.id), b = document.createElement('button');
      const label = teacher ? (first(t.id) ? '看过程' : '还没开始') : done ? '' : lk.length ? `${t.no === 7 ? '最后一步' : `先修好${lk.map(r => NO[BY[r].no - 1]).join('')}`}` : q.stage === 'new' ? t.title : '接着修';
      b.className = 'pin ' + (teacher ? 'tea' + (first(t.id) ? '' : ' dim') : done ? 'done' : lk.length ? 'lock' : q.stage === 'new' ? 'todo' : 'going'); b.dataset.id = t.id;
      b.setAttribute('aria-label', `${t.title}，${done ? '已修好' : lk.length ? '未解锁' : '待修'}`);
      b.innerHTML = `<span>${lk.length && !teacher ? '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/></svg>' : t.no}</span>${label ? `<em>${label}</em>` : ''}`;
      b.onclick = () => { if (busy) return; snd.tap(); if (teacher) return review(t.id); if (lk.length) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return toast(`先把${lk.map(r => NO[BY[r].no - 1] + BY[r].title).join('、')}修好，这里才能动工`); } open(t.id); };
      box.append(b);
    }
  }
  Scene.onFrame = () => {
    document.querySelectorAll('.pin').forEach(b => { const t = BY[b.dataset.id], p = Scene.toScreen(t.pin[0], t.pin[1], b.classList.contains('done') ? .1 : .45); b.style.transform = `translate(${p[0]}px,${p[1]}px)`; });
    const e = $('#say'); if (e.className) { const p = Scene.toScreen(Scene.al.x, Scene.al.y, 3.5), w = e.offsetWidth, right = innerWidth - (document.body.classList.contains('card') ? cardW() + 24 : 12), x = Math.max(12, Math.min(right - w, p[0] - w * .32)), y = Math.max(78, p[1] - e.offsetHeight - 6); e.style.transform = `translate(${x}px,${y}px)`; e.style.setProperty('--tail', Math.max(22, Math.min(w - 30, p[0] - x)) + 'px'); }
    const h = $('#hud'); if (h.className && view) { const c = Scene.count(view); if (h.dataset.c != c) { h.dataset.c = c; h.querySelector('b').textContent = c; } }
  };
  const cardW = () => innerWidth < 760 ? 0 : Math.min(400, Math.max(340, innerWidth * .33));
  function layout() {
    const c = document.body.classList.contains('card'), y = document.body.classList.contains('tray');
    document.documentElement.style.setProperty('--card', (cardW() || innerWidth - 16) + 'px');
    Scene.setInset({ r: c ? cardW() + 16 : 0, b: y ? Math.min(268, innerHeight * .36) : c && !cardW() ? innerHeight * .5 : 0, t: 64 });
  }
  addEventListener('resize', layout);
  const show = (k, on) => { document.body.classList.toggle(k, on); layout(); };

  // ---------- 场景与记录同步 ----------
  function sync(id, snap) {
    const q = s.spots[id], b = builds(id), l = b[b.length - 1];
    Scene.set(id, { n: l ? l.value : null, ok: !!(l && l.ok), style: q.style, dur: 0, t0: -1e9, fin: -1e9, done: null, deco: q.deco });
  }
  function syncAll() { TASKS.forEach(t => sync(t.id)); const n = fixedCount(); Scene.setRenew(n === 7 ? 1 : n * .125, true); Scene.setNight(fixed('sea') ? 1 : 0); Scene.setSign(fixed('sea') || s.spots.sea.stage === 'style' ? { x: 1.7, y: 9.1, style: s.spots.sea.style, name: s.name } : null); }

  // ---------- 打开一处 ----------
  async function open(id, instant) {
    view = id; s.open = id; save(); const q = s.spots[id], t = BY[id]; $('#pins').classList.add('hide'); say('');
    if (['merge', 'style'].includes(q.stage)) { show('card', false); Scene.frameTo(id); instant ? Scene.place(id) : Scene.go(id); return q.stage === 'merge' ? merge(id) : styling(id); }
    show('card', true); Scene.frameTo(id); Scene.setHighlight(q.stage === 'new' ? id : null); card(id);
    if (q.stage === 'test') quiz(id);
    if (instant) Scene.place(id); else await Scene.go(id);
    if (view !== id) return;
    if (q.stage === 'new') say(t.alvin.say, 'puzzle'); else if (q.stage === 'try') { const l = builds(id).at(-1); say(result(t, l.value), 'puzzle'); } else if (q.stage === 'teach') say('修好啦！可我还没弄明白，你是怎么算的？', 'happy'); else if (q.stage === 'done') say(t.thanks, 'happy');
  }
  function close() {
    view = null; s.open = null; save(); ['card', 'tray'].forEach(k => show(k, false)); $('#card').innerHTML = $('#tray').innerHTML = ''; $('#hud').className = ''; say(''); Scene.setHighlight(null); Scene.setDecoFocus(null);
    $('#pins').classList.remove('hide'); $('#modal').className = ''; pins(); bar(); Scene.frameTo(null); Scene.mood('idle'); if (!teacher) Scene.go('home').then(nudge);
  }
  function nudge() { if (view || teacher || !s.met) return; const n = TASKS.filter(t => !fixed(t.id) && !locked(t.id).length); if (n.length) say(fixedCount() ? `${n.map(t => NO[t.no - 1]).join('')}可以动工啦，先去哪儿？` : '这么多要修的！我们先从哪儿开始？'); else if (fixedCount() === 7) say('花园焕然一新啦！点一点，还能看当时的解法。', 'happy'); }

  // ---------- 施工单 ----------
  const head = t => `<header class="ch"><span class="no">${t.no}</span><div><h2>${t.title}</h2><small>${t.topic}</small></div><button class="x" data-x aria-label="先离开这里">×</button></header>`;
  function card(id) {
    const t = BY[id], q = s.spots[id], e = $('#card'), d = q.draft, u = t.steps[0].unit, hints = t.hints.slice(0, q.hints);
    const hintBox = q.hints ? `<ol class="hints">${hints.map((h, i) => `<li class="${i === q.hints - 1 ? 'now' : ''}">${h}</li>`).join('')}</ol>` : '';
    let body = '';
    if (q.stage === 'new') {
      body = `<div class="quote">${face('puzzle')}<p>“${t.alvin.say}”</p></div><h3>艾文说得对吗？</h3>
        <div class="pick2"><button data-j="yes" class="${d.j === 'yes' ? 'on' : ''}">对，就用 ${t.alvin.value} ${u}</button><button data-j="no" class="${d.j === 'no' ? 'on' : ''}">不对，我来算</button></div>
        ${d.j ? `${d.j === 'no' ? `<h3>${t.steps[0].ask}</h3>${numPad(u, d.n || '')}` : ''}<label class="note"><span>先写下你的想法</span><textarea id="why" rows="2" maxlength="120" placeholder="我是这样想的……">${esc(d.why || '')}</textarea></label><button class="go" data-go>开工</button>` : ''}`;
    } else if (q.stage === 'try') {
      const l = builds(id).at(-1), left = 3 - q.hints;
      body = `<div class="oops"><b>${t.repair.verb} ${l.value} ${u}</b><p>${result(t, l.value)}</p></div>${hintBox}
        ${left ? `<button class="help" data-help><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V16h5.4v-.2c0-.8.3-1.5.9-2A6 6 0 0 0 12 3Z"/></svg>${q.hints ? '再给一条提示' : '求助，给一条提示'}</button>` : ''}
        <h3>改成多少？</h3>${numPad(u, d.n || '')}<label class="note"><span>我改了什么，为什么</span><textarea id="why" rows="2" maxlength="160" placeholder="刚才……，现在……">${esc(d.why || '')}</textarea></label>${words(t)}<button class="go" data-go>重新施工</button>`;
    } else if (q.stage === 'teach') {
      body = `<div class="yes"><b>${t.steps[0].answer} ${u}，正好！</b><p>${t.repair.after}</p></div><label class="note big"><span>教教艾文，你是怎么算的？</span><textarea id="why" rows="4" maxlength="200" placeholder="先……，再……">${esc(d.why || '')}</textarea></label>${words(t)}<button class="go" data-go>讲给艾文听</button>`;
    } else body = `<div class="yes"><b>${t.steps[0].answer} ${u}</b><p>${t.solution}</p></div>${timeline(id)}<div class="again"><button data-r="style">换样式</button><button data-r="quiz">${passed(id) ? '再做小题' : '做小题'}</button></div>`;
    e.innerHTML = head(t) + `<div class="cb"><div class="screen" id="plan"></div>${q.stage === 'new' || q.stage === 'try' ? `<p class="ask">${t.ask}</p>` : ''}${body}</div>`;
    Plan.mount($('#plan'), t, q.stage === 'try' ? q.hints : 0, { ticks: d.ticks, onCut: () => { snd.merge(1); rec(id, 'tool', { what: '把角剪下来拼成了长方形' }); }, onTick: z => { snd.tap(); d.ticks = d.ticks || []; d.ticks.includes(z) ? d.ticks.splice(d.ticks.indexOf(z), 1) : d.ticks.push(z); save(); const top = e.querySelector('.cb').scrollTop; card(id); e.querySelector('.cb').scrollTop = top; } });
    wire(id, e);
  }
  function wire(id, e) {
    const t = BY[id], q = s.spots[id], d = q.draft, box = e.querySelector('#why'), go = e.querySelector('[data-go]');
    e.querySelector('[data-x]').onclick = () => { snd.tap(); close(); };
    wirePad(e, v => { d.n = v; save(); }); if (box) { box.oninput = () => { d.why = box.value; save(); }; wireWords(e, box); }
    e.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { snd.tap(); d.j = b.dataset.j; if (d.j === 'yes') d.n = ''; save(); card(id); const c = e.querySelector('.cb'); c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' }); });
    const h = e.querySelector('[data-help]'); if (h) h.onclick = () => { snd.tap(); q.hints++; rec(id, 'hint', { n: q.hints, text: t.hints[q.hints - 1] }); card(id); e.querySelector('.cb').scrollTop = 0; say(t.hints[q.hints - 1]); };
    e.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { snd.tap(); b.dataset.r === 'quiz' ? quiz(id) : styling(id, true); });
    if (!go) return;
    const need = (el, m) => { toast(m); el.classList.remove('miss'); void el.offsetWidth; el.classList.add('miss'); };
    go.onclick = () => {
      const why = (box ? box.value : '').trim();
      if (q.stage === 'teach') { if (why.length < 4) return need(box, '多说一点，艾文才听得懂'); rec(id, 'teach', { why }); q.stage = 'merge'; q.draft = {}; save(); snd.good(); show('card', false); say(t.thanks, 'happy'); setTimeout(() => view === id && merge(id), 1500); return; }
      const n = q.stage === 'new' && d.j === 'yes' ? t.alvin.value : val(d.n || '');
      if (n == null || n <= 0) return need(e.querySelector('.num'), '先填一个数'); if (q.stage === 'try' && n === builds(id).at(-1).value) return need(e.querySelector('.num'), '这个数刚才试过了，换一个想想');
      if (q.stage === 'try' && why.length < 4) return need(box, '写一写你为什么这样改');
      if (q.stage === 'new') rec(id, 'first', { agree: d.j === 'yes', value: n, why }); else rec(id, 'revise', { from: builds(id).at(-1).value, value: n, why, hints: q.hints });
      work(id, n, q.stage === 'new');
    };
  }

  // ---------- 施工 ----------
  async function work(id, n, isFirst) {
    const t = BY[id], q = s.spots[id], ok = n === t.steps[0].answer; busy = true; q.draft = {}; rec(id, 'build', { value: n, ok, scene: result(t, n) }); q.stage = ok ? (isFirst ? 'teach' : 'merge') : 'try'; save();
    Scene.setHighlight(null); show('card', false); say(''); snd.tap(); const h = $('#hud'); h.innerHTML = `<i>艾文施工中</i>${t.repair.verb} <b>0</b> ${t.steps[0].unit}`; h.className = 'on'; h.onclick = Scene.skip;
    await wait(420); await Scene.build(id, n, ok); h.querySelector('b').textContent = n; await wait(ok ? 350 : 900); busy = false;
    const [cx, cy] = t.pin;
    if (ok) { snd.good(); Scene.party(Math.min(11, cx), Math.min(7.6, cy)); say(t.repair.after, 'happy'); await wait(id === 'pond' || id === 'pavilion' ? 2400 : 1900); h.className = ''; if (view !== id) return; if (isFirst) { show('card', true); card(id); say('修好啦！可我还没弄明白，你是怎么算的？', 'happy'); } else { say(t.thanks, 'happy'); await wait(1300); if (view === id) merge(id); } }
    else { snd.oops(); say(result(t, n), 'puzzle'); await wait(1900); h.className = ''; if (view !== id) return; show('card', true); card(id); }
  }

  // ---------- 合成 ----------
  function merge(id) {
    const t = BY[id], m = t.merge, medals = !!m.medals, unit = medals ? '枚' : m.unit, list = medals ? [1, 1, 1, 1, 1, 1] : m.pieces, tray = $('#tray'); show('card', false); say(''); $('#hud').className = '';
    const cell = medals ? [0, 2, 4, 5, 7, 9] : [1, 3, 5, 8], N = 10; let items = list.map((v, i) => ({ k: i, v, tier: 0, c: cell[i], icon: medals ? TASKS[i].no + '2' : null })), sel = null;
    const total = list.reduce((a, b) => a + b, 0), art = i => medals ? (i.v === total ? pic('sign0') : pic('medal')) : pic(`ic${t.no}${i.tier}`), nm = i => medals ? (i.v === total ? m.names[2] : m.names[0]) : m.names[i.tier];
    tray.innerHTML = `<div class="mg"><div class="mh"><h2>${medals ? '把纪念章合成花园招牌' : `得到 ${total} ${unit}材料，合成${m.names[2]}`}</h2><p>${medals ? '拖到一起，六枚合成一块招牌' : '把一样的拖到一起'}</p><div class="chain">${(medals ? [['medal', m.names[0]], ['sign0', m.names[2]]] : m.names.map((n, i) => [`ic${t.no}${i}`, n])).map(([a, n], i) => `${i ? '<i></i>' : ''}<span><img alt="" src="${pic(a)}">${n}</span>`).join('')}</div></div><div class="board">${Array.from({ length: N }, () => '<div class="cell"></div>').join('')}</div></div>`;
    const board = tray.querySelector('.board'), cellsE = [...board.children];
    const draw = pop => { cellsE.forEach(c => c.innerHTML = ''); items.forEach(i => { const b = document.createElement('button'); b.className = `item t${medals ? (i.v > 1 ? 1 : 0) : i.tier}${sel === i ? ' sel' : ''}${pop === i ? ' pop' : ''}`; b.setAttribute('aria-label', `${nm(i)} ${i.v} ${unit}`); b.innerHTML = `<img alt="" draggable="false" src="${art(i)}">${medals && i.icon && i.v === 1 ? `<img alt="" class="em" src="${pic('ic' + i.icon)}">` : ''}<em>${i.v} ${unit}</em>`; cellsE[i.c].append(b); i.el = b; drag(b, i); }); };
    const join = (a, b) => {
      if (a === b) return; if (!medals && a.tier !== b.tier) { snd.oops(); toast('要两个一样的才能合成'); sel = null; return draw(); }
      items = items.filter(x => x !== a); const eq = `${a.v} + ${b.v} = ${a.v + b.v}`; b.v += a.v; b.tier++; sel = null; snd.merge(b.tier); draw(b); const f = document.createElement('strong'); f.className = 'eq'; f.textContent = eq; cellsE[b.c].append(f); burst(b.el);
      if (items.length === 1) { b.c = b.c; setTimeout(done, 900); }
    };
    const at = (x, y) => items.find(i => { const r = i.el.getBoundingClientRect(); return x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14; });
    function drag(b, i) {
      let sx, sy, moved, on = false;
      b.onpointerdown = e => { on = true; moved = false; sx = e.clientX; sy = e.clientY; b.setPointerCapture(e.pointerId); b.classList.add('drag'); e.preventDefault(); };
      b.onpointermove = e => { if (!on) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.hypot(dx, dy) > 6) moved = true; b.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`; b.style.pointerEvents = 'none'; const h = items.find(o => o !== i && hit(o, e)); items.forEach(o => o.el.classList.toggle('over', o === h)); };
      const hit = (o, e) => { const r = o.el.getBoundingClientRect(); return e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 14 && e.clientY < r.bottom + 14; };
      b.onpointerup = e => { if (!on) return; on = false; b.classList.remove('drag'); b.style.pointerEvents = ''; const h = items.find(o => o !== i && hit(o, e)); if (moved) { if (h) return join(i, h); const c = cellsE.findIndex(c => { const r = c.getBoundingClientRect(); return !c.querySelector('.item') && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; }); if (c >= 0) i.c = c; return draw(); } b.style.transform = ''; tap(i); };
      b.onpointercancel = () => { on = false; draw(); };
      b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } };
    }
    const tap = i => { snd.tap(); if (sel && sel !== i) return join(sel, i); sel = sel === i ? null : i; draw(); };
    const done = () => { if (view !== id) return; snd.good(); rec(id, 'merge', { total, unit }); const b = items[0]; tray.querySelector('.mg').classList.add('fin'); tray.querySelector('.mh').innerHTML = `<h2>${medals ? '花园招牌做好了' : `${m.names[2]}做好了`}</h2><p class="sum">${list.join(' + ')} = ${total} ${unit}</p><button class="go" data-ok>去挑样式</button>`; board.innerHTML = `<div class="final"><img alt="" src="${art(b)}"></div>`; tray.querySelector('[data-ok]').onclick = () => { snd.tap(); s.spots[id].stage = 'style'; save(); styling(id); }; tray.querySelector('[data-ok]').focus({ preventScroll: true }); };
    draw(); show('tray', true); Scene.frameTo(id);
  }
  function burst(el) { const r = el.getBoundingClientRect(), f = $('#float'); for (let i = 0; i < 12; i++) { const d = document.createElement('i'), a = i / 12 * 6.28; d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--x:${Math.cos(a) * 74}px;--y:${Math.sin(a) * 74}px;background:${['#ffb515', '#64ffcc', '#ff866b', '#fff'][i % 4]}`; f.append(d); setTimeout(() => d.remove(), 700); } }

  // ---------- 挑样式、摆装饰 ----------
  let decoDrag = null;
  function styling(id, again) {
    const t = BY[id], q = s.spots[id], tray = $('#tray'), names = t.styles[Scene.theme] || t.styles.farm; if (!q.deco) q.deco = [...DECO0[id]]; show('card', false); $('#card').innerHTML = ''; say('');
    const render = () => {
      tray.innerHTML = `<div class="st"><div class="mh"><h2>${id === 'sea' ? '给花园起个名字' : `挑一种喜欢的${t.repair.material}`}</h2>${id === 'sea' ? `<input id="gname" maxlength="8" value="${esc(s.name)}" aria-label="花园名字">` : ''}<p class="dn"><img alt="" src="${pic('deco' + t.no)}">送你一个${t.deco}，在花园里拖一拖，摆到喜欢的地方</p><button class="go" data-ok>就这样摆</button></div><div class="opts">${names.map((n, i) => `<button data-s="${i}" class="${q.style === i ? 'on' : ''}"><canvas></canvas><b>${n}</b></button>`).join('')}</div></div>`;
      tray.querySelectorAll('[data-s]').forEach(b => { Scene.thumb(b.querySelector('canvas'), id, +b.dataset.s); b.onclick = () => { q.style = +b.dataset.s; save(); snd.merge(q.style); Scene.set(id, { style: q.style }); if (id === 'sea') put(); else Scene.party(Math.min(11, t.pin[0]), Math.min(7.5, t.pin[1]), 18); tray.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); }; });
      const g = tray.querySelector('#gname'); if (g) g.oninput = () => { s.name = g.value.trim() || '艾文的花园'; save(); put(); };
      tray.querySelector('[data-ok]').onclick = () => { snd.good(); decoDrag = null; Scene.setDecoFocus(null); rec(id, 'style', { style: names[q.style], theme: Scene.theme, deco: t.deco, at2: q.deco }); show('tray', false); tray.innerHTML = ''; if (again) { open(id, true); return; } finish(id); };
    };
    const put = () => { if (id === 'sea') Scene.setSign({ x: 1.7, y: 9.1, style: q.style, name: s.name }); };
    render(); put(); Scene.set(id, { deco: q.deco, style: q.style }); Scene.setDecoFocus(id); decoDrag = id; show('tray', true); Scene.frameTo(id === 'sea' ? null : id);
  }
  const stage = $('#stage'); let hold = null;
  stage.addEventListener('pointerdown', e => { if (!decoDrag) { if (!view && !busy && !teacher) { const [x, y] = Scene.toGround(e.clientX, e.clientY), t = TASKS.find(t => t.id !== 'fence' && t.id !== 'sea' && Scene.inPoly(t.poly, x, y)); if (t) document.querySelector(`.pin[data-id=${t.id}]`).click(); } return; } const d = s.spots[decoDrag].deco, p = Scene.toScreen(d[0], d[1], .4); if (Math.hypot(p[0] - e.clientX, p[1] - e.clientY) < 74) { hold = { id: decoDrag, dx: p[0] - e.clientX, dy: p[1] - e.clientY + .4 * Scene.cam.k * .62, from: [...d] }; stage.setPointerCapture(e.pointerId); } });
  stage.addEventListener('pointermove', e => { if (!hold) return; const g = Scene.toGround(e.clientX + hold.dx, e.clientY + hold.dy), d = s.spots[hold.id].deco; d[0] = Math.max(.3, Math.min(11.7, g[0])); d[1] = Math.max(.3, Math.min(7.8, g[1])); });
  stage.addEventListener('pointerup', () => { if (!hold) return; const d = s.spots[hold.id].deco, wet = Scene.inPoly(Scene.POLY.pond, ...d) && hold.id !== 'pond', way = Scene.inPoly(Scene.POLY.path, ...d); if (wet || way) { toast(wet ? '这儿是水池，会掉进去的' : '摆在这儿会挡住小路'); d[0] = hold.from[0]; d[1] = hold.from[1]; } else snd.merge(0); hold = null; save(); });

  // ---------- 修好一处 ----------
  async function finish(id) {
    const q = s.spots[id], before = TASKS.filter(t => locked(t.id).length).map(t => t.id); q.stage = 'test'; save(); bar(); const n = fixedCount(); Scene.setRenew(n === 7 ? 1 : n * .125);
    if (id === 'sea') return finale(); const opened = before.filter(x => !locked(x).length); if (opened.length) toast(`${opened.map(x => NO[BY[x].no - 1] + BY[x].title).join('、')}可以动工了`);
    quiz(id);
  }
  async function finale() { busy = true; show('tray', false); Scene.frameTo(null); Scene.setNight(1); Scene.go('sea'); snd.big(); for (let i = 0; i < 5; i++) { Scene.party(1 + Math.random() * 10, 1 + Math.random() * 6, 60); await wait(420); } say('全园焕然一新！谢谢你，小师傅！', 'happy'); await wait(2600); busy = false; quiz('sea'); }

  // ---------- 不给提示的小题 ----------
  function quiz(id) {
    const t = BY[id], q = s.spots[id], m = $('#modal'), tr = t.transfer, tries = q.log.filter(e => e.type === 'transfer'); say('');
    m.innerHTML = `<div class="paper"><button class="x" data-x aria-label="先放一放">×</button><small>换个地方，自己试一试</small><p class="ask">${tr.ask}</p>${numPad(tr.unit, q.draft.tn || '')}<label class="note"><span>我的算法</span><textarea id="tw" rows="2" maxlength="160" placeholder="可以列算式">${esc(q.draft.tw || '')}</textarea></label><p class="fb"></p><button class="go" data-go>写好了</button></div>`; m.className = 'on';
    wirePad(m, v => { q.draft.tn = v; save(); }); m.querySelector('#tw').oninput = e => { q.draft.tw = e.target.value; save(); };
    m.querySelector('[data-x]').onclick = () => { snd.tap(); if (q.stage === 'test') { q.stage = 'done'; rec(id, 'later', {}); } m.className = ''; close(); };
    m.querySelector('[data-go]').onclick = async () => {
      const v = val(m.querySelector('#n').value); if (v == null) return toast('先填一个数'); const ok = v === tr.answer; rec(id, 'transfer', { value: v, ok, why: m.querySelector('#tw').value.trim(), nth: q.log.filter(e => e.type === 'transfer').length + 1 });
      if (!ok) { snd.oops(); m.querySelector('.fb').textContent = `${v} ${tr.unit}还不对。再读一读题，画个图想想。`; m.querySelector('.paper').classList.remove('miss'); void m.offsetWidth; m.querySelector('.paper').classList.add('miss'); return; }
      q.stage = 'done'; q.draft = {}; save(); snd.big(); m.innerHTML = `<div class="paper win"><div class="medal"><img alt="" src="${pic('medal')}"><img alt="" class="em" src="${pic('ic' + (t.no === 7 ? '42' : t.no + '2'))}"></div><h2>${tr.answer} ${tr.unit}，对了！</h2><p>${NO[t.no - 1]} ${t.title}纪念章归你啦</p><button class="go" data-ok>${fixedCount() === 7 ? '看看花园' : '去修下一处'}</button></div>`;
      m.querySelector('[data-ok]').onclick = () => { snd.tap(); m.className = ''; close(); };
    };
  }

  // ---------- 过程 ----------
  const clock = t => new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  function timeline(id, tea) {
    const t = BY[id], u = t.steps[0].unit, L = s.spots[id].log; if (!L.length) return '<p class="none">这里还没有记录。</p>'; let h = 0;
    const row = (c, k, b, x = '', at) => `<li class="${c}"><b>${k}</b><div>${b}${x ? `<q>${esc(x)}</q>` : ''}</div>${tea ? `<time>${clock(at)}</time>` : ''}</li>`;
    return `<ol class="line">${L.map((e, i) => e.type === 'first' ? row('a', '最初的判断', `${e.agree ? '同意艾文，' : '没有照艾文说的，'}写了 <strong>${e.value} ${u}</strong>`, e.why, e.at) : e.type === 'build' ? row(e.ok ? 'ok' : 'bad', '施工', `${t.repair.verb} ${e.value} ${u}。${e.scene}${tea ? ` <button class="lnk" data-play="${i}">看当时的样子</button>` : ''}${tea && !e.ok && mistake(t, e.value) ? `<i>可能是${mistake(t, e.value).why}</i>` : ''}`, '', e.at) : e.type === 'hint' ? row('h', `求助 ${e.n}`, e.text, '', e.at) : e.type === 'tool' ? row('h', '动手', e.what, '', e.at) : e.type === 'revise' ? row('r', '修改', `${e.from} 改成 <strong>${e.value} ${u}</strong>`, e.why, e.at) : e.type === 'teach' ? row('r', '讲给艾文听', '', e.why, e.at) : e.type === 'transfer' ? row(e.ok ? 'ok' : 'bad', '小题', `第 ${e.nth} 次写 <strong>${e.value} ${t.transfer.unit}</strong>，${e.ok ? '做对了' : '不对'}`, e.why, e.at) : e.type === 'style' && tea ? row('s', '样式', `选了${e.style}，摆了${e.deco}`, '', e.at) : '').join('')}</ol>`;
  }
  const brief = id => { const f = first(id); if (!f) return '还没开始'; const L = s.spots[id].log, b = builds(id), a = BY[id].steps[0], hn = L.filter(e => e.type === 'hint').length, tr = L.filter(e => e.type === 'transfer'); return `先写 ${f.value} ${a.unit}${b.length > 1 ? `，改了 ${b.length - 1} 次` : f.value === a.answer ? '，一次做对' : ''}，${hn ? `看了 ${hn} 条提示` : '没有求助'}，${tr.length ? (tr[0].ok ? '小题独立做对' : tr.some(e => e.ok) ? `小题第 ${tr.findIndex(e => e.ok) + 1} 次做对` : '小题还没做对') : '小题还没做'}`; };
  function setTeacher(on) { if (on && view) close(); if (!on && view) sync(view); teacher = on; view = null; show('card', on); document.body.classList.toggle('teach', on); if (on) { say(''); overview(); } else { $('#card').innerHTML = ''; syncAll(); Scene.go('home').then(nudge); } Scene.frameTo(null); bar(); pins(); $('#pins').classList.remove('hide'); }
  function overview() {
    view = null; Scene.setHighlight(null); $('#card').innerHTML = `<header class="ch"><span class="no">师</span><div><h2>学习过程</h2><small>点花园里任意一处，看当时怎么想的</small></div></header><div class="cb"><ul class="sum7">${TASKS.map(t => `<li><button data-v="${t.id}" ${first(t.id) ? '' : 'disabled'}><b>${NO[t.no - 1]} ${t.title}</b><span>${brief(t.id)}</span></button></li>`).join('')}</ul><button class="lnk" data-dl>导出记录</button></div>`;
    $('#card').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { snd.tap(); review(b.dataset.v); });
    $('#card [data-dl]').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ 场所: T.title, 年级: T.grade, 记录: TASKS.map(t => ({ 任务: t.title, 答案: t.steps[0].answer, 过程: s.spots[t.id].log })) }, null, 2)], { type: 'application/json' })); a.download = '测量花园记录.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  }
  function review(id) {
    if (view && view !== id) sync(view); const t = BY[id]; view = id; Scene.frameTo(id); Scene.setHighlight(id); $('#pins').classList.add('hide');
    $('#card').innerHTML = `<header class="ch"><span class="no">${t.no}</span><div><h2>${t.title}</h2><small>${t.topic}</small></div><button class="x" data-x aria-label="回到总览">×</button></header><div class="cb"><p class="ask">${t.ask}</p><p class="brief">${brief(id)}</p>${timeline(id, true)}<details><summary>参考算法</summary><p>${t.solution}</p><p>小题：${t.transfer.ask} ${t.transfer.answer} ${t.transfer.unit}</p></details></div>`;
    $('#card [data-x]').onclick = () => { snd.tap(); sync(id); $('#pins').classList.remove('hide'); Scene.frameTo(null); overview(); };
    $('#card').querySelectorAll('[data-play]').forEach(b => b.onclick = async () => { if (busy) return; busy = true; const e = s.spots[id].log[+b.dataset.play]; Scene.setHighlight(null); await Scene.build(id, e.value, e.ok); busy = false; });
  }

  // ---------- 更多 ----------
  function menu() {
    const m = $('#modal'); m.innerHTML = `<div class="paper"><button class="x" data-x aria-label="关上">×</button><h2>更多</h2><button class="row" data-again>再听一次开场</button><button class="row warn" data-reset>从头开始</button></div>`; m.className = 'on'; const off = () => { m.className = ''; };
    m.querySelector('[data-x]').onclick = off; m.querySelector('[data-again]').onclick = () => { off(); intro(); };
    m.querySelector('[data-reset]').onclick = () => { m.innerHTML = `<div class="paper"><h2>真的从头开始吗？</h2><p>修好的花园和写过的想法都会清掉，找不回来。</p><div class="pick2"><button data-no>不清</button><button class="warn" data-yes>清掉，从头开始</button></div></div>`; m.querySelector('[data-no]').onclick = off; m.querySelector('[data-yes]').onclick = reset; };
  }
  function reset() {
    try { localStorage.removeItem(KEY); } catch { /* 忽略 */ } s = blank(); teacher = false; view = null; busy = false; decoDrag = null; document.body.classList.remove('teach');
    ['card', 'tray'].forEach(k => show(k, false)); $('#card').innerHTML = $('#tray').innerHTML = ''; $('#modal').className = ''; $('#pins').classList.remove('hide'); say(''); Scene.setHighlight(null); Scene.setDecoFocus(null); syncAll(); Scene.place('home'); Scene.frameTo(null); bar(); pins(); window.Town ? Town.fresh() : intro();
  }
  function intro() {
    const m = $('#modal'); m.innerHTML = `<div class="paper hello">${face('happy')}<div><h1>${T.title}</h1><p>“${T.intro}”</p><button class="go" data-ok>我来教你</button></div></div>`; m.className = 'on'; m.querySelector('[data-ok]').onclick = () => { snd.good(); m.className = ''; s.met = true; save(); nudge(); };
  }

  window.Garden = { get state() { return s; }, save, bar, pins, syncAll, intro, nudge, open, close, toast, snd, setTeacher, fixedCount, pic, face, layout, get view() { return view; }, get busy() { return busy; } };
  (async () => {
    await Promise.all([Scene.load('alvin'), Scene.setTheme(window.GARDEN_SPRITES[s.theme] ? s.theme : 'farm'), document.fonts ? Promise.race([document.fonts.load('900 20px "Alvin Round"', '花园'), wait(1500)]).catch(() => 0) : 0]);
    if (Scene.theme !== 'farm') Scene.load('farm'); bar(); pins(); syncAll(); layout(); Scene.start(); $('#boot').className = 'off';
    if (window.Town && Town.boot()) return; if (!s.met) intro(); else if (s.open) open(s.open, true); else nudge();
  })();
})();
