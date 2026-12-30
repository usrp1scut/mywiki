import {CanvasTexture, SRGBColorSpace} from 'three';

export function texture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function walnut() {
  const rand = random(24);
  return texture(1536, 768, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      const y = (i * h) / 8;
      c.fillStyle = ['#aa6445', '#ac6b4a', '#b96f46', '#aa6044', '#b06945'][i % 5];
      c.fillRect(0, y, w, h / 8);
      c.fillStyle = '#49271e77';
      c.fillRect(0, y, w, 1.7);
      c.fillStyle = '#ffa97c70';
      c.fillRect(0, y + 2, w, 1);
    }
    for (let i = 0; i < 3600; i++) {
      const x = rand() * w - 350,
        y = rand() * h;
      c.strokeStyle = rand() > 0.45 ? '#4c2617' : '#ffc88c';
      c.globalAlpha = rand() * 0.15;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 200, y + Math.sin(y / 7) * 12, x + 320, y - 4, x + rand() * 900, y);
      c.stroke();
    }
  });
}

export function skyline(day) {
  const rand = random(931);
  return texture(1280, 800, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, 650);
    const stops = day ? ['#4e9abe', '#b9dee2', '#ffe4ad'] : ['#0a1738', '#305b8c', '#db887a'];
    sky.addColorStop(0, stops[0]);
    sky.addColorStop(0.62, stops[1]);
    sky.addColorStop(1, stops[2]);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      for (let x = -20; x < w; ) {
        const width = 26 + rand() * 76;
        const top = 510 + i * 95 - rand() * 250;
        c.fillStyle = (day ? ['#7397b0', '#54728b', '#364e6a'] : ['#365077', '#22365b', '#131f39'])[i];
        c.fillRect(x, top, width, h - top);
        c.fillRect(x + width * 0.25, top - 12, width * 0.45, 16);
        if (rand() > 0.65) c.fillRect(x + width * 0.5, top - 65, 3, 70);
        for (let j = top + 12; j < h; j += 14) {
          for (let k = x + 5; k < x + width - 6; k += 11) {
            if (rand() < 0.65) continue;
            c.fillStyle = rand() > 0.45 ? '#ffe5a6' : '#88ddff';
            c.globalAlpha = rand() * (day ? 0.42 : 0.94);
            c.fillRect(k, j, 6, 4);
          }
        }
        c.globalAlpha = 1;
        x += width + rand() * 30;
      }
    }
    // Small, irregular beads on the glass over the distant layers.
    for (let i = 0; i < 700; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = rand() * 3.2;
      c.fillStyle = '#0d263f44';
      c.beginPath();
      c.ellipse(x, y, r, r * 1.5, 0, 0, 2 * Math.PI);
      c.fill();
      c.fillStyle = '#ffffff77';
      c.fillRect(x - r / 2, y + r, r, 1.2);
      if (i % 9 === 0) {
        c.fillStyle = '#d5ebff23';
        c.fillRect(x, y - 40, 1.2, 40);
      }
    }
  });
}

export function monitor(result) {
  return texture(960, 504, (c, w, h) => {
    const accent = result ? '#70efb0' : '#ff926a';
    const points = result
      ? [183, 180, 2400, 2360, 2400, 235, result.p95 || 182]
      : [182, 187, 180, 179, 180, 182, 2400];
    const text = (s, x, y, size, color = '#d6e9e4') => {
      c.font = '600 ' + size + 'px Menlo, monospace';
      c.fillStyle = color;
      c.fillText(s, x, y);
    };
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#173642');
    bg.addColorStop(1, '#08161f');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = accent;
    c.fillRect(38, 35, 14, 26);
    text('CHECKOUT  /  P95', 72, 60, 30);
    text(result ? 'RESOLVED' : 'P1  ALERT', 696, 60, 31, accent);
    text('02:13', 42, 212, 112, '#f7eee0');
    text('结算服务  /  模拟回放', 44, 268, 25, '#9bbcc1');
    text(points.at(-1) + ' ms', 42, 392, 62, accent);
    text(result ? '连续达标  2 / 2' : '基线  180 ms', 44, 452, 27);
    c.strokeStyle = '#356374';
    c.lineWidth = 1.7;
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.moveTo(410, 120 + i * 52);
      c.lineTo(917, 120 + i * 52);
      c.stroke();
      c.beginPath();
      c.moveTo(410 + i * 84, 120);
      c.lineTo(410 + i * 84, 432);
      c.stroke();
    }
    c.beginPath();
    points.forEach((v, i) => c.lineTo(410 + i * 84, 424 - v / 9));
    c.strokeStyle = accent;
    c.lineJoin = 'round';
    c.lineWidth = 9;
    c.stroke();
    c.lineTo(914, 432);
    c.lineTo(410, 432);
    c.fillStyle = accent + '23';
    c.fill();
    points.forEach((v, i) => {
      c.beginPath();
      c.arc(410 + i * 84, 424 - v / 9, 7, 0, 2 * Math.PI);
      c.fillStyle = accent;
      c.fill();
    });
    text('API   /   inventory-svc', 414, 475, 24, '#9abcc6');
  });
}

export function memo(done) {
  return texture(480, 312, (c, w, h) => {
    c.fillStyle = '#ffeab0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#774c2e';
    c.font = 'bold 44px serif';
    c.fillText(Object.keys(done).length === 3 ? '今夜小记' : '交接条', 28, 60);
    for (const [i, [id, desc]] of ['clock', 'on-call', 'cable']
      .map((id, i) => [id, ['桌角的钟', '结算告警', '网线复测'][i]])
      .entries()) {
      const y = 132 + i * 70;
      c.strokeStyle = '#c99b66';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(25, y + 13);
      c.lineTo(448, y + 13);
      c.stroke();
      c.fillStyle = done[id] ? '#27715c' : '#67472e';
      c.font = 'bold 38px sans-serif';
      c.fillText((done[id] ? '☑   ' : '□   ') + desc, 30, y);
    }
  });
}
