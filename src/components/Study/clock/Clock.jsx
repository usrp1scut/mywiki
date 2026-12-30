import React, {useEffect, useRef, useState} from 'react';
import {poems, initialPoem} from './poems';
import {drawClock} from './face.js';
import styles from './Clock.module.css';

const modules = [
  [
    'clock',
    '时钟',
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6v6l4 2" />
    </>,
  ],
  [
    'poem',
    '诗词',
    <>
      <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
    </>,
  ],
  [
    'calendar',
    '日历',
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4m8-4v4M3 10h18M8 15h2m4 0h2" />
    </>,
  ],
  [
    'newsfeed',
    '资讯',
    <>
      <path d="M3 4h14v14a2 2 0 0 0 4 0V8h-4M3 4v14q0 2 2 2h14M7 9h6M7 13h6M7 16h3" />
    </>,
  ],
  [
    'weather',
    '天气',
    <>
      <path d="M6 19a4 4 0 0 1-1-7.9 6 6 0 0 1 11.7-1A4.5 4.5 0 1 1 17 19Z" />
    </>,
  ],
  [
    'stats',
    '监控',
    <>
      <path d="M2 13h5l3-9 4 16 3-7h5" />
    </>,
  ],
];
const original = ['clock', 'calendar', 'weather', 'newsfeed'];
const start = ['clock', 'weather', 'poem'];
function check(active) {
  const count = original.filter((id) => active.has(id)).length;
  if (count === original.length) return '';
  const hints = {
    clock: '看看左上角。',
    calendar: '留意左下角的假期。',
    weather: '右边的数字有度数。',
    newsfeed: '最下方有一条标题。',
  };
  return '找对了 ' + count + ' 个。' + hints[original.find((id) => !active.has(id))];
}

