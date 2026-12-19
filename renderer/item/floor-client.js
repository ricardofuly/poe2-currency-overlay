const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
let revision = 0;
window.floorApi.onPaint(async data => {
  const rev = ++revision;
  const display = data.dyslexic ? '14px OpenDyslexic' : '600 16px Cinzel';
  const body = data.dyslexic ? '12px OpenDyslexic' : '13px system-ui';
  await document.fonts.load(display).catch(() => {});
  if (rev !== revision) return;
  const w = innerWidth, h = innerHeight, mid = w / 2;
  canvas.width = Math.round(w * devicePixelRatio);
  canvas.height = Math.round(h * devicePixelRatio);
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const gold = ctx.createLinearGradient(4, 0, w - 4, 0);
  ['#845822','#f5d790','#9f7537','#f5d790','#845822'].forEach((c,i) => gold.addColorStop(i/4,c));
  ctx.beginPath();
  ctx.roundRect(4.5, 4.5, w - 9, h - 9, 5);
  ctx.fillStyle = 'rgba(6,5,4,.94)';
  ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
  ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = gold; ctx.stroke();
  ctx.fillStyle = '#302415';
  ctx.fillRect(7, 7, w - 14, 34);
  ctx.fillStyle = gold;
  ctx.fillRect(7, 41, w - 14, 1);
  for (const x of [19, w - 19]) {
    ctx.save(); ctx.translate(x,24); ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-5,-5,10,10); ctx.fillRect(-2,-2,4,4); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  function line(text, y, font, color, max) {
    ctx.font = font; ctx.fillStyle = color;
    let s = String(text || '').slice(0, 128);
    if (ctx.measureText(s).width > max) {
      while (s && ctx.measureText(s + '…').width > max) s = s.slice(0,-1);
      s += '…';
    }
    ctx.fillText(s, mid, y);
  }
  line(data.name, data.base ? 18 : 25, display, '#ffe394', w - 65);
  if (data.base) line(data.base, 33, body, '#e6c984', w - 65);
  line(data.label, 57, body, '#cbb996', w - 24);
  line(data.value, 81, data.dyslexic ? '15px OpenDyslexic' : '600 19px system-ui',
    data.priced ? '#b9e798' : '#f1dfbe', w - 24);
  window.floorApi.ready(data.id, data.loading);
});
