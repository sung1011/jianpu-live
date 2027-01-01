// ============================================================================
// 《良宵》（又名《除夜小唱》）— 刘天华 曲 (1928)
// 1=D (1 5弦), 2/4, 64 Measures — 完整原谱 64 小节（含 D.C. 双遍与华彩精练模式）
// ============================================================================

const n = (p, oct = 0, d = 1.0, extra = {}) => {
  const u = extra.u !== undefined
    ? extra.u
    : (d === 0.5 ? 1 : (d === 0.25 ? 2 : (d === 0.75 ? 1 : (d === 0.125 ? 3 : 0))));
  const dot = extra.dot !== undefined ? extra.dot : (d === 1.5 || d === 0.75 || d === 0.375);
  return { p: String(p), oct, d, u, ...(dot ? { dot: true } : {}), ...extra };
};

// D-major / pentatonic accompaniment voicings (relative to baseRootMidi = D4)
const D  = [0, 4, 7];     // D - F# - A
const A  = [-5, 2, 7];    // A - E - A (open 5th/4th Chinese color)
const A7 = [-5, -1, 2];   // A - C# - E
const Bm = [-3, 0, 4];    // B - D - F#
const Em = [-10, -3, 2];  // E - B - E
const G  = [-7, 0, 5];    // G - D - G

