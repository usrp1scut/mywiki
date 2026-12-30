import React, {useEffect, useRef, useState} from 'react';
import {activities} from '../activities';
import {readProgress} from '../progress.mjs';
import Note from './Note';
import styles from './Room.module.css';

const items = Object.entries(activities);

export default function Room({model, poster, openActivity, href, showNote = false}) {
  const canvas = useRef(null),
    pins = useRef({}),
    scene = useRef(null);
  const [mode, setMode] = useState('loading');
  const [progress, setProgress] = useState({});
  const [hover, setHover] = useState(null);
  const [lit, setLit] = useState(true);
  const [day, setDay] = useState(false);
  const [note, setNote] = useState(false);
  const startButton = useRef(null);
  const fromPin = useRef(null);
  const [entering, setEntering] = useState(null);
  const [viewId, setViewId] = useState('');
  const count = Object.keys(progress).length;

  function pick(id) {
    if (id === 'lamp') setLit((on) => !on);
    else if (id === 'note') setNote(true);
    else openActivity(id);
  }
  useEffect(() => {
    if (showNote && count === items.length) setNote(true);
  }, [showNote, count]);

  useEffect(() => {
    if (viewId && fromPin.current) {
      startButton.current?.focus({preventScroll: true});
      fromPin.current = null;
    }
  }, [viewId]);

  useEffect(() => {
    const surface = canvas.current;
    const completed = readProgress();
    setProgress(completed);
    let stopped = false;
    function dispose() {
      stopped = true;
      scene.current?.dispose();
      scene.current = null;
      surface.removeEventListener('webglcontextlost', fallback);
    }
    function fallback() {
      if (stopped) return;
      dispose();
      setMode('flat');
      setViewId('');
      setHover(null);
      setEntering(null);
    }
    async function load() {
      if (!window.WebGL2RenderingContext || !model) return fallback();
      const {createRoom} = await import('./scene');
      if (stopped) return;
      const view = await createRoom({
        canvas: surface,
        model,
        progress: completed,
        pins: pins.current,
        pick,
        hover: setHover,
        onApproach: setEntering,
        onView: (id) => {
          setViewId(id);
          setEntering(null);
        },
      });
      if (stopped) return view.dispose();
      scene.current = view;
      setDay(view.day);
      setMode('ready');
    }
    surface.addEventListener('webglcontextlost', fallback);
    load().catch(fallback);
    return dispose;
  }, [model]);
  useEffect(() => {
    scene.current?.setLamp(lit);
  }, [lit, mode]);
  const ready = mode === 'ready';
  const inspected = activities[viewId];
  const highlighted = hover || viewId;
  return (
    <div
      className={styles.room}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !note && (viewId || entering)) {
          scene.current?.reset();
          canvas.current.focus({preventScroll: true});
        }
      }}
    >
      <header className={styles.heading}>
        <div>
          <h1>Jacob 的书房</h1>
          <p>
            深圳，雨刚停。{day ? '窗外天亮了。' : '窗外还亮着几盏灯。'}
            {count === 3
              ? '三件事都办妥了，留张小记吧。'
              : count
                ? `交接条上还剩 ${3 - count} 件事。`
                : '挑一件试试，做完三件能留下今夜小记。'}
          </p>
        </div>
        <button className={styles.memo} data-ready={count === 3} onClick={() => setNote(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3" />
          </svg>
          {count === 3 ? '翻开今夜小记' : '交接条'} <span>{count} / 3</span>
        </button>
      </header>
      <div className={styles.stage} data-mode={mode} data-entering={!!entering}>
        {!ready && <img src={poster} alt="书桌左边是透明树莓派时钟，中间是结算告警，右侧放着网线测线仪。" />}
        <canvas
          ref={canvas}
          tabIndex={ready ? 0 : -1}
          aria-label={
            inspected
              ? inspected.title + '特写。按回车进入，按 Escape 返回全景。'
              : '三维书桌。拖动或用方向键观察，Home 复位。也可以使用下方三个入口。'
          }
        />
        {items.map(([id, item], i) => (
          <button
            key={id}
            className={styles.pin}
            data-id={id}
            data-active={hover === id}
            aria-label={(ready ? '靠近' : '进入') + item.title + (progress[id] ? '，已完成' : '')}
            ref={(node) => {
              pins.current[id] = node;
            }}
            onClick={() => {
              if (!scene.current) return pick(id);
              fromPin.current = id;
              scene.current.enter(id);
            }}
            disabled={!!entering}
            hidden={!!viewId && ready}
          >
            <span>{progress[id] ? '✓' : '0' + (i + 1)}</span>
            <em>{item.entry}</em>
          </button>
        ))}
      </div>
      <div className={styles.toolbar}>
        {inspected ? (
          <section className={styles.preview} aria-label="物件特写">
            <span role="status">
              {inspected.title}　<small>{progress[viewId] ? '已完成' : inspected.duration}</small>
            </span>
            <button ref={startButton} onClick={() => pick(viewId)}>
              {inspected.entry} →
            </button>
          </section>
        ) : (
          <span role="status">
            {mode === 'loading'
              ? '正在布置书桌…'
              : mode === 'flat'
                ? '平面模式 · 点编号或下方标题开始'
                : hover === 'lamp'
                  ? lit
                    ? '点击台灯关灯'
                    : '点击台灯开灯'
                  : hover === 'note'
                    ? '点击交接条'
                    : entering
                      ? '正在靠近…'
                      : activities[hover]
                        ? '点一下看特写 · ' + activities[hover].entry
                        : '拖动观察 · 点物件看特写 · 下方可直接开始'}
          </span>
        )}
        {ready && (
          <div>
            <select
              aria-label="观察视角"
              value={viewId}
              disabled={!!entering}
              onChange={(e) => scene.current.inspect(e.target.value)}
            >
              <option value="">书桌全景</option>
              <option value="clock">时钟特写</option>
              <option value="on-call">显示器特写</option>
              <option value="cable">测线仪特写</option>
            </select>
            <button aria-pressed={lit} onClick={() => pick('lamp')}>
              {lit ? '关灯' : '开灯'}
            </button>
            <button
              onClick={() => {
                scene.current.reset();
              }}
            >
              {viewId ? '返回全景' : '视角复位'}
            </button>
          </div>
        )}
      </div>
      <nav className={styles.choices} aria-label="书桌上的三件事">
        {items.map(([id, item], i) => (
          <a
            key={id}
            href={href(id)}
            data-active={highlighted === id}
            onClick={(e) => {
              if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
              e.preventDefault();
              openActivity(id);
            }}
            onMouseEnter={() => setHover(id)}
            onMouseLeave={() => setHover(null)}
          >
            <small>
              0{i + 1}　{progress[id] ? '本次已完成' : item.duration}
            </small>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <strong>{item.entry} →</strong>
          </a>
        ))}
      </nav>
      {note && <Note progress={progress} openActivity={openActivity} close={() => setNote(false)} />}
    </div>
  );
}
