import React, {useEffect, useMemo, useState} from 'react';
import {dailyPoem} from '../../experiments/yunyuan/src/daily.mjs';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useGlobalData from '@docusaurus/useGlobalData';
import styles from './styles.module.css';
import SiteSearchForm from '@site/src/components/SiteSearchForm';
import SkillTree from '@site/src/components/SkillTree';

const quickNav = [
  {label: '知识库', to: '/docs', desc: '运维文档、速查与排障经验'},
  {label: '博客', to: '/blog', desc: '云原生、安全响应与架构实践'},
  {label: '开源周报', to: '/weekly', desc: '每周 GitHub Trending 项目拆解'},
  {label: '工具箱', to: '/tools', desc: '20 款本地开发与运维工具'},
  {label: '生活指南', to: '/life', desc: '高性价比人生指南全文查阅'},
  {label: '关于我', to: '/about', desc: '技术方向、认证与联系方式'},
];

const noteLinks = [
  {label: 'Linux', anchor: 'linux'},
  {label: 'Windows', anchor: 'windows'},
  {label: '网络', anchor: '网络'},
  {label: 'Kubernetes', anchor: '容器-kubernetes'},
  {label: 'Nginx', anchor: 'nginx'},
  {label: 'MySQL', anchor: '数据库-mysql'},
  {label: 'Oracle', anchor: '数据库-oracle'},
  {label: 'Ceph', anchor: 'ceph'},
];

