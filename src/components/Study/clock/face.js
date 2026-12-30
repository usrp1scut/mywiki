const pad = value => String(value).padStart(2, '0');
export function drawClock(screen, active, live, p, message) {
  const ctx = screen.getContext('2d');
  const now = live ? new Date() : new Date(2023, 8, 24, 20, 52, 4);
  const date = '周' + '日一二三四五六'[now.getDay()] + '  ' + now.getFullYear() + '/' + pad(now.getMonth()+1) + '/' + pad(now.getDate());
  const time = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const lines = [];
  function text(str, x, y, size, color = '#e3f5ff', width = 878, serif = false) {
    ctx.fillStyle = color;
    ctx.font = '500 ' + size + 'px ' + (serif ? '"Songti SC",serif' : '"Helvetica Neue",Arial,"PingFang SC",sans-serif');
    ctx.fillText(str, x, y, width);
    lines.push(str);
  }
  const bg = ctx.createLinearGradient(0, 0, 740, 660);
  bg.addColorStop(0, live ? '#11483f' : '#153990');
  bg.addColorStop(.7, live ? '#062820' : '#081940');
  bg.addColorStop(1, '#030b17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 600);
  const blue = live ? '#9cede0' : '#88c9ff';
  if (live || active.has('clock')) {
    text(date, 46, 78, 49, blue);
    text(time, 38, 226, 165);
    text(pad(now.getSeconds()), 460, 165, 74, blue);
  }
  if (!live && active.has('weather')) {
    text('深圳   东南风', 654, 73, 37, blue);
    text('32.5°', 634, 186, 104);
    text('体感  39.5°', 685, 240, 36, blue);
  }
  ctx.fillStyle = blue;
  ctx.fillRect(44, 278, 872, 2);
  if (live) {
    const phrase = message.trim();
    text(phrase || p.content.split('\n')[0], 46, 416, 62, '#edfffa', 862, true);
    text(phrase ? '此刻的留言' : p.author + '  《' + p.title + '》', 46, 514, 35, blue);
  } else {
    if (active.has('calendar')) {
      text('节假日', 46, 330, 33, blue);
      ['中秋节、国庆节     9月29日','假期第 2 天          9月30日','假期第 3 天         10月01日'].forEach((s,i) => text(s, 46, 376+i*44, 33, '#cae6ff', 449));
    }
    if (active.has('weather')) {
      ['今天     32.5°   28.1°','周一     32.6°   27.2°','周二     32.5°   26.9°'].forEach((s,i) => text(s, 586, 376+i*44, 33, '#cae6ff', 333));
    }
    if (active.has('stats')) text('模拟  CPU 24%  RAM 46%', 532, 330, 32, blue, 390);
    if (active.has('poem') && !active.has('calendar')) {
      text('明月松间照，', 48, 373, 48, '#e2f4ff', 434, true);
      text('清泉石上流。', 48, 446, 48, '#e2f4ff', 434, true);
    }
    if (active.has('newsfeed')) text('资讯   TCP 协议的秘密武器 · 流量控制与拥塞控制', 45, 556, 39, '#e2f4ff', 862);
    if (active.has('poem') && active.has('calendar')) text('明月松间照', 235, 330, 32, blue);
    if (!active.size) text('尚未启用模块', 46, 390, 54, blue);
  }
  const description = lines.join('，');
  screen.setAttribute('aria-label', description);
  return description;
}
