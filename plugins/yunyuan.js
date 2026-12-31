const path = require('node:path');
const {existsSync} = require('node:fs');
const {writeFile} = require('node:fs/promises');
const {buildSkillTree} = require('./skill-tree/data');
const {buildRecentPosts} = require('./recent-blog-posts');
const {execFile} = require('node:child_process');
const run = require('node:util').promisify(execFile);

// Use Docusaurus's rendered HTML, including MDX, instead of maintaining a
// second Markdown parser or an independently exported catalog.
module.exports = function gardenHome({siteDir, siteConfig, generatedFilesDir, outDir}) {
  const builder = path.join(siteDir, 'experiments/yunyuan/build.mjs');
  const source = path.join(generatedFilesDir, 'yunyuan.json');
  let manifest;
  return {
    name: 'yunyuan-home',
    allContentLoaded({allContent}) {
      const docs = allContent['docusaurus-plugin-content-docs'];
      const blogs = allContent['docusaurus-plugin-content-blog'];
      const current = ({loadedVersions}) =>
        (loadedVersions.find((v) => v.versionName === 'current') ?? loadedVersions[0]).docs;
      const pages = [];
      function add(items, kind) {
        for (const item of items) {
          const {id, title, description, permalink, tags, date, frontMatter, draft, unlisted} = item;
          if (draft || unlisted || frontMatter?.draft || frontMatter?.unlisted) continue;
          if (!kind && /^\/docs\/?$/.test(permalink)) continue;
          pages.push({id, title, description, permalink, tags, date, kind});
        }
      }
      const notes = current(docs.default);
      add(notes);
      add(current(docs.life), 'life');
      add(blogs.default.blogPosts.map((post) => post.metadata), 'blog');
      add(blogs.weekly.blogPosts.map((post) => post.metadata), 'weekly');
      manifest = {
        pages, branches: buildSkillTree(notes).branches, recent: buildRecentPosts(blogs),
        origin: siteConfig.url, navbar: siteConfig.themeConfig.navbar.items,
      };
    },
    async postBuild({outDir: output}) {
      await writeFile(source, JSON.stringify(manifest));
      const {stdout} = await run(process.execPath, [
        builder, '--site', output, source,
      ], {cwd: siteDir});
      console.log(stdout.trim());
    },
    configureWebpack(_, isServer) {
      if (isServer || process.env.NODE_ENV !== 'development') return {};
      // Serve just the built homepage on the dev origin. The Docusaurus
      // development server still handles content pages, HMR and search.
      return {devServer: {
        setupMiddlewares(middlewares) {
          middlewares.unshift({
            name: 'yunyuan-home',
            middleware(req, res, next) {
              const file = ['/', '/index.html'].includes(req.path) ? 'index.html'
                : /^\/garden-assets\/[a-z]+-[0-9a-f]{16}\.(js|css|json|glb|jpg)$/.test(req.path)
                  ? req.path.slice(1) : null;
              if (!file || !existsSync(path.join(outDir, 'garden-assets'))) return next();
              return res.sendFile(file, {root: outDir});
            },
          });
          return middlewares;
        },
      }};
    },
  };
};