export default function Clock({model, photo, onComplete}) {
  const [active, setActive] = useState(() => new Set(start));
  const [result, setResult] = useState('');
  const [compare, setCompare] = useState(false);
  const [mode, setMode] = useState('loading');
  const [stage, setStage] = useState('puzzle');
  const [message, setMessage] = useState('');
  const [poem, setPoem] = useState(initialPoem);
  const screen = useRef(null),
    device = useRef(null),
    slider = useRef(null),
    view = useRef(null);
  const live = stage === 'today';
  const visible = !compare && mode === '3d';

  useEffect(() => {
    const canvas = device.current;
    let disposed = false;
    function fallback() {
      view.current?.dispose();
      view.current = null;
      if (!disposed) setMode('flat');
    }
    canvas.addEventListener('webglcontextlost', fallback);
    async function load() {
      if (!model || !window.WebGL2RenderingContext) return fallback();
      const {createView} = await import('./view.js');
      if (disposed) return;
      const instance = await createView(canvas, screen.current, slider.current, model);
      if (disposed) return instance.dispose();
      view.current = instance;
      setMode('3d');
    }
    load().catch(fallback);
    return () => {
      disposed = true;
      canvas.removeEventListener('webglcontextlost', fallback);
      fallback();
    };
  }, [model]);

  useEffect(() => {
    function update() {
      if (compare || document.hidden) return;
      const text = drawClock(screen.current, active, live, poems[poem], message);
      device.current.setAttribute('aria-description', text);
      view.current?.update();
    }
    update();
    document.addEventListener('visibilitychange', update);
    const timer = live && !compare ? setInterval(update, 1000) : undefined;
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [active, live, poem, message, compare, mode]);

  function changeStage(next) {
    setCompare(false);
    view.current?.reset();
    setStage(next);
    if (next === 'puzzle') {
      setActive(new Set(start));
      setPoem(initialPoem);
      setMessage('');
      setResult('');
    }
  }

  const remaining = original.length - active.size;
  const photoToggle = (
    <button id="compare" aria-pressed={compare} onClick={() => setCompare(!compare)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6.5h4L9 4h6l2 2.5h4v13H3z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
      {compare ? '回到时钟' : '看原照'}
    </button>
  );

  function verify() {
    if (remaining !== 0) return;
    setCompare(false);
    const error = check(active);
    if (error) return setResult(error);
    changeStage('restored');
    onComplete?.({today: false, poem});
  }

  function save() {
    setCompare(false);
    drawClock(screen.current, active, live, poems[poem], message);
    const link = document.createElement('a');
    link.download = '树莓派诗钟.png';
    link.href = screen.current.toDataURL('image/png');
    link.click();
  }

  return (
    <div className={styles.layout}>
      <section className={styles.intro}>
        <h1>勿扔！有用。</h1>
        <p>夫人收拾屋子，翻出一块差点被扔掉的树莓派。我给它装了块小屏幕，做成了桌面时钟。</p>
      </section>
      <figure>
        <div className={styles.stage}>
          <div className={styles.viewport} hidden={!visible}>
            <canvas
              ref={device}
              id="device"
              tabIndex={0}
              aria-label="树莓派桌面时钟。拖动或按方向键旋转，按 Home 复位。"
            />
          </div>
          <canvas
            hidden={visible || compare}
            className={styles.face}
            id="screen"
            ref={screen}
            width="960"
            height="600"
            role="img"
            aria-label="时钟屏幕"
          />
          <img
            hidden={!compare}
            src={photo}
            alt="2023 年实物。左上是时钟，右边是天气，下方有节假日日历和一行资讯。"
          />
        </div>
        <figcaption>
          {stage !== 'puzzle' && photoToggle}
          <div className={styles.controls} hidden={!visible}>
            <label htmlFor="spread">拆开看</label>
            <input type="range" id="spread" ref={slider} min="0" max="100" defaultValue="0" />
            <button id="reset" onClick={() => view.current?.reset()}>
              视角复位
            </button>
          </div>
          {!visible && (
            <span>
              {compare
                ? '2023/09/24 · 20:52:04'
                : mode === 'loading'
                  ? '正在载入模型…'
                  : '平面模式 · 可照常挑战'}
            </span>
          )}
        </figcaption>
      </figure>
      <section className={styles.play} aria-label="时钟设置">
        {stage === 'puzzle' ? (
          <>
            <div className={styles.puzzleTitle}>
              <h2>找回照片里的四个模块</h2>
              {photoToggle}
            </div>
            <p>对照那晚的照片，点下面的模块切换开关。</p>
            <div className={styles.choices}>
              {modules.map(([id, label, icon]) => (
                <button
                  id={id}
                  key={id}
                  aria-pressed={active.has(id)}
                  onClick={() => {
                    const next = new Set(active);
                    next.has(id) ? next.delete(id) : next.add(id);
                    setActive(next);
                    setResult('');
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {icon}
                  </svg>
                  {label}
                  <svg className={styles.tick} viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m2 8 4 4 8-8" />
                  </svg>
                </button>
              ))}
            </div>
            <div className={styles.actions}>
              <button className={styles.primary} id="check" disabled={remaining !== 0} onClick={verify}>
                核对配置
              </button>
              <button
                disabled={!active.size}
                onClick={() => {
                  setActive(new Set());
                  setResult('');
                }}
              >
                清空重选
              </button>
              <span role="status">
                {result ||
                  (remaining > 0
                    ? `还差 ${remaining} 个模块`
                    : remaining < 0
                      ? `请关掉 ${-remaining} 个模块`
                      : '已选 4 个，可以核对了。')}
              </span>
            </div>
          </>
        ) : (
          <>
            <h2 role="status">{live ? '这只钟现在归你了。' : '钟回到了那天晚上。'}</h2>
            <p>
              {live
                ? '时钟已对准你的本地时间。换一首诗，或为此刻留句话。'
                : '2023 年 9 月 24 日，20:52。深圳还有 32.5°C，离中秋放假只剩五天。'}
            </p>
            {live && (
              <label className={styles.message}>
                留一句话在钟上
                <input
                  id="line"
                  maxLength={18}
                  placeholder="留空显示首页诗词"
                  autoComplete="off"
                  value={message}
                  onChange={(e) => {
                    setCompare(false);
                    setMessage(e.target.value);
                  }}
                />
              </label>
            )}
            <div className={styles.actions}>
              <button
                className={styles.primary}
                id="today"
                onClick={() => {
                  changeStage(live ? 'restored' : 'today');
                  onComplete?.({today: !live, poem});
                }}
              >
                {live ? '回到 2023' : '让钟走到今天'}
              </button>
              {live && (
                <>
                  <button
                    id="next"
                    onClick={() => {
                      const next = (poem + 1) % poems.length;
                      setCompare(false);
                      setMessage('');
                      setPoem(next);
                      onComplete?.({today: true, poem: next});
                    }}
                  >
                    换一首
                  </button>
                  <button id="save" onClick={save}>
                    保存钟面
                  </button>
                </>
              )}
              <button id="retry" onClick={() => changeStage('puzzle')}>
                重新挑战
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
