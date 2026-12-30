import React, {useEffect} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {activities} from './activities';
import styles from './StudyEntry.module.css';

const prompts = {
  clock: '照片里的钟停在 20:52。你能找出当时开启的四个模块，再给今天的自己留一句话吗？',
  'on-call': '结算延迟从 180 毫秒升到 2.4 秒。挑一条慢请求，对照链路和日志，查清时间花在了哪一步。',
  cable: '两端都支持千兆，接上这根线却只有百兆。拿起测线仪，翻看水晶头，修好后再测一次。',
};

// Code blocks, photos and Mermaid diagrams can change the article's height
// after the router has already scrolled to the linked section.
function useNoteAnchor(note) {
  useEffect(() => {
    const id = note?.split('#')[1];
    if (!id || location.hash !== '#' + encodeURIComponent(id) || !window.ResizeObserver) return;
    const heading = document.getElementById(id);
    const article = heading?.closest('article');
    if (!article) return;

    const controller = new AbortController();
    const observer = new ResizeObserver(() => {
      if (location.hash === '#' + encodeURIComponent(id)) {
        heading.scrollIntoView({behavior: 'instant', block: 'start'});
      }
    });
    function stop() {
      observer.disconnect();
      controller.abort();
      window.clearTimeout(timeout);
    }
    const timeout = window.setTimeout(stop, 5000);
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'hashchange', 'popstate']) {
      window.addEventListener(event, stop, {passive: true, signal: controller.signal});
    }
    observer.observe(article);
    return stop;
  }, [note]);
}

// Keep this module independent of the games. A regular link avoids route
// prefetching when a reader scrolls past the exercise or hovers over it.
export default function StudyEntry({activity}) {
  const item = activities[activity];
  const href = useBaseUrl(activity ? `/study/${activity}` : '/study');
  useNoteAnchor(item?.note);

  return (
    <aside className={styles.entry} aria-label={item ? `书房练习 · ${item.title}` : 'Jacob 的书房'}>
      {item ? (
        <div>
          <div className={styles.meta}>
            <strong>{item.title}</strong>
            <span>书房练习 · {item.duration}</span>
          </div>
          <p className={styles.lead}>{prompts[activity]}</p>
        </div>
      ) : (
        <>
          <svg
            className={styles.desk}
            viewBox="0 0 122 74"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 59h114M10 59v11m102-11v11M9 53h14l3 6H6zM15 53V17q0-9 9-9h5" />
            <path d="M23 19q0-12 8-12t8 12zM27 23h8" />
            <rect x="42" y="14" width="54" height="34" rx="2" />
            <path d="M65 48v7h8v-7M57 55h24M46 39h46M49 33l6-6 6 3 8-7 6 6 8-4 6 3" />
            <rect x="25" y="42" width="23" height="16" rx="2" fill="var(--surface-reading)" />
            <path d="M30 48h5m4 0h4m-13 5h11m59-8h14l-2 14h-10zM107 45q-10-3-8-12 9 1 8 12 0-12 9-15 1 11-9 15" />
          </svg>
          <p className={styles.lead}>
            我把三篇笔记搬到了同一张书桌上。你可以拆开那只差点被扔掉的树莓派钟，排查一次凌晨告警，或修好一根网线。
          </p>
        </>
      )}
      <a className={styles.link} href={href}>
        {item ? item.entry : '逛逛我的 3D 书房'} <span aria-hidden="true">→</span>
      </a>
    </aside>
  );
}