function GardenEntry() {
  const [verse, setVerse] = useState({first: '行到水穷处', second: '坐看云起时', href: '/garden/#systems/233'});
  useEffect(() => {
    const controller = new AbortController();
    const cacheKey = 'yunyuan.daily.v1';
    let timer, book;
    function refresh() {
      if (!book || controller.signal.aborted) return;
      clearTimeout(timer);
      const now = new Date();
      setVerse(dailyPoem(book, now));
      timer = setTimeout(refresh, new Date(now).setHours(24, 0, 0, 20) - now);
    }
    function onVisible() {
      if (!document.hidden) refresh();
    }
    try {
      const cached = window.sessionStorage?.getItem(cacheKey);
      if (cached) { book = JSON.parse(cached); refresh(); }
    } catch {}
    if (!book) {
      fetch('/garden/daily.json', {signal: controller.signal}).then(r => r.ok && r.json())
        .then(data => {
          if (!data) return;
          book = data;
          try { window.sessionStorage?.setItem(cacheKey, JSON.stringify(data)); } catch {}
          refresh();
        })
        .catch(() => {}); // The fallback couplet links to Wang Wei even offline.
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return (
    <div id="daily-poetry" className={styles.gardenEntry}>
      <div className={styles.inscription}>
        <h2>咫尺云园</h2>
        <p><a href={verse.href} title="读今日题诗" aria-label={`每日一诗，${verse.first}，${verse.second}`}>{verse.first}<br />{verse.second}</a></p>
        <span aria-hidden="true">诗境</span>
      </div>
      <svg className={styles.sky} viewBox="0 0 180 72" fill="none" aria-hidden="true">
        <circle cx="147" cy="34" r="23" fill="currentColor" />
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
          <path d="M5 48q5-1 7 3 2-5 8-6M30 33q8-2 12 4 3-8 13-10M72 40q6 0 8 4 1-4 7-6M58 19q3 0 5 2 1-3 6-4" />
        </g>
      </svg>
      <div className={styles.gardenPainting} aria-hidden="true" />
      <a href="/garden/" className={styles.gardenPortal} aria-label="咫尺云园，入园赏诗"><strong className={styles.gardenCaption}>
        入园赏诗
        <svg width="32" height="16" viewBox="0 0 32 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
          <path d="M2 8h27m-6-5 6 5-6 5" />
        </svg>
      </strong></a>
    </div>
  );
}

function Home() {
  const {siteConfig = {}} = useDocusaurusContext();
  const globalData = useGlobalData();
  const recentBlogData = globalData['recent-blog-posts']?.default;

  const featuredPosts = useMemo(() => {
    const posts = recentBlogData?.featuredPosts ?? recentBlogData?.recentPosts ?? [];
    return posts.slice(0, 5).map((post) => ({
      title: post.title,
      summary: post.description || '点击查看完整文章内容。',
      to: post.permalink,
      date: post.date || '',
      tags: post.tags ?? [],
    }));
  }, [recentBlogData]);

  const recentWeekly = useMemo(() => {
    const posts = recentBlogData?.recentWeekly ?? [];
    return posts.map((post) => ({
      title: post.title,
      to: post.permalink,
      date: post.date || '',
    }));
  }, [recentBlogData]);

  useEffect(() => {
    // Only open the legacy route map for old garden bookmarks.
    const controller = new AbortController();
    let routes;
    const followBookmark = async () => {
      const hash = window.location.hash.slice(1);
      if (!hash || document.getElementById(hash)) return;
      const [, scene, page] = hash.match(/^garden\/([a-z]+)\/?(.*)$/) || [];
      if (scene && !page) {
        window.location.replace('/garden/#' + scene);
        return;
      }
      if (!scene && !/^(doc\/|post\/|tool\/|lookup$|weekly$|blog$|notes$|tools$|http$|calc$|subnet$|rj45$|osi$|play$|send$|about$)/.test(hash)) return;
      try {
        const [id, section] = decodeURI(scene ? page : hash).split('?at=');
        if (/^tool\/[-a-z]+$/.test(id)) {
          window.location.replace('/tools#' + id.slice(5));
          return;
        }
        routes ??= fetch('/garden/bookmarks.json', {signal: controller.signal}).then((r) => r.json());
        const links = await routes;
        if (controller.signal.aborted || window.location.hash.slice(1) !== hash) return;
        if (Object.hasOwn(links, id)) {
          window.location.replace(links[id] + (section ? '#' + section : ''));
        } else if (scene || id === 'play' || id === 'send') {
          window.location.replace('/garden/#' + (scene || 'network'));
        }
      } catch {
        // A malformed or offline bookmark must leave the native Wiki usable.
        routes = null;
      }
    };
    followBookmark();
    window.addEventListener('hashchange', followBookmark, {signal: controller.signal});
    return () => controller.abort();
  }, []);

  return (
    <Layout title={siteConfig.title} description="聚焦运维、云原生、安全响应与知识沉淀">
      <main>
        <header className={styles.cover}>
          <div className={styles.hero}>
            <div className={styles.heroContent}>
              <h1>{siteConfig.title}</h1>
              <p className={styles.subtitle}>
                这是我的运维笔记本。为了避免遗忘，便于查阅。
              </p>
              <SiteSearchForm id="home-note-query" className={styles.noteSearch} compact />
              <nav className={styles.noteLinks} aria-label="笔记直达">
                {noteLinks.map(({label, anchor}) => (
                  <Link key={anchor} to={`/docs/#notes-${anchor}`}>{label}</Link>
                ))}
              </nav>
              <div className={styles.heroActions}>
                <Link to="/docs">浏览全部笔记 <span aria-hidden="true">→</span></Link>
                <a href="#skill-tree">探索技能树 <span aria-hidden="true">↓</span></a>
                <Link to="/blog">看实战博客 <span aria-hidden="true">→</span></Link>
              </div>
            </div>
            <GardenEntry />
          </div>
        </header>

        <div className={styles.page}>
          <SkillTree />

          <section className={styles.section}>
            <div className={styles.sectionTitle}>
              <h2 className={styles.hanTitle}>精选实战</h2>
              <Link to="/blog" className={styles.inlineLink}>
                全部博客 →
              </Link>
            </div>
            <div>
              {featuredPosts.map((post) => (
                <article key={post.to} className={styles.recentPost}>
                  <div className={styles.postMeta}>
                    {post.date && <time dateTime={post.date}>{post.date}</time>}
                    {post.tags.length > 0 && (
                      <span className={styles.postTags}>{post.tags.join(' · ')}</span>
                    )}
                  </div>
                  <h3><Link to={post.to}>{post.title}</Link></h3>
                  <p>{post.summary}</p>
                </article>
              ))}
            </div>
          </section>

          {recentWeekly.length > 0 && (
            <section className={styles.section}>
              <div className={styles.sectionTitle}>
                <h2 className={styles.hanTitle}>开源周报</h2>
                <Link to="/weekly" className={styles.inlineLink}>
                  查看全部周报 →
                </Link>
              </div>
              <ul className={styles.weeklyList}>
                {recentWeekly.map((post) => (
                  <li key={post.to} className={styles.weeklyItem}>
                    {post.date && <time dateTime={post.date}>{post.date}</time>}
                    <Link to={post.to}>{post.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={styles.section}>
            <h2 className={styles.hanTitle}>快捷导航</h2>
            <nav className={styles.quickNav} aria-label="快捷导航">
              {quickNav.map((item) => {
                const Wrapper = item.to ? Link : 'a';
                const linkProps = item.to ? {to: item.to} : {href: item.href};
                return (
                  <Wrapper key={item.label} className={styles.quickNavItem} {...linkProps}>
                    <strong className={styles.quickNavLabel}>{item.label}</strong>
                    <span className={styles.quickNavDesc}>{item.desc}</span>
                  </Wrapper>
                );
              })}
            </nav>
          </section>
        </div>
      </main>
    </Layout>
  );
}

export default Home;
