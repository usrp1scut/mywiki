const path = require('node:path');
const {writeFile} = require('node:fs/promises');
const {buildSkillTree} = require('./skill-tree/data');
const {buildRecentPosts} = require('./recent-blog-posts');
const {execFile} = require('node:child_process');
const run = require('node:util').promisify(execFile);

// Use Docusaurus's rendered HTML, including MDX, instead of maintaining a
// second Markdown parser or an independently exported catalog.
module.exports = function gardenHome({siteDir, siteConfig, generatedFilesDir, outDir}) {
  const garden = path.join(siteDir, 'experiments/yunyuan');
  const builder = path.join(garden, 'garden-build.mjs');
  const source = path.join(generatedFilesDir, 'yunyuan.json');
  let manifest;
  return {
    name: 'poetry-garden',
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
      // The old standalone lab can still read its own Docusaurus snapshot.
      if (output === path.join(garden, 'dist/wiki')) return;
      const {stdout} = await run(process.execPath, [
        builder, path.join(output, 'garden'), source,
      ], {cwd: siteDir});
      console.log(stdout.trim());
    },
    configureWebpack(_, isServer) {
      if (isServer || process.env.NODE_ENV !== 'development') return {};
      return {devServer: {
        setupMiddlewares(middlewares) {
          middlewares.unshift({
            name: 'poetry-garden',
            middleware(req, res, next) {
              if (req.path === '/garden') return res.redirect('/garden/');
              if (!/^\/garden\/(?:index\.html|daily\.json|bookmarks\.json|poetry-license\.txt|garden-assets\/[a-z]+-[a-f0-9]{16}\.(?:glb|js|css|jpg|json|woff2|mp3))?$/.test(req.path)) return next();
              return res.sendFile(req.path === '/garden/' ? 'garden/index.html' : req.path.slice(1), {root: outDir});
            },
          });
          return middlewares;
        },
      }};
    },
  };
};
