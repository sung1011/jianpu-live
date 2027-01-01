// ============================================================================
// 曲库总目录 (Song Registry)
// 未来新增歌曲只需两步：
//   1. 在 songs/<song-id>.js 中按格式导出乐谱对象
//   2. 在下方 SONG_CATALOG 数组中追加一条目录项并指向对应模块路径
// ============================================================================

export const SONG_CATALOG = [
  {
    id: 'lihuasong',
    title: '梨花颂',
    subtitle: '京歌 · 《大唐贵妃》主题曲',
    composer: '杨乃林',
    lyricist: '翁思再',
    category: '京歌戏韵',
    tags: ['京歌', '梅派', '转调 A→B♭', '2/4'],
    difficulty: '进阶',
    keyDisplay: '1=A–B♭',
    timeSignature: '2/4',
    measures: 39,
    durationLabel: '约 2:02',
    defaultBpm: 58,
    baseRootMidi: 69,
    defaultTimbre: 'jinghu',
    excerpt: '梨花开，春带雨，梨花落，春入泥。此生只为一人去，道他君王情也痴…',
    // Opening 4-bar motif for the Home Card SVG engraving & quick 6s preview
    motifBars: [
      {
        notes: [
          { p: '2', oct: 0, d: 0.75, u: 1, dot: true, ly: '梨' },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.5,  u: 1, ly: '花' },
          { p: '2', oct: 0, d: 0.5,  u: 1 },
        ],
        slurs: [[0, 1], [2, 3]],
      },
      {
        notes: [
          { p: '3', oct: 0, d: 1.5, u: 0, dot: true, ly: '开，' },
          { p: '2', oct: 0, d: 0.5, u: 1 },
        ],
        slurs: [[0, 1]],
      },
      {
        notes: [
          { p: '1', oct: 0, d: 0.75, u: 1, dot: true, ly: '春' },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '2', oct: 0, d: 0.25, u: 2, ly: '带' },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '1', oct: 0, d: 0.5,  u: 1 },
        ],
        slurs: [[0, 1], [2, 4]],
      },
      {
        notes: [
          { p: '6', oct: -1, d: 1.0, u: 0, ly: '雨，' },
          { p: '-', oct: 0,  d: 1.0, u: 0 },
        ],
        slurs: [],
      },
    ],
    loader: () => import('./lihuasong.js'),
  },
];

export async function loadSongById(id) {
  const entry = SONG_CATALOG.find((s) => s.id === id) || SONG_CATALOG[0];
  const mod = await entry.loader();
  return mod.default;
}
