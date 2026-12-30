import React, {useEffect, useRef} from 'react';
import {initialPoem, poems} from '../clock/poems';
import {activities} from '../activities';
import styles from './Room.module.css';

const repairs = {
  open_pin8: '重压远端的第 8 针，四对线恢复导通。',
  swap_remote: '换回远端第 7、8 针，八根线一一对应。',
  split_pair: '两端按 T568B 重新排线，消除了拆对。',
};

function ticket(progress) {
  const poem = poems[progress.clock.poem] || poems[initialPoem];
  const call = progress['on-call'];
  const date = new Date().toLocaleDateString('zh-CN', {year: 'numeric', month: 'long', day: 'numeric'});
  return [
    [date + '    /    JACOB 的书房', '今夜小记'],
    ['01    树莓派钟   ·   ' + poem.author + '《' + poem.title + '》', poem.content.split('\n')[0]],
    [
      '02    结算告警   ·   恢复至 ' +
        (call.p95 || 182) +
        ' ms' +
        (call.checked != null ? '   ·   核查 ' + call.checked + '/5' : ''),
      '取连接等了 2.1 秒，SQL 只用了 40 毫秒。',
      '回退连接池配置后，连续两个窗口达标。',
    ],
    ['03    网线复测   ·   1 Gbps', repairs[progress.cable.fault] || '修复接头，四对线通过复测。'],
  ];
}

function save(rows) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1110;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#123e3d';
  ctx.fillRect(0, 0, 1200, 1110);
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(42, 42, 1116, 1026);
  const font = '"Songti SC", "Noto Serif SC", serif';
  let y = 150;
  for (const [i, [title, ...lines]] of rows.entries()) {
    ctx.fillStyle = '#386059';
    ctx.font = '600 31px sans-serif';
    ctx.fillText(title, 114, y, 980);
    ctx.fillStyle = '#203e39';
    ctx.font = (i ? '500 44px ' : 'bold 82px ') + font;
    for (const line of lines) {
      y += i ? 70 : 108;
      ctx.fillText(line, 114, y, 980);
    }
    if (i < 3) {
      ctx.fillStyle = '#cdbd9f';
      ctx.fillRect(114, y + 63, 970, 2);
    }
    y += 146;
  }
  const link = document.createElement('a');
  link.download = '今夜小记.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function Note({progress, close, openActivity}) {
  const ref = useRef(null);
  const ready = Object.keys(progress).length === 3;
  const rows = ready && ticket(progress);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.note}
      aria-labelledby="memoTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <button className={styles.close} onClick={close} aria-label="关闭交接条">
          ×
        </button>
        <small>{ready ? rows[0][0] : '深圳   /   夜班'}</small>
        <h2 id="memoTitle">{ready ? '今夜小记' : '交接条'}</h2>
        {ready ? (
          rows.slice(1).map(([label, ...lines]) => (
            <section key={label}>
              <small>{label}</small>
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </section>
          ))
        ) : (
          <>
            <p>任选一件开始。做完三件，就能保存今夜小记。进度只留在这个标签页。</p>
            {Object.entries(activities).map(([id, activity]) => (
              <button key={id} className={styles.task} onClick={() => openActivity(id)}>
                <span>
                  {progress[id] ? '✓' : '○'}　{activity.entry}
                </span>
                <small>{progress[id] ? '再玩一次' : activity.duration} →</small>
              </button>
            ))}
          </>
        )}
        <button className={styles.save} onClick={ready ? () => save(rows) : close}>
          {ready ? '保存小记 PNG' : '回到书桌'}
        </button>
      </div>
    </dialog>
  );
}
