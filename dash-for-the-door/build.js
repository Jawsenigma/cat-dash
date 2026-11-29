// Bundles the art modules and the game into site/game.js (no dependencies, one file).
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let out = '/* Dash for the Door - a Bethany\'s Cat Army game. Built file: edit src/ and run node build.js */\n(function(){\n"use strict";\nvar __m={},__c={};\nfunction require(n){n=n.replace("./","");if(n==="@napi-rs/canvas")return{createCanvas:function(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}};if(!__c[n]){var m={exports:{}};__c[n]=m;__m[n](m,m.exports,require);}return __c[n].exports;}\n';
for (const m of ['lib', 'chars', 'sets']) out += `__m[${JSON.stringify(m)}]=function(module,exports,require){\n${src(m + '.js')}\n};\n`;
for (const g of ['g_core', 'g_world', 'g_draw', 'g_ui', 'g_main']) out += `\n// ===== ${g} =====\n${src(g + '.js')}\n`;
out += '})();\n';
fs.writeFileSync(path.join(__dirname, 'site', 'game.js'), out);
console.log('site/game.js', (out.length / 1024).toFixed(0) + ' KB');
