import math from 'remark-math';
import katex from 'rehype-katex';

// Both modes use semantic tokens, so syntax colors follow the surface immediately.
const readingPrismTheme = {
  plain: {color: 'var(--syntax-text)', backgroundColor: 'var(--surface-code)'},
  styles: [
    {types: ['comment', 'prolog', 'doctype', 'cdata'], style: {color: 'var(--syntax-comment)', fontStyle: 'normal'}},
    {types: ['punctuation', 'operator'], style: {color: 'var(--syntax-punctuation)'}},
    {types: ['keyword', 'atrule', 'attr-name', 'selector', 'tag'], style: {color: 'var(--syntax-keyword)'}},
    {types: ['function', 'class-name', 'builtin', 'deleted'], style: {color: 'var(--syntax-function)'}},
    {types: ['string', 'char', 'attr-value', 'regex', 'inserted'], style: {color: 'var(--syntax-string)'}},
    {types: ['number', 'boolean', 'constant', 'symbol'], style: {color: 'var(--syntax-number)'}},
    {types: ['variable', 'property', 'parameter'], style: {color: 'var(--syntax-variable)'}},
    {types: ['important', 'bold'], style: {fontWeight: 'bold'}},
    {types: ['italic'], style: {fontStyle: 'italic'}},
  ],
};