export default {
  id: 'liangxiao',
  title: '良宵',
  subtitle: '二胡独奏曲 · 又名《除夜小唱》（1928）',
  composer: '刘天华',
  lyricist: '',
  category: '二胡名曲',
  tags: ['二胡', '刘天华', '1=D (1 5弦)', '2/4'],
  difficulty: '进阶',
  keyDisplay: '1=D',
  stringHint: '1 5弦',
  baseRootMidi: 62, // D4 (open inner string)
  timeSignature: { beats: 2, beatValue: 4 },
  beatLabels: ['强', '弱'],
  defaultBpm: 92,
  bpmRange: [56, 136],
  defaultTimbre: 'erhu',
  preludeText: '轻快地 · 如歌声',
  excerpt: '刘天华 1928 年除夕即兴所作，旋律清新明朗、轻盈洒脱，以连弓与大跳描绘良宵欢聚之情…',
  notesHint: '全曲采用 D 调（1 5 弦）演奏，运弓流畅如歌。留意第 1–7 小节空弦与高音区的大跳转换，第 37–41 小节冲向倍高音 2̈ 的抒情高潮，以及第 45–51 小节「下把」高把位明亮华彩与第 63 小节渐慢收束。',

  transposePresets: [
    { value: 0,  label: '原谱调性（1=D · 1 5弦）' },
    { value: -2, label: '低全音（1=C，降2半音）' },
    { value: 3,  label: '明亮调（1=F，升3半音）' },
    { value: 5,  label: '高亢调（1=G，升5半音）' },
    { value: -5, label: '深沉低音（1=A，降5半音）' },
  ],

  modes: [
    {
      id: 'dc_full',
      label: '完整原版（D.C. 双遍演艺 · 128小节）',
      sections: [
        { name: '第一遍', branch: 'v1', keyOffset: 0, bars: [[1, 64]] },
        { name: 'D.C. 反复再现', branch: 'v1', keyOffset: 0, bars: [[1, 64]] },
      ],
    },
    {
      id: 'single',
      label: '单遍精奏（64小节全曲）',
      sections: [
        { name: '全曲', branch: 'v1', keyOffset: 0, bars: [[1, 64]] },
      ],
    },
    {
      id: 'high_pos',
      label: '高潮与下把华彩精练（第33–64小节）',
      sections: [
        { name: '高潮与下把', branch: 'v1', keyOffset: 0, bars: [[33, 64]] },
      ],
    },
  ],

  lines: [
    {
      label: '第1行 · 主题呈示（轻快地 · 如歌声）',
      bars: [
        { id: 1, leftBar: 'double', chord: D, notes: [n(3, 0, 1), n(5, 0, 1)], slurs: [] },
        { id: 2, chord: Bm, notes: [n(6, 0, 1), n(1, 0, 1)], slurs: [] },
        { id: 3, chord: Em, notes: [n(2, 0, 1), n(1, 1, 0.5), n(2, 1, 0.5)], slurs: [[1, 2]] },
        { id: 4, chord: A,  notes: [n(6, 0, 0.5), n(1, 1, 0.5), n(5, 0, 0.5), n(5, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 5, chord: D,  notes: [n(3, 0, 0.5), n(6, 0, 0.5, { trill: true }), n(5, 0, 0.5), n(1, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 6, chord: Em, notes: [n(2, 0, 1), n(2, 1, 1)], slurs: [] },
        { id: 7, chord: D,  notes: [n(1, 1, 0.5), n(2, 1, 0.5), n(6, 0, 0.5), n(1, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
      ],
    },
    {
      label: '第2行 · 主题展开与柔美过渡',
      bars: [
        { id: 8,  chord: A,  notes: [n(5, 0, 0.5), n(5, 0, 0.5), n(3, 0, 1)], slurs: [[0, 1]] },
        { id: 9,  chord: D,  notes: [n(6, 0, 0.5), n(1, 1, 0.5), n(5, 0, 0.5), n(5, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 10, chord: D,  notes: [n(3, 0, 0.5), n(5, 0, 0.5), n(6, 0, 0.25), n(1, 1, 0.25), n(6, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 1], [2, 5]] },
        { id: 11, chord: Bm, notes: [n(3, 0, 0.5), n(5, 0, 0.5), n(1, 0, 0.5), n(1, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 12, chord: D,  notes: [n(6, 0, 0.25, { mark: '柔美' }), n(1, 1, 0.25), n(6, 0, 0.25), n(5, 0, 0.25), n(3, 0, 0.25), n(5, 0, 0.25), n(2, 0, 0.25), n(3, 0, 0.25)], slurs: [[0, 7]] },
        { id: 13, chord: D,  notes: [n(1, 0, 1.5), n(2, 0, 0.5, { trill: true })], slurs: [[0, 1]] },
        { id: 14, chord: D,  notes: [n(1, 0, 1.5), n(2, 0, 0.5, { trill: true })], slurs: [[0, 1]] },
      ],
    },
    {
      label: '第3行 · 抒情推进与跨小节延音',
      bars: [
        { id: 15, chord: D,  notes: [n(1, 0, 0.5), n(1, 1, 0.5), n(3, 1, 0.5), n(2, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 16, chord: D,  notes: [n(1, 1, 1.5), n(2, 1, 0.5, { trill: true })], slurs: [[0, 1]] },
        { id: 17, chord: D,  notes: [n(1, 1, 0.5), n(2, 1, 0.5), n(5, 1, 0.5), n(3, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 18, chord: Bm, notes: [n(2, 1, 0.5), n(1, 1, 0.5), n(6, 0, 0.5), n(2, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 19, chord: A,  notes: [n(7, 0, 0.5), n(6, 0, 0.5), n(5, 0, 0.5), n(5, 0, 0.5)], slurs: [[0, 1]] },
        { id: 20, chord: A,  notes: [n(5, 0, 1.5, { tieFromPrev: true }), n(1, 1, 0.5)], slurs: [] },
        { id: 21, chord: D,  notes: [n(3, 1, 0.5), n(2, 1, 0.5, { trill: true }), n(1, 1, 0.5), n(2, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
      ],
      crossSlurs: [
        { fromBar: 19, fromKey: 'n_3', toBar: 20, toKey: 'n_0', isTie: true },
        { fromBar: 19, fromKey: 'n_2', toBar: 20, toKey: 'n_1' },
      ],
    },
    {
      label: '第4行 · 明朗上扬与清越回旋',
      bars: [
        { id: 22, chord: D,  notes: [n(3, 1, 1.5), n(5, 1, 0.5)], slurs: [[0, 1]] },
        { id: 23, chord: D,  notes: [n(3, 1, 0.5), n(2, 1, 0.5, { trill: true }), n(1, 1, 0.5), n(2, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 24, chord: D,  notes: [n(3, 1, 1.5), n(2, 1, 0.25), n(3, 1, 0.25)], slurs: [[0, 2]] },
        { id: 25, chord: D,  notes: [n(5, 1, 0.5), n(3, 1, 0.5), n(2, 1, 0.5), n(1, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 26, chord: A7, notes: [n(2, 1, 0.5), n(7, 0, 0.5), n(7, 0, 0.5), n(6, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 27, chord: A,  notes: [n(5, 0, 0.5), n(7, 0, 0.5), n(6, 0, 0.5), n(2, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 28, chord: D,  notes: [n(3, 0, 0.5), n(1, 1, 0.5), n(2, 1, 0.5), n(3, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
      ],
    },
    {
      label: '第5行 · 乐段收束与强奏起势',
      bars: [
        { id: 29, chord: A,  notes: [n(5, 0, 0.5), n(7, 0, 0.5), n(6, 0, 0.25), n(7, 0, 0.25), n(6, 0, 0.25), n(5, 0, 0.25)], slurs: [[2, 5]] },
        { id: 30, chord: A,  notes: [n(3, 0, 0.5), n(5, 0, 0.5), n(6, 0, 0.25), n(7, 0, 0.25), n(6, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 1], [2, 5]] },
        { id: 31, chord: Em, notes: [n(3, 0, 0.5), n(2, 0, 0.5), n(1, 0, 0.5), n(2, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 32, chord: D,  notes: [n(1, 0, 1), n('-', 0, 1)], slurs: [] },
        { id: 33, chord: D,  notes: [n(1, 1, 0.5, { mark: 'f' }), n(1, 1, 0.5), n(2, 1, 0.5), n(3, 1, 0.5)], slurs: [] },
        { id: 34, chord: D,  notes: [n(5, 1, 0.5), n(3, 1, 0.5), n(2, 1, 0.5), n(1, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
      ],
    },
    {
      label: '第6行 · 抒情高潮（倍高音 2̈ 华彩乐句）',
      bars: [
        { id: 35, chord: Em, notes: [n(6, 0, 0.5), n(1, 1, 0.5), n(2, 1, 1)], slurs: [[0, 1]] },
        { id: 36, chord: Em, notes: [n(2, 1, 1.5, { tieFromPrev: true }), n(3, 1, 0.25), n(2, 1, 0.25)], slurs: [[1, 2]] },
        { id: 37, chord: A,  notes: [n(5, 1, 0.5, { mark: 'f' }), n(5, 1, 0.5), n(6, 1, 0.5), n(2, 2, 0.5)], slurs: [[2, 3]] },
        { id: 38, chord: A,  notes: [n(7, 1, 0.5), n(6, 1, 0.5), n(5, 1, 1)], slurs: [[0, 1]] },
        { id: 39, chord: A,  notes: [n(5, 1, 1.5, { tieFromPrev: true }), n(6, 1, 0.5)], slurs: [] },
        { id: 40, chord: D,  notes: [n(3, 1, 0.5), n(2, 1, 0.5), n(1, 1, 1)], slurs: [[0, 1]] },
        { id: 41, chord: D,  notes: [n(1, 1, 1.5, { tieFromPrev: true }), n(2, 1, 0.5)], slurs: [] },
      ],
      crossSlurs: [
        { fromBar: 35, fromKey: 'n_2', toBar: 36, toKey: 'n_0', isTie: true },
        { fromBar: 38, fromKey: 'n_2', toBar: 39, toKey: 'n_0', isTie: true },
        { fromBar: 40, fromKey: 'n_2', toBar: 41, toKey: 'n_0', isTie: true },
      ],
    },
    {
      label: '第7行 · 回归中音与「下把」高把位对答',
      bars: [
        { id: 42, chord: A,  notes: [n(7, 0, 0.5), n(6, 0, 0.5), n(5, 0, 0.5), n(5, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 43, chord: D,  notes: [n(3, 0, 0.5), n(2, 0, 0.5), n(1, 0, 1)], slurs: [[0, 1]] },
        { id: 44, chord: D,  notes: [n(1, 0, 1.5, { tieFromPrev: true }), n(2, 0, 0.5, { trill: true })], slurs: [] },
        { id: 45, chord: D,  notes: [n(1, 0, 0.5, { mark: '下把' }), n(1, 1, 0.5), n(1, 0, 0.5), n(1, 1, 0.5)], slurs: [] },
        { id: 46, chord: Bm, notes: [n(6, 1, 0.5), n(3, 1, 0.5), n(7, 1, 0.5), n(2, 1, 0.5, { trill: true })], slurs: [] },
        { id: 47, chord: D,  notes: [n(1, 1, 0.5), n(1, 1, 0.5), n(1, 0, 0.5), n(2, 1, 0.5, { trill: true })], slurs: [] },
        { id: 48, chord: D,  notes: [n(1, 1, 0.5), n(1, 1, 0.5), n(1, 0, 0.5), n(1, 1, 0.5)], slurs: [] },
        { id: 49, chord: A,  notes: [n(6, 1, 0.5), n(5, 1, 0.5, { trill: true }), n(1, 2, 0.5), n(7, 1, 0.5)], slurs: [] },
      ],
      crossSlurs: [
        { fromBar: 43, fromKey: 'n_2', toBar: 44, toKey: 'n_0', isTie: true },
      ],
    },
    {
      label: '第8行 · 晶莹下行与柔美回顾',
      bars: [
        { id: 50, chord: A,  notes: [n(6, 1, 0.5), n(5, 1, 0.5), n(3, 1, 0.25), n(5, 1, 0.25), n(6, 1, 0.25), n(5, 1, 0.25)], slurs: [[2, 3], [4, 5]] },
        { id: 51, chord: D,  notes: [n(3, 1, 0.5), n(2, 1, 0.5), n(1, 1, 0.25), n(2, 1, 0.25), n(3, 1, 0.25), n(2, 1, 0.25)], slurs: [[2, 3], [4, 5]] },
        { id: 52, chord: A,  notes: [n(1, 1, 0.5), n(5, 1, 0.5), n(7, 0, 0.5), n(6, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 53, chord: A,  notes: [n(5, 0, 0.5), n(5, 0, 0.5), n(3, 0, 0.5), n(6, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 54, chord: D,  notes: [n(5, 0, 0.5), n(1, 0, 0.5), n(2, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 55, chord: D,  notes: [n(5, 0, 0.5), n(1, 1, 0.5), n(6, 0, 0.25), n(1, 1, 0.25), n(6, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 1], [2, 5]] },
        { id: 56, chord: D,  notes: [n(3, 0, 0.5), n(5, 0, 0.5), n(1, 0, 0.5), n(2, 0, 0.5)], slurs: [[0, 1]] },
        { id: 57, chord: D,  notes: [n(3, 0, 0.25, { mark: '柔美' }), n(5, 0, 0.25), n(3, 0, 0.25), n(2, 0, 0.25), n(1, 0, 0.25), n(2, 0, 0.25), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 7]] },
      ],
    },
    {
      label: '第9行 · 欢悦终结（渐慢 · Fine / D.C.）',
      bars: [
        { id: 58, chord: Em, notes: [n(2, 0, 0.5), n(2, 1, 0.5), n(2, 1, 0.5), n(3, 1, 0.25), n(2, 1, 0.25)], slurs: [[0, 4]] },
        { id: 59, chord: D,  notes: [n(5, 1, 0.5), n(3, 1, 0.5), n(2, 1, 0.5), n(1, 1, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 60, chord: Bm, notes: [n(6, 0, 0.5), n(2, 1, 0.5), n(7, 0, 0.5), n(6, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 61, chord: A,  notes: [n(5, 0, 0.5), n(5, 0, 0.5), n(3, 0, 0.5), n(2, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 62, chord: D,  notes: [n(1, 0, 0.5), n(2, 0, 0.5), n(1, 0, 1)], slurs: [[0, 2]] },
        { id: 63, chord: G,  notes: [n(3, 0, 0.75, { gr: { p: '5', oct: 0 }, mark: '渐慢' }), n(2, 0, 0.25), n(1, 0, 0.75), n(2, 0, 0.25)], slurs: [[0, 3]] },
        { id: 64, rightBar: 'fine', chord: D, notes: [n(1, 0, 1), n('-', 0, 1)], slurs: [] },
      ],
    },
  ],
};
