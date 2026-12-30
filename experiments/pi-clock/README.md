# Jacob 的书房与三关离线版

[树莓派桌面时钟笔记](../../docs/其他/树莓派实现桌面时钟.md)是时钟的原始素材。实物照决定机身与屏幕的主要比例。透明壳、背面、接口及元件位置按示意绘制，不能用于装配。书房和三关的站内页面与离线版共用 [React 组件](../../src/components/Study/)。当前进度见[试玩与验收记录](../PLAYTEST.md)。

## 本地试玩

直接打开 [study.html](./study.html)，或解压 [study-offline.zip](./study-offline.zip) 后在浏览器打开其中的文件。时钟、夜班、网线和书房共享本次会话进度。页面内的站点及原文链接需要联网。早期两个独立样例 [pi-clock.html](./pi-clock.html) 和 [on-call.html](./on-call.html) 仍可单独构建，完整流程请使用 study.html。

拖动模型或用方向键旋转，拖动「拆开看」分开四层，点「视角复位」或在模型上按 Home 还原。没有 WebGL 2 或浏览器无法解压内嵌模型时，直接显示平面钟面。访客留言不会写入网址或浏览器存储。保存图片时只导出屏幕。

## 生成离线文件

从仓库根目录运行。需要 Node.js 24，首次安装依赖需要联网。站内版直接使用仓库中的 GLB，构建站点无需安装 Blender 或离线打包工具。

```sh
yarn install --frozen-lockfile
cd experiments/pi-clock
npm ci
npm run build
zip -FS study-offline.zip study.html
```

- `index.html` 和 `style.css` 提供离线页框。构建脚本将站内配色、折页 J、脚本和每关所需素材打包到对应 HTML。生成文件由本目录的 `.gitignore` 忽略。
- [Clock.jsx](../../src/components/Study/clock/Clock.jsx) 控制挑战和重玩。[face.js](../../src/components/Study/clock/face.js) 绘制钟面。[view.js](../../src/components/Study/clock/view.js) 读取 GLB、控制拆解和旋转。改模块、诗词和游戏规则无需重建模型。
- [incident.mjs](../../src/components/Study/on-call/incident.mjs) 保存夜班的模拟数据和状态转换。站内和离线版共用相同判定条件。

- [Cable.jsx](../../src/components/Study/cable/Cable.jsx) 提供水晶头和测线仪交互，[cable.mjs](../../src/components/Study/cable/cable.mjs) 计算导通映射、线对和模拟协商结果。三维物件见 [tester.js](../../src/components/Study/cable/tester.js)。
- [furniture.js](../../src/components/Study/room/furniture.js) 使用 Three.js 几何体和程序绘制材质搭建房间，载入 Blender 时钟，场景坐标的 Y 轴向上。[scene.js](../../src/components/Study/room/scene.js) 负责拾取、特写、相机、重绘和清理。更新构图后应使用全景初始视角的渲染结果同步更新 [room.jpg](../../static/study/room.jpg)，用于首帧和无 WebGL 回退。
- [progress.mjs](../../src/components/Study/progress.mjs) 仅记录关卡结果、所选诗词索引和是否切换到今天。[Note.jsx](../../src/components/Study/room/Note.jsx) 将它们排成可下载的 PNG。离线版会在浏览器不允许访问 sessionStorage 时改用页面内存。

## 重建时钟模型

以下命令在 `experiments/pi-clock` 目录运行。使用隔离的 Python 3.11 进程和 Blender 4.5.3 的 bpy 模块。脚本会清空进程中的当前场景，覆盖本目录的 `clock.blend` 和 `clock.glb`，手动精修的文件请先另存。

```sh
uv run --no-project --isolated --python 3.11 --with bpy==4.5.3 --with numpy==1.26.4 model.py
```

检查后，用 `cp clock.glb ../../static/study/clock.glb` 更新站内资产，再按需重新构建站内版和离线版。网格的自定义属性 `layer` 标识 Back、Board、Display、Cover。

<details>
<summary>核对答案</summary>

时钟、天气、日历和资讯。诗词与模拟监控是后加的两个选项。

</details>
