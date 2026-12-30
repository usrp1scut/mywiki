import {readFileSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';

const file = (name) => readFileSync(new URL(name, import.meta.url));
const inline = (name) => file(name).toString('base64');
const model = gzipSync(file('../../static/study/clock.glb'), {level: 9});

async function bundle({output, entry, title, note, caption, next, define = {}, license = ''}) {
  const {outputFiles} = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    minify: true,
    outfile: 'app.js',
    target: 'es2022',
    legalComments: 'inline',
    define,
  });
  const html = file('index.html')
    .toString()
    .replace('TITLE', title)
    .replace(
      'NOTE_LINK',
      note
        ? '<a href="https://xiebo.fun/docs/' + note + '" target="_blank" rel="noopener">读原笔记 ↗</a>'
        : '书房 · 离线版',
    )
    .replace('CAPTION', caption)
    .replace('OTHER_DEMO', next)
    .replace('/*TOKENS*/', () => file('../../src/css/design-tokens.css').toString())
    .replace(
      '/*STYLES*/',
      () => file('style.css').toString() + outputFiles.find((f) => f.path.endsWith('.css')).text,
    )
    .replace('LOGO', inline('../../static/img/wiki-mark.svg'))
    .replace('DARK_MARK', inline('../../static/img/wiki-mark-dark.svg'))
    .replace('/*APP*/', () =>
      outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script'),
    )
    .replace('<!-- LICENSE -->', () => license && '<!-- ' + license + ' -->');
  writeFileSync(output, html);
  console.log(output, {bytes: Buffer.byteLength(html), gzip: gzipSync(html).length});
}

await bundle({
  output: 'pi-clock.html',
  entry: 'clock.js',
  title: '勿扔！有用。 · 树莓派桌面时钟',
  note: '其他/树莓派实现桌面时钟#2配置',
  caption: 'Raspberry Pi 3B+ · 3.5″ LCD · MagicMirror²',
  next: '<a href="on-call.html">接手夜班 →</a>',
  license: file('../../node_modules/three/LICENSE').toString(),
  define: {
    PHOTO_DATA: JSON.stringify('data:image/jpeg;base64,' + inline('../../static/img/mm-2.jpg')),
    CLOCK_MODEL: JSON.stringify(model.toString('base64')),
  },
});

await bundle({
  output: 'on-call.html',
  entry: 'on-call.js',
  title: '凌晨 02:13 · 结算延迟告警',
  note: '容器/EKS一体化可观测平台#十一grafana-中如何把三种信号连起来',
  caption: '模拟值班 · 所有处置仅影响本页',
  next: '<a href="pi-clock.html">复原时钟 →</a>',
});

await bundle({
  output: 'study.html',
  entry: 'study.jsx',
  title: 'Jacob 的书房',
  caption: '所选诗句与通关结果仅在本次会话保留',
  next: '<a href="#desk">书房首页 ↑</a>',
  license: file('../../node_modules/three/LICENSE').toString(),
  define: {
    POSTER: JSON.stringify('data:image/jpeg;base64,' + inline('../../static/study/room.jpg')),
    PHOTO_DATA: JSON.stringify('data:image/jpeg;base64,' + inline('../../static/img/mm-2.jpg')),
    CLOCK_MODEL: JSON.stringify(model.toString('base64')),
  },
});
