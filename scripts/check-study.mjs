// Check the generated site, including the anchors that Docusaurus derives
// from the Chinese headings. Run after yarn build.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const output = process.argv[2] || 'build';
const notes = {
  clock: '/docs/其他/树莓派实现桌面时钟#2配置',
  'on-call': '/docs/容器/EKS一体化可观测平台#十一grafana-中如何把三种信号连起来',
  cable: '/docs/网络/RJ45网线布线速查#线对与链路速度',
};
const [index] = JSON.parse(await readFile(path.join(output, 'search-index.json'), 'utf8'));
const indexed = new Set(index.documents.map(({u}) => decodeURI(u)));

async function page(route) {
  const html = await readFile(path.join(output, route, 'index.html'), 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main, `${route} has no main content`);
  const links = [...main.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(([, href]) => decodeURI(href));
  return {html, main, links};
}

async function checkReadingPage(route, target) {
  const {html, links} = await page(route);
  const entries = links.filter((href) => href === '/study' || href.startsWith('/study/'));
  assert.deepEqual(entries, target ? [target] : [], `Unexpected study links on ${route}`);
  assert.doesNotMatch(
    html,
    /<(?:img|source|link|script)\b[^>]*(?:src|href)="\/study\//,
    `Unexpected study resource on ${route}`,
  );
}

await checkReadingPage('/', null);
await checkReadingPage('/about', '/study');
const room = await page('/study');
let anchors = 0;
for (const [id, note] of Object.entries(notes)) {
  const route = '/study/' + id;
  const [article] = note.split('#');
  assert.ok(indexed.has(article), `Search index missing ${article}`);
  await checkReadingPage(article, route);
  assert.ok(room.links.includes(route), `Room missing ${route}`);
  const game = await page(route);
  for (const href of ['/study', note]) {
    assert.ok(game.links.includes(href), `${route} missing link to ${href}`);
  }
  for (const href of game.links.filter((link) => link.startsWith('/docs/') && link.includes('#'))) {
    const [doc, anchor] = href.split('#');
    assert.ok((await page(doc)).main.includes(`id="${anchor}"`), `Broken heading link ${href}`);
    anchors++;
  }
}
console.log(`Study links OK. Checked 4 entries, 3 indexed notes and ${anchors} section links.`);
