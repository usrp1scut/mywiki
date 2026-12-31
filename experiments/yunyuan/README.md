# 咫尺云园 · 诗词游园

主站的原生搜索、阅读和技能树留在根路径。入口 `#daily-poetry` 使用飞桥静态图，打开 `/garden/` 才进入独立的三维游园页面。站点根目录执行 `yarn build`、`yarn check:garden` 后，可用 `yarn serve --host 127.0.0.1 --port 4179 --no-open` 本地预览。在本目录安装测试依赖后执行 `node --test tests/*.test.mjs`、`node tests/poetry.mjs`、`node tests/poetry-garden.mjs`、`node tests/poetry-trails.mjs` 和 `node tests/verse-scenes.mjs`。运行 `yarn start` 时会先构建园景，修改园内代码后重新启动。完整的旧文档书签映射由正式构建生成。

- 总览中可直接点桃树、荷花、枫亭、雪梅月洞门、拱桥、松泉、楼阁、帆船、关城和草庐进入十景。也可以在底栏或「选景」中选择。左右键可换景，Esc 关闭诗笺或回到全景。桌面和手机都能点红色标记读诗。
- 选景后可点「读全诗」「换一首」「接下句」。诗集支持按诗名、作者、正文、园景和体裁查找。入口例子有 [春桃](http://127.0.0.1:4179/garden/#spring) 与 [夏荷](http://127.0.0.1:4179/garden/#summer)。页面内手动调整天气后会保持选择，重新进入普通链接时恢复自动模式。
- `garden-build.mjs` 生成游园页面，用 `src/poetry-tour.js` 驱动交互。模型、灯光和镜头复用原实验的三维渲染器。季节模型由 `model/seasons.py` 生成，使用与下文相同的 Blender 环境。网页使用仓库内的 GLB、缩略图与静态预览。
- 原站 `src/data/精选诗词表.js` 保留 29 首。另有 2,962 篇选自 [chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry/tree/b8594f81a89752241442f2ce267d6f66f96704ee)，依 [MIT 许可](assets/anthology/LICENSE.txt) 收录。初选十四组各一百篇，关山补选十二篇，续选 1,550 篇。选篇保留来源文件和从零起算的序号。加上八篇陶诗与杨万里[《小池》](https://zh.wikisource.org/zh-hans/小池)，共 3,000 首。全库尚未逐首校勘。
- `src/poetry.mjs` 中的 `arrange` 依诗题、题句、正文意象和原始分组，把撤下的六个场景中的诗篇分入原有八景。原分组和顺序保留以兼容旧书签。构建时按 `subjects` 为特定景物选诗。

## 岁时、每日题诗与本地分享

`assets/almanac.json` 覆盖 1901 至 2100 年。每年按日记录二十四节气和除夕、春节、元宵、端午、七夕、中秋、重阳。以中国历法的公历日期为准，在设备当地零点切换，不计算交节的时分。日常构建无需生成日历。如要重建，在本目录运行 `uv run --with lunar-python==1.4.8 python model/almanac.py`。交节日与节日用香港天文台的[2026 年历](https://www.hko.gov.hk/tc/gts/time/calendar/pdf/files/2026.pdf)和[2027 年历](https://www.hko.gov.hk/tc/gts/time/calendar/pdf/files/2027.pdf)抽查。

`src/daily.mjs` 从 300 首精选中按季挑选常规题句，补入交节日与节日的指定作品，生成 `/garden/daily.json`。首页每日用本地日期选取一联，节日优先于节气。索引不可用时保留王维《终南别业》。点诗句进入同一作品，点桥图进入总览。中秋的 `?verse=moon#cloud/139` 取《水调歌头》的结尾两句，原作品编号与正文不变。

`src/almanac.mjs` 决定当前天气与光线，`src/season-motion.js` 调整原有模型的顶点色、灯光、水面和点景动画。点「选景」标题旁的节气和时辰可临时预览，点「自动」清除手选。天气无需定位和网络请求。

`src/postcard.js` 使用现有 WebGL 渲染器按版式重绘，再在浏览器叠加文字与可选二维码。二维码由本地 `qrcode` 包生成。普通书签继续用 `#景名/编号`，分享链接在井号前增加天气、节气序号、时辰序号与镜头参数。题记不写入 URL 或本地存储。二维码指向当前站点，本机预览的回环地址仅本机可用。

在本目录运行 `node --test tests/seasons.test.mjs` 检查历日、选诗和参数边界。启动 4179 本地预览后运行 `node tests/poetry-seasons.mjs`，检查首页直达、岁时预览、环境声、三种图片尺寸、分享链接回访与静态回退，输出位于 `dist/review/seasons`。

## 园中藏诗、飞花令和知己诗集

`src/pastime.mjs` 用原有的景名、诗篇编号和点位维护六十道景题。每景前三道同时用于藏诗。改动时检查对应的模型点位、提示语、赏析和关山卷别。飞花令在第一次打开时从现有诗库建立单句和相邻分句索引，常见异文逐句列出，只用于判句与去重。搜索用的诗题别名不进入索引。

`src/games.js` 负责六种游艺。`src/studio.js` 负责个人诗集。收藏和最近五十首沿用 `yunyuan.reading.v1`，诗册、摘句、批注和拾遗存入 `yunyuan.cabinet.v1`。从「诗集 → 收藏 → 知己诗集 → 迁移」导出一份 JSON，可在另一浏览器或正式站手动导入。导入前核对格式、作品编号、行号、文本长度、日期和天气。同名诗册按作品合并。访问不同端口或域名时，浏览器会分别保存数据。

在本目录运行 `node --test tests/pastime.test.mjs` 检查题库、异文判句和备份合并。启动本地构建后运行 `node tests/poetry-leisure.mjs` 检查三十处发现、六项游艺、收藏迁移、触屏和静态园景。审阅截图默认保存到 `dist/review/leisure`。

## 随机入景与分享

总览、各景和关山两卷分别避开最近 5 首，优先抽取最近 120 个作品编号中尚未出现的作品。先匹配景物，再根据读者手动选择的天气或本地时段加权。悬停、聚焦和查看选景图只预览，实际进入才记录。春景的旧链接 `#spring/7` 保留《白雪歌送武判官归京》，以雪景显示，春天不再随机抽中它。

首屏仅载入总览模型。普通八景随页各带 24 条选篇，关山每卷和东篱各带 12 首。每组前 8 首保留原编号和点位，补充的选篇跨书架取样，独立保存作品编号。入景后异步加载全库，失败时仍可阅读随页选篇。构建检查会逐条比对随页选篇与完整诗库的内容和编号。

不带编号的链接（如 `#spring`）每次打开重新选诗。点「读全诗」或「接下句」后，地址带上作品编号。带编号的链接（含 `#spring/0`）、诗集点选、实景标记和旧书签始终定位到指定作品。不要为随机抽取重排书架，原顺序决定分享链接。
- 在已安装 `bpy==4.5.3` 的 Python 3.11 环境中，分别运行 `python model/park.py` 和 `python model/landscapes.py` 生成总览、松间听泉和两岸归帆。输出的网页模型为 `assets/park.glb`、`assets/ravine.glb` 和 `assets/sail.glb`。更新实景后同步拍摄同名静态回退图及分景缩略图。旧实验仍可单独使用原模型。
- 构建无需联网拉取诗库。如需重新选篇，在安装 Swift 和 Python 3 的 macOS 上检出上述修订，在本目录运行 `python3 model/anthology.py /path/to/chinese-poetry`。脚本读取《唐诗三百首》、唐诗、宋词与宋诗抽样文件，输出 `assets/anthology/`。更新选集后应复核四时的首篇与题句。

## 续选、赏析和主题路线

`assets/anthology/supplement.json` 单独保存 1,551 首续选，取自同一修订的唐诗、宋诗、宋词及《小池》。篇名、繁简、异体字、断句和个别明显讹字经过整理。例如《回乡偶书》采用 `poet.tang.5000.json` 第 475 号贺知章条目。和旧书架一样按题句安排园景。修改时只能在各景尾部追加，原书架迁移、关山双卷与东篱共用篇目先完成编号。不要用选诗脚本覆盖已经分配的书架。异文以题句为键，收在 `src/reading.mjs` 的 `variants`，不额外生成作品或足迹。

`assets/anthology/guides.json` 的 300 个键是精选的阅读顺序。每条首项为原创短评，44 首另附词句、今译、背景与延伸阅读，长篇采用大意译述。链接用作品地址和显示标题表示。构建只将精选编号嵌进页面，首次展开「赏析」才请求静态导读。没有新增后端、账号或持久化记录。

`src/trails.mjs` 保存六条主题路线及六个诗人专题。站点记录作品地址和正文中的题句，各专题先列四篇导读，再列作者的其他作品。路线进度仅由浏览器当前历史项和作品地址决定。刷新或前进后退可恢复站点，复制到新窗口只打开同一景同一首诗。

在本目录执行 `node --test tests/trails.test.mjs` 校验旧书签、精选去重、延伸阅读、路线与诗人。用 `node tests/poetry-trails.mjs` 走查本地构建的六条路线与窄屏操作。检查全部诗篇、短评与路线的字形请在项目根目录运行 `yarn check:garden`。

## 诗集、收藏与足迹

全园诗集提供明月、思乡、送别、归隐、田园、风雪六个入口。可以用空格组合诗人和意象，如「王維 明月」。`src/reading.mjs` 在查询和索引两端折叠繁简字、标点与空白，保留展示原文。繁简对照表由 ICU 的 Traditional-Simplified 转写生成，日常构建不依赖 ICU。更新时运行 `python3 model/search_fold.py /path/to/uconv`。

收藏和最近打开全文的 50 首存放在本地浏览器的 `yunyuan.reading.v1`，不上传。跨景同诗按作品去重，保留所选园景的原地址。清空足迹不影响收藏和独立的随机去重记录。禁用存储时退回页面内存。

## 观景与环境声

镜头栏的四角图标切换沉浸观景。鼠标移动或触屏可唤回控件，Esc 退出。选择扬声器后才请求当前环境声，音源由 Sound 生成并制作成循环片段，叶风、溪水、细雨、傍晚、晨鸟和夏蝉六段放在 `assets/ambience/`。读取失败时可点按重试，页面切到后台时暂停。

东篱八首陶诗的焦点、光线和动作编排在 `src/verse-scene.js` 和 `src/dongli-motion.js`。在本地预览[篱边](http://127.0.0.1:4179/garden/#dongli/0)、[归鸟](http://127.0.0.1:4179/garden/#dongli/7)和[月下豆田](http://127.0.0.1:4179/garden/#dongli/2)。拖动、缩放或开始环游即可接管镜头。

其余九景复用现有模型。每首诗的题句、题名和天气由 `src/landscape-cues.mjs` 解析。关山两卷按分享编号逐首编排。新的局部动效放在 `src/poem-motion.js`，水纹、运镜、风力和光照沿用主渲染循环。诗集编号、收藏和近读使用同一套引用。点景读诗会给对应的诗行着朱色，关掉诗笺再看镜头。

在站点根目录运行 `yarn build` 和 `yarn check:garden` 查看 `build/garden` 的实际体积，目标为 12,000,000 字节以内。这一口径包括音频、字体、静态回退和全部模型。录屏与本地审阅用截图不进入构建。

## 第九景 · 关山落照

点总览中叠阁右侧的关楼或底栏「关山」即可进入。也可直接打开[边塞诗随机选篇](http://127.0.0.1:4179/garden/#guanshan)或[爱国诗《破阵子》](http://127.0.0.1:4179/garden/#guanshan/1)。每卷 12 首，切换到另一卷时随机选诗，换诗、接下句和诗集默认留在当前卷。诗集可切回全园，也可查两卷合选。

| 点景 | 边塞诗 | 爱国诗 |
| --- | --- | --- |
| 关楼 | 王维《使至塞上》 | 辛弃疾《破阵子》 |
| 烽燧 | 王昌龄《出塞》 | 杜甫《春望》 |
| 军旗 | 王昌龄《从军行》 | 岳飞《满江红》 |
| 驼队 | 岑参《逢入京使》 | 陆游《诉衷情》 |

两卷复用原诗库 12 首，新增 12 首，两卷共 24 首。新增文本及出处在 `assets/anthology/guanshan.json`，按上文固定版本运行 `python3 model/guanshan_poems.py /path/to/chinese-poetry` 可更新。保留来源异文，统一简体和题名空白。两卷取自 `src/poetry.mjs` 中的 `pairs`，前四对绑定实景。每对先边塞后爱国。追加新诗时保留已有顺序，避免改变分享链接。

使用同一 Blender 环境运行 `python model/guanshan.py` 生成关城，再运行 `python model/park.py` 将缩小的关城建入总览。海报和缩略图取自本地三维实景。更新诗词或按钮后需同步生成字体并执行下文验收。

## 第十景 · 东篱南山

点总览桃林前的茅屋、底栏「东篱」或「选景」里的「东篱南山」进入[山水田园诗](http://127.0.0.1:4179/garden/#dongli)。朱印取「守拙」。点菊篱、草庐、豆田或酒案时，诗笺以朱色标出与眼前景物相应的一联。

| 景物 | 作品 | 题句 |
| --- | --- | --- |
| 菊篱 | [饮酒·其五](http://127.0.0.1:4179/garden/#dongli/0) | 采菊东篱下，悠然见南山。 |
| 草庐 | [归园田居·其一](http://127.0.0.1:4179/garden/#dongli/1) | 开荒南野际，守拙归园田。 |
| 豆田 | [归园田居·其三](http://127.0.0.1:4179/garden/#dongli/2) | 晨兴理荒秽，带月荷锄归。 |
| 酒案 | [饮酒·其九](http://127.0.0.1:4179/garden/#dongli/3) | 且共欢此饮，吾驾不可回。 |

新增陶渊明 8 首，取自《陶渊明集》的[饮酒](https://zh.wikisource.org/zh-hans/飲酒二十首)、[归园田居](https://zh.wikisource.org/zh-hans/歸園田居)和[移居](https://zh.wikisource.org/zh-hans/移居)。古诗原作属公有领域，正文采用简体和现代标点，异文以站内选本为准。选文和各首的对读页保存在 `assets/anthology/dongli.json`。另选原园王维、孟浩然、柳宗元、雍陶的 4 首唐诗。东篱共 12 首，原景编号不变，全园去重后 1,449 首。保留东篱已有的 0 至 11 号分享链接。

「诗集」默认筛选东篱，切到「全园」可查其他园景。搜索「陶潜」或「陶渊明」优先列出本人作品，搜索「山水田园」可直达专题。点「换一首」仍避开最近五首。

运行 `python model/dongli.py` 和 `python model/park.py` 生成分景与总览。静态图 `assets/dongli.jpg`、`assets/park.jpg` 及 `assets/dongli-thumb.jpg` 由本地浏览器在晴日隐藏控件后从 WebGL 实景拍摄，远山由 `src/sky.js` 绘制。大图为 1440 × 900，缩略图为 320 × 200。

## 园景和诗笺字体

正式游园页用 `assets/poetry-fonts/` 中的 Noto Serif CJK SC 可变字体。浏览器根据字符范围加载总览、题句、精选正文、共用字和各景独有字。旧版实验的 `assets/lettering.css` 只包含部分展示字，不用于诗词阅读。

日常构建只读取本地文件。扩充诗集或更改园景文案后，用带有 `fonttools[woff]==4.69.1` 的 Python 环境和 [Noto Serif CJK SC 2.003 简体中文可变字体](https://github.com/notofonts/noto-cjk/blob/Serif2.003/Serif/Variable/TTF/NotoSerifCJKsc-VF.ttf) 重新生成分片。在本目录执行 `python model/poetry_fonts.py /path/to/NotoSerifCJKsc-VF.ttf`，将生成的 WOFF2 和字符清单一起提交，保留同目录的字体许可。脚本检查源文件校验值、字符映射和可变字重。

主站构建后，`yarn check:garden` 核对诗题、署名和正文的字符范围与字体文件。浏览器测试 `node tests/poetry.mjs` 在《宣州谢朓楼饯别校书叔云》中检查每个分句的实际字体、行首与小屏布局。

## Wiki 首页题图

主站的 `src/art/` 存放白天、月夜两张透明飞桥图和一张共用的远山蒙版。主题直接由 CSS 切换，文章页不绘制山水。日常构建复用这些文件，无需启动浏览器。

飞桥模型或灯光更新后，先在本机 4179 端口预览最新构建，再在本目录执行 `node model/wiki-cover.mjs`。脚本调用 Chrome，从飞桥水脉的 WebGL 画布导出两套光照，按云园的山势画法生成远山蒙版。重新构建主站即可预览新图。

## 旧版知识游园实验

以下是独立实验的使用说明。该实验保留在本地开发工具中，主站不加载它的检索、阅读或运维游戏。运行实验前先在此目录执行 `npm run build:wiki` 和 `npm run build`，然后使用 4178 端口。

## 独立预览

在本目录执行 `npm start`，访问 [本机预览](http://127.0.0.1:4178/)。服务只监听 IPv4 回环地址，提供按需加载的预览页、模型、字库、工具和笔记内容。旧的 `/garden.html` 地址重定向到同一首页。

- 首页从咫尺云园总览入园。点建筑、桥、帆船等地标或底部模块进入相应的独立园景。将鼠标移到地标，或用 Tab 聚焦底栏，可查看景名和对应栏目。点「全景」或在收起面板后按 Esc 回到总览。左上角「十景」可直接选景，电脑端可用左右方向键逐景翻看。每一景保留同一套检索、阅读、天气和镜头控制。
- 例如从[水运天工坊](http://127.0.0.1:4178/#garden/delivery)点水车查 Ansible，在[云中叠阁](http://127.0.0.1:4178/#garden/cloud)点楼层按钮切换三至七层。磐石基座、玉简藏楼和司天观星台分别对应操作系统、数据存储和平台运维。
- 百工活字台可以直接按字块打开 20 个工具，朱红色的两块需手动发起联网查询。晨露茶寮收录生活指南与公开博客，寄书扁舟可查周报和开发运维速查。弈棋水榭可看个人介绍、代表文章和四题小测。
- 点右上角「检索」或按 ⌘ K、Ctrl K 或 / 打开检索面板。总览中的石桥和活字台分别显示笔记与工具数量，点击标记或筛选按钮可以切换类型。可按分类缩小范围。方向键选结果，回车打开，Esc 返回。阅读时可放大面板或用放大镜重新检索。
- 试试 `K8s Pod`、`EKS`、`树莓派`。输入 `502`、`T568B` 或 `192.168.1.42/26` 可直接查到结果。场景里的标记会同步变化，点标记也能查看相应文章或工具。
- 进入[飞桥水脉](http://127.0.0.1:4178/#garden/network)后点击石拱桥查看网络笔记，点亭子计算子网，点乌篷船挑战三封信。底部浮栏也有这三个入口，点「游园指南」查看操作说明。选中可用的同网段主机后，信号会从桥上通过。传信只在本地模拟。
- 拖动旋转，滚轮或双指缩放。右上角可切换晴峦、烟雨、暮雪与夜游，镜头控制栏可开启自动环游或恢复视角。手机使用底部面板，电脑使用右侧面板。不支持 WebGL 时仍可从静态预览的检索与底栏查阅笔记、使用工具。
- 可直接打开 `dist/index.html`。模型、检索语料、工具面板及计算用的 Worker 均嵌在这个文件里。文档插图依赖同目录的 `wiki/` 文件。查询文字与工具输入不写入 URL。联网工具仍需主动发起查询，文末「在主站查看原文」和外部资料链接会打开相应网站。

## F 阶段 · 场景与加载

- 轻点水面试涟漪，在烟雨中看雨点，在夜游中看灯影。檐灯、船灯与竹丛有独立的微风动作。茶寮的蒸汽随壶移动。手机从面板顶部短横线上滑展开、下滑收起，再下滑可返回全景，也可以直接点短横线。
- 本机服务的首页使用 `dist/preview.html` 和 `dist/garden-assets/`。首次访问根路径只载入总览模型，直达独立园景时只载入该景。十景菜单打开后才请求小图。文章标题、介绍、所属分类与速查表随页面加载。首次输入关键词时再获取全文语料，打开文章时请求该篇正文，首次使用独立工具面板时加载工具包。浏览器按文件内容缓存资源。
- `src/budget.js` 依照输入设备、并行度、内存与省流量偏好设置渲染上限。触屏或轻量配置保留两座已解析模型，其他设备保留三座。离开标签页、打开十景菜单或手机全屏阅读后暂停渲染。载入模型失败时可以先用静态导览，再重试三维园景。
- 运行中的本机服务可用 `npm run check:performance` 测试冷启动、缓存、深链接、触屏操作、低配与减少动态效果、快速切景和静态回退。测量条件和验收结果见 [设计与验证记录](DESIGN.md)。

## 跨景阅读与游艺

检索结果中，点标题在原景打开内容，点景名去对应的园景。落在景物上的篇名仍能直接打开，工具则会在活字台上升起。按 Esc 或恢复视角清除定位。方向键和回车可以直接选择结果。

阅读面板提供目录、文内查找（⌘ F 或 Ctrl F）、关联内容、出处和进度。点百分比回到文首。关闭后再点检索可展开「最近阅读」。当前浏览器的 localStorage 只记录最近 12 篇阅读的条目标识、滚动位置和百分比，可手动清除。查询词、游艺进度和工具输入只保存在当前页面内存中，刷新后不会保留。

各景新增一个游艺入口。电脑端在底部指南旁，手机在镜头控件左侧。可用下表链接直接打开。

| 地点 | 游艺 |
| --- | --- |
| 飞桥水脉 | [按 T568A 或 T568B 排线](http://127.0.0.1:4178/#play)，另有原版飞桥传信 |
| 磐石基座 | [权限开门](http://127.0.0.1:4178/#garden/systems/play)，根据目标选择文件权限 |
| 云中叠阁 | [调度副本](http://127.0.0.1:4178/#garden/cloud/play)，四轮扩缩容和检修 |
| 玉简藏楼 | [藏书寻卷](http://127.0.0.1:4178/#garden/data/play)，对示例表 books 练习 SELECT，支持单个 WHERE 条件、ORDER BY 和 LIMIT |
| 水运天工坊 | [组装流水线](http://127.0.0.1:4178/#garden/delivery/play)，排列工序后模拟运行 |
| 司天观星台 | [观测排障](http://127.0.0.1:4178/#garden/platform/play)，在两组模拟事件里查看指标和处理结果 |
| 百工活字台 | [工具组合](http://127.0.0.1:4178/#garden/tools/play)，选择最多六步 JSON、URL、Base64 操作，⌘ Enter 或 Ctrl Enter 运行 |
| 晨露茶寮 | [沏茶选文](http://127.0.0.1:4178/#garden/life/play)，从生活指南或公开博客抽取一篇 |
| 寄书扁舟 | [泛舟寻刊](http://127.0.0.1:4178/#garden/weekly/play)，在日期轴上选周报 |
| 弈棋水榭 | [十三路五子棋](http://127.0.0.1:4178/#garden/about/play)，可用方向键落子、悔棋，也可回到手谈小测 |

游艺只处理本地示例和输入，不会执行系统命令、连接真实数据库或发布服务。五子棋使用本地启发式对手。阅读关联根据文内链接、文章分类与人工配置的相邻主题选择。

## 内容与工程

- `library-build.mjs` 使用当次 Docusaurus 收录清单与编译产物，排除草稿、已删除、未列出条目和笔记总目录。本次快照包括 147 篇技术笔记、37 篇生活指南、35 期周报、10 篇公开博客和关于页。HTTP 和 RJ45 的答案取自文章表格。
- `src/knowledge.mjs` 负责景点定位、统计与推荐。`src/reading.js` 管理阅读操作和记录。`src/play.js`、`src/leisure.js` 与 `src/games.mjs` 提供游艺界面和交互规则。
- `src/library.js` 管理查询、筛选、阅读、导航与快捷键。`src/lookup.mjs` 处理排序、摘录和速查。`src/toolkit.jsx` 将主站工具组件放进当前面板。子网计算直接复用主站函数。
- `src/main.js` 管理场景标记、天气和传信。`src/scene.js` 负责 Three.js 场景、触点拾取、镜头、水面与天气。`src/sky.js` 绘制远山、日月和飞鸟。首屏题字复用主站自托管的 Noto Serif SC 字体子集。
- `src/places.mjs` 维护十景入口、题诗和锚点。`src/exhibits.js` 处理模型拾取、活字、塔层与动态部件。`model/studio.py` 提供共用几何函数，`model/gardens.py` 生成九座新景的 Blender 文件和网页模型。
- `model/overview.py` 单独生成全园模型和可编辑文件。十景共用水面，地标分组用于拾取。底栏及镜头目标维护在 `src/places.mjs` 的 `landmarks` 中。旧的飞桥文章和工具锚点依然可用。
- `model/bridge.py` 生成可编辑的 `model/FlyingBridge.blend` 和浏览器模型 `assets/bridge.glb`。网页负责灯光、水面、背景和动态效果。
- `reference/garden-v3.html` 和 `reference/wiki-map.json` 只供对照，不参与打包。

## 重建与验证

使用主仓库规定的 Node 版本，在仓库根目录先用 Yarn 安装主站依赖。样景使用独立的 npm 锁文件。

```sh
cd experiments/yunyuan
npm ci
npm run build:wiki
npm run build
npm test
npm run check:browser
node tests/shot.mjs
npm start
```

更新主站文档后依次执行 `npm run build:wiki` 和 `npm run build`。仅修改界面可直接执行 `npm run build`。浏览器回归和截图需要本机 Chrome。服务运行时，可在另一终端执行 `npm run check:preview` 和 `npm run check:gardens`，后者逐景检查桌面、模拟触屏和静态回退。使用 `npm run check:interactions` 复核十景游艺、目录与文内查找、跨景往返、进度恢复和不同宽度下的布局。截图在 `dist/review/`。在整站本地服务运行时，用 `npm run check:overview` 检查十个地标、键盘、触屏、静态回退与返回路径，截图见 `dist/review/overview/`。总览静态图来自 `node tests/overview.mjs http://127.0.0.1:4178/ --poster`。更换飞桥封面用 `node tests/shot.mjs --poster`。生成另九景静态导览大图用 `node tests/ten.mjs --posters`，生成十景菜单小图用 `node tests/ten.mjs --thumbs`，随后重新构建。更新题诗后，可用 `uv run --no-project --with 'fonttools[woff]==4.69.1' python model/lettering.py` 从主站本地字体重新裁剪字库。

日常构建无需运行 Blender。以下命令会覆盖现有 .blend 与 .glb，手工修改请先另存。

```sh
uv run --no-project --isolated --python 3.11 --with bpy==4.5.3 --with numpy==1.26.4 python model/bridge.py
uv run --no-project --isolated --python 3.11 --with bpy==4.5.3 --with numpy==1.26.4 python model/gardens.py
uv run --no-project --isolated --python 3.11 --with bpy==4.5.3 --with numpy==1.26.4 python model/overview.py
npm run build
```
