# 韵谱 · 动态简谱馆（Jianpu Live）

在线地址：**https://sung1011.github.io/jianpu-live/**

一个面向多曲目扩展的纯前端交互式动态简谱演奏与跟练平台，零构建依赖，推送 `main` 后自动校验乐谱并部署到 GitHub Pages。

## 核心功能

- **多曲目曲库主界面 (`index.html`)**：支持曲名/词曲/歌词检索、风格分类筛选、卡片矢量主题乐句预览、一键 6 秒主题试听及最近练习记录。
- **通用动态简谱引擎 (`player.html?song=<id>`)**：
  - 高精度矢量 SVG 简谱排版：支持高低音点、升降变音记号、附点、1–3 级减时线、倚音、跨小节连音线/延音线及 `1段/2段` 双轨分支。
  - 60fps 平滑动态扫谱游标、可开关的跳动节拍音符球、歌词卡拉 OK 高亮、多拍号节拍强弱指示与可点击发声的实时钢琴键盘对照。
  - **双轨合成音频引擎**：内置京胡戏韵、竹笛清音、古筝弹拨、柔和钢琴 4 种音色，支持轻伴奏、板眼节拍器、预备拍、无级变速、自由移调、单行循环精练、兼容 HTML5 音频自动兜底与一键导出 `.wav`。

## 目录结构

```text
├── index.html                  # 曲库主界面
├── player.html                 # 通用动态简谱播放器 (?song=<id>)
├── styles/main.css             # 宣纸日间 / 墨韵夜间设计系统
├── js/
│   ├── theme.js                # 主题切换与持久化
│   ├── home-app.js             # 曲库首页交互逻辑
│   └── engine/
│       ├── music-theory.js     # 简谱音高/拍号/结构时间线编译
│       ├── score-renderer.js   # SVG 简谱排版、卡片乐句预览与实时键盘
│       ├── audio-engine.js     # Web Audio + 纯 JS PCM WAV 双轨音频引擎
│       └── player-app.js       # 通用播放器控制与交互
├── songs/
│   ├── index.js                # 曲库总目录（按需加载）
│   └── lihuasong.js            # 《梨花颂》（39 小节完整校对版）
├── scripts/validate-songs.mjs  # 自动化乐谱拍数与结构校验脚本
└── .github/workflows/pages.yml # GitHub Pages 自动校验与部署工作流
```

## 如何添加新曲目

1. 在 `songs/` 目录下新建曲谱文件，例如 `songs/molihua.js`，按 `songs/lihuasong.js` 的格式导出乐谱对象（支持 `2/4`、`3/4`、`4/4`、`6/8` 拍与任意转调/多段结构）。
2. 在 `songs/index.js` 的 `SONG_CATALOG` 数组中追加一条目录项与动态 `loader: () => import('./molihua.js')`。
3. 运行校验确保每小节拍数精确无误：

```bash
node scripts/validate-songs.mjs
```

4. 提交并推送至 `main`，GitHub Actions 将自动校验并部署到 GitHub Pages。
