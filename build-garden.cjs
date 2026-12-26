// 把测量花园打包成一个可以双击打开的网页：node build-garden.cjs
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), b64 = (f, t) => `data:${t};base64,${fs.readFileSync(path.join(__dirname, f)).toString('base64')}`;
const window = {}; new Function('window', read('garden-sprites.js') + ';' + read('garden-lite-data.js'))(window);
const art = {}; for (const set in window.GARDEN_SPRITES) { art[set] = {}; for (const n in window.GARDEN_SPRITES[set]) art[set][n] = b64(`assets/garden/${set}/${n}.webp`, 'image/webp'); }
const css = read('garden.css').replace(/url\((assets\/garden\/[^)]+)\)/g, (_, f) => `url(${b64(f, 'font/woff2')})`);
let html = read('garden.html').replace(/<link rel="stylesheet" href="garden.css">/, () => `<style>${css}</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${f === 'garden-art.js' ? 'window.GARDEN_ART=' + JSON.stringify(art) : read(f).replace(/<\/script/g, '<\\/script')}</script>`);
if (/(src|href)="(?!data:|#)[^"$]+\.(js|css|webp|png)"/.test(html)) throw Error('还有没嵌入的文件');
const save = (f, h) => { fs.mkdirSync(path.dirname(path.join(__dirname, f)), { recursive: true }); fs.writeFileSync(path.join(__dirname, f), h); console.log(f, (h.length / 1048576).toFixed(1) + ' MB'); };
if (!process.argv.includes('--demo')) save('Alvin-Town.html', html);
else { // 路演版：花园和工坊已经修好，直接进四处。存档名字不同，和正常版互不影响
  new Function('window', read('garden-tasks.js'))(window); const T = window.GARDEN_TASKS, D = { fence: [-.55, 3], path: [5.6, 5.45], lawn: [1.9, .55], flowerbed: [10.4, .5], pond: [.35, 5.6], pavilion: [10.8, 7.3], sea: [3.9, 9.2] };
  const demo = { met: true, seen: { garden: 1, puzzle: 1, tiling: 0, farm: 0, sky: 0, bay: 0, home: 1, lamp: 1 }, spots: Object.fromEntries(T.tasks.map(t => [t.id, { stage: 'done', log: [{ type: 'build', at: 0, value: t.steps[0].answer, ok: true, scene: t.repair.after, preset: true }], hints: 0, deco: D[t.id], cut: null, draft: {} }])), puzzle: { at: 0, items: [{ x: 6.7, y: 0, r: 0, edge: 1 }, { x: -3.2, y: 0, r: 180, edge: 1 }, { x: -2.8, y: 0, r: 180, edge: 2 }].map(q => ({ stage: 'done', tries: 0, turns: 0, draft: '', log: [], ...q })) } };
  save('playtest/艾文小镇-路演版.html', html.replace('<script>', () => `<script>window.GARDEN_DEMO=${JSON.stringify(demo)};</script>\n<script>`));
}
