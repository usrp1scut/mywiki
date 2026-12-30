import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import styles from './Page.module.css';

import {activities} from './activities';
import useGameProgress from './useGameProgress';

export default function StudyPage({activity, children}) {
  const current = activities[activity];
  const {next, complete, count, finished, label, done} = useGameProgress(activity);
  const destination = finished ? '/study?note=1' : next ? '/study/' + next : '/study';
  return (
    <Layout
      title={current?.title ?? 'Jacob 的书房'}
      description={
        current?.description ?? '转动树莓派钟，排查结算告警，修好一根网线。探索雨后深圳的一张书桌。'
      }
    >
      <main className={styles.page}>
        {current && (
          <nav className={styles.bar} aria-label="书房导航">
            <Link to="/study">← 回到书房</Link>
            <Link to={current.note}>原笔记 · {current.label}</Link>
          </nav>
        )}
        {current ? children(complete) : children}
        {current && (
          <nav className={styles.continue} aria-label="书房进度" data-done={done}>
            <span role="status">
              {finished ? '✓ 三件事都完成了' : done ? '✓ 已记在交接条上' : '交接条'}
              <small>{count} / 3</small>
            </span>
            <Link to={destination}>{label} →</Link>
          </nav>
        )}
        {current && (
          <div className={styles.foot}>
            {activity === 'clock' ? (
              <span>Raspberry Pi 3B+ · 3.5″ LCD · MagicMirror²</span>
            ) : activity === 'cable' ? (
              <Link to="/docs/网络/RJ45网线布线速查#t568a-与-t568b-线序">查看 T568B 线序表</Link>
            ) : (
              <Link to="/docs/SRE/SRE核心指标#sli用用户体验衡量实际表现">延伸阅读 · 用用户体验衡量服务</Link>
            )}
          </div>
        )}
      </main>
    </Layout>
  );
}
