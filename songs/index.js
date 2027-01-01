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
    durationLabel: '约 2:41',
    defaultBpm: 58,
    baseRootMidi: 69,
    defaultTimbre: 'jinghu',
    excerpt: '梨花开，春带雨，梨花落，春入泥。此生只为一人去，道他君王情也痴…',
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
  {
    id: 'molihua',
    title: '茉莉花',
    subtitle: '江苏民歌 · 江南经典五声小调',
    composer: '江苏民歌',
    arranger: '何仿',
    lyricist: '',
    category: '经典民歌',
    tags: ['江苏民歌', '五声音阶', '江南', '4/4'],
    difficulty: '入门',
    keyDisplay: '1=C',
    timeSignature: '4/4',
    measures: 14,
    durationLabel: '约 1:28',
    defaultBpm: 76,
    baseRootMidi: 60,
    defaultTimbre: 'guzheng',
    excerpt: '好一朵美丽的茉莉花，好一朵美丽的茉莉花，芬芳美丽满枝桠，又香又白人人夸…',
    motifBars: [
      {
        notes: [
          { p: '3', oct: 0, d: 1.0, u: 0, ly: '好' },
          { p: '3', oct: 0, d: 0.5, u: 1, ly: '一' },
          { p: '5', oct: 0, d: 0.5, u: 1, ly: '朵' },
          { p: '6', oct: 0, d: 0.5, u: 1, ly: '美' },
          { p: '1', oct: 1, d: 0.5, u: 1, ly: '丽' },
          { p: '1', oct: 1, d: 0.5, u: 1, ly: '的' },
          { p: '6', oct: 0, d: 0.5, u: 1 },
        ],
        slurs: [[5, 6]],
      },
      {
        notes: [
          { p: '5', oct: 0, d: 1.0, u: 0, ly: '茉' },
          { p: '5', oct: 0, d: 0.5, u: 1, ly: '莉' },
          { p: '6', oct: 0, d: 0.5, u: 1 },
          { p: '5', oct: 0, d: 1.0, u: 0, ly: '花，' },
          { p: '-', oct: 0, d: 1.0, u: 0 },
        ],
        slurs: [[1, 2]],
      },
    ],
    loader: () => import('./molihua.js'),
  },
  {
    id: 'liangxiao',
    title: '良宵',
    subtitle: '二胡独奏曲 · 又名《除夜小唱》（1928）',
    composer: '刘天华',
    lyricist: '',
    category: '二胡名曲',
    tags: ['二胡', '刘天华', '1=D (1 5弦)', '2/4'],
    difficulty: '进阶',
    keyDisplay: '1=D',
    timeSignature: '2/4',
    measures: 64,
    durationLabel: '约 2:47',
    defaultBpm: 92,
    baseRootMidi: 62,
    defaultTimbre: 'erhu',
    excerpt: '刘天华 1928 年除夕即兴所作，旋律清新明朗、轻盈洒脱，以连弓与大跳描绘良宵欢聚之情…',
    motifBars: [
      {
        notes: [
          { p: '3', oct: 0, d: 1.0, u: 0 },
          { p: '5', oct: 0, d: 1.0, u: 0 },
        ],
        slurs: [],
      },
      {
        notes: [
          { p: '6', oct: 0, d: 1.0, u: 0 },
          { p: '1', oct: 0, d: 1.0, u: 0 },
        ],
        slurs: [],
      },
      {
        notes: [
          { p: '2', oct: 0, d: 1.0, u: 0 },
          { p: '1', oct: 1, d: 0.5, u: 1 },
          { p: '2', oct: 1, d: 0.5, u: 1 },
        ],
        slurs: [[1, 2]],
      },
      {
        notes: [
          { p: '6', oct: 0, d: 0.5, u: 1 },
          { p: '1', oct: 1, d: 0.5, u: 1 },
          { p: '5', oct: 0, d: 0.5, u: 1 },
          { p: '5', oct: 0, d: 0.5, u: 1 },
        ],
        slurs: [[0, 1], [2, 3]],
      },
    ],
    loader: () => import('./liangxiao.js'),
  },
  {
    id: 'saima',
    title: '赛马',
    subtitle: '二胡独奏名曲 · 草原那达慕盛会',
    composer: '黄海怀',
    arranger: '沈利群',
    lyricist: '',
    category: '二胡名曲',
    tags: ['二胡', '黄海怀', '拨奏·跳弓', '1=F (6 3弦)'],
    difficulty: '高阶',
    keyDisplay: '1=F',
    timeSignature: '2/4',
    measures: 118,
    durationLabel: '约 1:41',
    defaultBpm: 140,
    baseRootMidi: 65,
    defaultTimbre: 'erhu',
    excerpt: '取材于蒙古族民歌《红旗歌》，融合快弓、跳弓、拨奏与马嘶华彩，尽显万马奔腾之气势…',
    motifBars: [
      {
        notes: [
          { p: '6', oct: 0, d: 1.5,  u: 0, dot: true },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.25, u: 2 },
        ],
        slurs: [[0, 2]],
      },
      {
        notes: [
          { p: '6', oct: 0, d: 1.5,  u: 0, dot: true },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.25, u: 2 },
        ],
        slurs: [[0, 2]],
      },
      {
        notes: [
          { p: '6', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.25, u: 2 },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.25, u: 2 },
          { p: '6', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.25, u: 2 },
          { p: '3', oct: 0, d: 0.25, u: 2 },
          { p: '5', oct: 0, d: 0.25, u: 2 },
        ],
        slurs: [[0, 3], [4, 7]],
      },
    ],
    loader: () => import('./saima.js'),
  },
  {
    id: 'guizijincun',
    title: '鬼子进村曲',
    subtitle: '经典影视配乐 · 钢琴双手简谱',
    composer: '经典影视配乐',
    arranger: 'EveryonePiano',
    lyricist: '',
    category: '影视经典',
    tags: ['钢琴双手', '顿音', '影视配乐', '2/4'],
    difficulty: '进阶',
    keyDisplay: '1=G',
    timeSignature: '2/4',
    measures: 47,
    durationLabel: '约 0:59',
    defaultBpm: 96,
    baseRootMidi: 67,
    defaultTimbre: 'piano',
    excerpt: '极具辨识度的诙谐顿音进行曲，由右手低音潜行起势，衔接双手复调对答与柱式鼓点行进…',
    motifBars: [
      {
        notes: [
          { p: '3', oct: -1, d: 0.5, u: 1, staccato: true },
          { p: '4', oct: -1, d: 0.5, u: 1, staccato: true },
          { p: '6', oct: -1, d: 0.5, u: 1, staccato: true },
          { p: '7', oct: -1, d: 0.5, u: 1, staccato: true },
        ],
        slurs: [],
      },
      {
        notes: [
          { p: '3', oct: 0,  d: 1.0, u: 0 },
          { p: '7', oct: -1, d: 0.5, u: 1 },
          { p: '6', oct: -1, d: 0.5, u: 1 },
        ],
        slurs: [],
      },
      {
        notes: [
          { p: '4', oct: -1, d: 1.0, u: 0 },
          { p: '6', oct: -1, d: 0.5, u: 1, staccato: true },
          { p: '4', oct: -1, d: 0.5, u: 1, staccato: true },
        ],
        slurs: [],
      },
      {
        notes: [
          { p: '3', oct: -1, d: 0.5, u: 1 },
          { p: '1', oct: -1, d: 0.5, u: 1 },
          { p: '3', oct: -1, d: 1.0, u: 0 },
        ],
        slurs: [],
      },
    ],
    loader: () => import('./guizijincun.js'),
  },
];

export async function loadSongById(id) {
  const entry = SONG_CATALOG.find((s) => s.id === id) || SONG_CATALOG[0];
  const mod = await entry.loader();
  return mod.default;
}
