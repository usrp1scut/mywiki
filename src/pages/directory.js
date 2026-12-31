import React, {useEffect} from 'react';
import Head from '@docusaurus/Head';

// Keep old /directory/#skill-tree and /directory/#daily-poetry bookmarks.
export default function Directory() {
  useEffect(() => {
    window.location.replace('/' + window.location.search + window.location.hash);
  }, []);
  return (
    <>
      <Head><meta name="robots" content="noindex" /></Head>
      <a href="/">返回 Wiki 首页</a>
    </>
  );
}
