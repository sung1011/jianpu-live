# 韵谱 · 动态简谱馆（Jianpu Live）

在线地址：**https://sung1011.github.io/jianpu-live/**

一个面向多曲目扩展的纯前端交互式动态简谱演奏与跟练平台，零构建依赖，推送 `main` 后自动校验乐谱并部署到 GitHub Pages。

## 核心功能

- **多曲目曲库主界面 (`index.html`)**：支持曲名/词曲/歌词检索、风格分类筛选、卡片矢量主题乐句预览、一键 6 秒主题试听及最近练习记录。
- **通用动态简谱引擎 (`player.html?song=<id>`)**：
  - 高精度矢量 SVG 简谱排版：支持高低音点、升降变音记号、附点、1–3 级减时线、倚音、跨小节连音线/延音线及 `1段/2段` 双轨分支。
  - 60fps 平滑动态扫谱游标、可开关的跳动节拍音符球、歌词卡拉 OK 高亮、多拍号节拍强弱指示与可点击发声的实时钢琴键盘对照。
  - **双轨合成音频引擎**：内置京胡戏韵、竹笛清音、古筝弹拨、柔和钢琴 4 种音色，支持轻伴奏、板眼节拍器、预备拍、无级变速、自由移调、单行循环精练、兼容 HTML5 音频自动兜底与一键导出 `.wav`。
  - **浏览器端一键导出 MP4 动态谱视频**：基于 `OfflineAudioContext`（48kHz 立体声）+ 静态矢量谱预光栅化 + Canvas 2D 合成 + WebCodecs (`H.264` + `AAC`) 与 `Mediabunny` 封装，零后端支持横屏 `16:9`（1080p/720p）与竖屏 `9:16`（1080p/720p）、宣纸日间/墨韵夜间主题、30/60fps、跳动弹球、实时键盘与自定义署名水印，导出后可直接预览与下载。
- **完整离线 PWA 支持**：首次访问自动预缓存全站核心资源与全部曲谱，断网（飞行模式）也可打开曲库、演奏任意曲目与导出 WAV；仅在页面启动时静默检查更新，发现新版本后弹窗提示一键刷新，并支持添加到手机/桌面主屏幕。

## 目录结构

```text
├── index.html                  # 曲库主界面
├── player.html                 # 通用动态简谱播放器 (?song=<id>)
├── manifest.webmanifest        # PWA 应用清单
├── sw.js / version.json        # 自动生成的离线缓存 Service Worker 与版本清单
├── icons/                      # PWA 桌面与 iOS 主屏幕图标
├── styles/main.css             # 跟随系统的宣纸日间 / 墨韵夜间设计系统
├── js/
│   ├── theme.js                # 主题切换（默认跟随系统）
│   ├── pwa.js                  # 离线缓存注册与启动静默查更新
│   ├── home-app.js             # 曲库首页交互逻辑
│   ├── vendor/                 # 本地化 Mediabunny 与 AAC 兼容编码器 (零 CDN 依赖)
│   └── engine/
│       ├── music-theory.js     # 简谱音高/拍号/结构时间线编译
│       ├── score-renderer.js   # SVG 简谱排版、卡片乐句预览与实时键盘
│       ├── audio-engine.js     # Web Audio、OfflineAudioContext 立体声渲染与 WAV 导出
│       ├── video-exporter.js   # 浏览器端动态简谱 MP4 视频合成与 WebCodecs 编码引擎
│       └── player-app.js       # 通用播放器控制与交互
├── songs/
│   ├── index.js                # 曲库总目录（按需加载）
│   └── lihuasong.js            # 《梨花颂》（39 小节完整校对版）
├── scripts/
│   ├── validate-songs.mjs      # 自动化乐谱拍数与结构校验脚本
│   └── generate-sw.mjs         # 自动计算内容哈希并生成 sw.js / version.json
└── .github/workflows/pages.yml # GitHub Pages 自动校验、生成 SW 与部署工作流
```

## 如何添加新曲目

1. 在 `songs/` 目录下新建曲谱文件，例如 `songs/molihua.js`，按 `songs/lihuasong.js` 的格式导出乐谱对象（支持 `2/4`、`3/4`、`4/4`、`6/8` 拍与任意转调/多段结构）。
2. 在 `songs/index.js` 的 `SONG_CATALOG` 数组中追加一条目录项与动态 `loader: () => import('./molihua.js')`。
3. 运行校验并刷新本地离线缓存清单：

```bash
node scripts/validate-songs.mjs
node scripts/generate-sw.mjs
```

4. 提交并推送至 `main`，GitHub Actions 将自动校验、重新生成 `sw.js` 并部署到 GitHub Pages，老用户下次启动页面时会自动收到新版本更新提示。
