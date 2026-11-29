// Builds preview/index.html: the whole game in one file (fonts and scripts inlined), for places that
// cannot serve a folder. The real site in site/ stays as separate files.
const fs = require('fs'); fs.mkdirSync('preview', { recursive: true });
let html = fs.readFileSync('site/index.html', 'utf8');
html = html.replace(/url\(fonts\/([a-z0-9-]+\.woff2)\)/g, (m, f) => 'url(data:font/woff2;base64,' + fs.readFileSync('site/fonts/' + f).toString('base64') + ')');
html = html.replace(/<link rel="manifest"[^>]*>\n/, '').replace(/<link rel="apple-touch-icon"[^>]*>\n/, '').replace(/<link rel="icon"[^>]*>\n/, '');
html = html.replace(', viewport-fit=cover', '');
html = html.replace('<script src="config.js"></script>', '<script>window.DASH_CONFIG = { scoreUrl: "", startCats: 1, startBethany: 1, startDay: 3 };</script>');
html = html.replace('<script src="game.js"></script>', () => '<script>\n' + fs.readFileSync('site/game.js', 'utf8').replace(/<\/script/g, '<\\/script') + '\n</script>');
if (/src="|href="(?!#)/.test(html.replace(/<script>[\s\S]*<\/script>/g, ''))) throw new Error('something is still loaded from a file');
fs.writeFileSync('preview/index.html', html); console.log('preview/index.html', Math.round(html.length / 1024), 'KB');