module.exports = {
  title: "Jacob's wiki",
  titleDelimiter: "|", // Defaults to `|`
  tagline: '',
  url: "https://xiebo.fun",
  baseUrl: "/",
  onBrokenLinks: "throw",
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: "throw",
    },
  },
  favicon: "img/favicon.svg",
  //organizationName: "linyuxuanlin", // Usually your GitHub org/user name.
  //projectName: "Wiki_Docusaurus", // Usually your repo name.
  i18n: {
    defaultLocale: "zh-CN",
    locales: ["zh-CN"],
  },
  themes: [
    '@docusaurus/theme-mermaid',
    // ... Your other themes.
    [
      require.resolve("@easyops-cn/docusaurus-search-local"),
      {
        // ... Your options.
        // `hashed` is recommended as long-term-cache of index file is possible.
        hashed: true,
        // For Docs using Chinese, The `language` is recommended to set to:
        // ```
        language: ["en", "zh"],
        indexDocs: true,
        indexBlog: true,
        docsRouteBasePath: ["docs", "life"],
        docsDir: ["docs", "life"],
        blogRouteBasePath: ["blog", "weekly"],
        blogDir: ["blog", "weekly"],
        searchContextByPaths: ["life"],
        explicitSearchResultPath: true,
        searchResultContextMaxLength: 100,
        highlightSearchTermsOnTargetPage: true,
        ignoreCssSelectors: ['[data-search-exclude]'],
        // ```
      },
    ],
  ],

  themeConfig: {
    // announcementBar: {
    //   id: 'relax',
    //   content:
    //     '欲买桂花同载酒，终不似，少年游。',
    //   backgroundColor: '#1fa588',
    //   textColor: '#000',
    //   isCloseable: true,
    // },
    docs: {
      sidebar: {
        hideable: true,
        autoCollapseCategories: false,
      },
    },

    footer: {      
      copyright: `Copyright © ${new Date().getFullYear()} <a href="https://xiebo.fun"> xiebo.fun </a> | <a href="https://beian.miit.gov.cn">粤ICP备2024327945号 </a> | Built with Docusaurus`,
    },
    
    prism: {
      theme: readingPrismTheme,
      darkTheme: readingPrismTheme,
      defaultLanguage: "bash",
      additionalLanguages: ['git','nginx','python','sql','yaml','go','powershell','batch','bash'],
    },
    

    //sidebarCollapsible: true, //默认折叠
    image: 'img/logo.png',

    
    colorMode: {
      // "light" | "dark"
      defaultMode: "dark",
      disableSwitch: false,
      respectPrefersColorScheme: true,

      // Dark/light switch icon options
    },

    navbar: {
      title: "Jacob's wiki",
      hideOnScroll: false,
      //style: 'primary',

      logo: {
        // The garden owns its document and history, including the scene hash.
        href: "pathname:///",
        target: "_self",
        alt: "Jacob 折页 J",
        src: "img/wiki-mark.svg",
        srcDark: "img/wiki-mark-dark.svg",
        width: 32,
        height: 32,
      },

      items: [
        {
          to: "docs",
          label: "知识库",
          position: "left",
        },
        {
          to: "blog",
          label: "博客",
          position: "left",
        },
        {
          to: "weekly",
          label: "开源周报",
          position: "left",
        },
        {
          to: "/tools",
          label: "工具箱",
          position: "left",
        },
        {
          type: "dropdown",
          label: "更多",
          position: "left",
          items: [
            {
              to: "/life",
              label: "生活指南",
            },
            {
              to: "/news",
              label: "资讯",
            },
            {
              to: "/sbti",
              label: "SBTI 测试",
            },
            {
              to: "/mbti",
              label: "MBTI 测试",
            },
          ],
        },
        {
          to: "/about",
          label: "关于",
          position: "right",
        },
        {
          href: "mailto:jacob@xiebo.fun",
          label: "联系我",
          position: "right",
        },
      ],
    },
  }, 
  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'life',
        path: 'life',
        routeBasePath: 'life',
        sidebarPath: require.resolve('./sidebars.life.js'),
        breadcrumbs: false,
        showLastUpdateAuthor: true,
        showLastUpdateTime: true,
        editUrl: 'https://github.com/usrp1scut/mywiki/tree/main',
      },
    ],
    [
      '@docusaurus/plugin-content-blog',
      {
        id: 'weekly',
        path: 'weekly',
        routeBasePath: 'weekly',
        blogTitle: '开源周报',
        blogDescription: '每周 GitHub Trending 热门项目观察与工程趋势拆解。',
        blogSidebarCount: 8,
        blogSidebarTitle: '最近周报',
        postsPerPage: 10,
        showReadingTime: false,
        editUrl: 'https://github.com/usrp1scut/mywiki/tree/main',
      },
    ],
    require.resolve('./plugins/font-assets'),
    require.resolve('./plugins/unicode-ssr'),
    require.resolve('./plugins/recent-blog-posts'),
    require.resolve('./plugins/skill-tree'),
    require.resolve('./plugins/blog-thumbnails'),
    require.resolve('./plugins/yunyuan'),
  ],
  presets: [
    [
      "@docusaurus/preset-classic",
      {
        docs: {
          sidebarCollapsible: true, //默认折叠
          //breadcrumbs: false,
          //routeBasePath: "/",
          sidebarPath: require.resolve("./sidebars.js"),
          showLastUpdateAuthor: true,
          showLastUpdateTime: true,
          editUrl: "https://github.com/usrp1scut/mywiki/tree/main",
          // include: ['**/*.md', '**/*.mdx'],
          // exclude: [
          //   '**/_*.{js,jsx,ts,tsx,md,mdx}',
          //   '**/_*/**',
          //   '**/*.test.{js,jsx,ts,tsx}',
          //   '**/__tests__/**',
          // ],
          remarkPlugins: [math],
          rehypePlugins: [katex],
        },
        blog: {
          blogTitle: '博客',
          blogDescription: '云原生、运维架构、安全响应与工程实践。',
          blogSidebarCount: 8,
          blogSidebarTitle: "最近文章",
          postsPerPage: 8,
          showReadingTime: false,
          path: 'blog',
          //sidebarPath: require.resolve("./sidebars.js"),
          editUrl: 'https://github.com/usrp1scut/mywiki/tree/main',

        },
        theme: {
          customCss: require.resolve("./src/css/custom.css"),
          
        },
      },
    ],
  ],

};
