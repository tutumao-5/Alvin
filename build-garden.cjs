// 把测量花园打包成一个可以双击打开的网页：node build-garden.cjs
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), b64 = (f, t) => `data:${t};base64,${fs.readFileSync(path.join(__dirname, f)).toString('base64')}`;
const window = {}; new Function('window', read('garden-sprites.js'))(window);
const art = {}; for (const set in window.GARDEN_SPRITES) { art[set] = {}; for (const n in window.GARDEN_SPRITES[set]) art[set][n] = b64(`assets/garden/${set}/${n}.webp`, 'image/webp'); }
const css = read('garden.css').replace(/url\((assets\/garden\/[^)]+)\)/g, (_, f) => `url(${b64(f, 'font/woff2')})`);
let html = read('garden.html').replace(/<link rel="stylesheet" href="garden.css">/, () => `<style>${css}</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${f === 'garden-art.js' ? 'window.GARDEN_ART=' + JSON.stringify(art) : read(f).replace(/<\/script/g, '<\\/script')}</script>`);
if (/(src|href)="(?!data:|#)[^"$]+\.(js|css|webp|png)"/.test(html)) throw Error('还有没嵌入的文件');
fs.writeFileSync(path.join(__dirname, 'Alvin-Town.html'), html); console.log('Alvin-Town.html', (html.length / 1048576).toFixed(1) + ' MB');
