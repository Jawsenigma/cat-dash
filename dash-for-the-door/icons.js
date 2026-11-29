// Draws the Home Screen icons with the same character code as the game.
const { createCanvas } = require('@napi-rs/canvas'); const fs = require('fs');
const L = require('./src/lib'), C = require('./src/chars');
fs.mkdirSync('site/icons', { recursive: true });
function draw(size, pad) {
  const cv = createCanvas(size, size), ctx = cv.getContext('2d'), k = size / 512;
  ctx.scale(k, k);
  const g = ctx.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#ffd23f'); g.addColorStop(1, '#ff8a3d'); ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.save(); ctx.translate(256, 300);
  for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-48, -620); ctx.lineTo(48, -620); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); }
  ctx.restore();
  const s = pad ? 0.82 : 1;
  ctx.save(); ctx.translate(256, 256); ctx.scale(s, s); ctx.translate(-256, -256);
  // the front door, ajar
  L.rr(ctx, 300, 96, 176, 330, 14); L.fs(ctx, '#2ec4b6', 12); L.rr(ctx, 322, 122, 132, 120, 8); L.fs(ctx, '#7fe0d6', 8); L.rr(ctx, 322, 262, 132, 140, 8); L.fs(ctx, '#7fe0d6', 8);
  L.ell(ctx, 326, 262, 13, 13); L.fs(ctx, '#ffd23f', 7);
  C.cat(ctx, 'cali', 196, 318, 1.55, { pose: 'head', eyes: 'wide', mouth: 'w', helmet: true, tilt: -0.1, noShadow: true });
  ctx.restore();
  return cv.toBuffer('image/png');
}
fs.writeFileSync('site/icons/icon-512.png', draw(512, true));
fs.writeFileSync('site/icons/icon-192.png', draw(192, true));
fs.writeFileSync('site/icons/icon-180.png', draw(180, false));
fs.writeFileSync('site/icons/icon-32.png', draw(64, false));
console.log('icons ok');
