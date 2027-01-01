// ============================================================================
// 《赛马》— 黄海怀 曲 / 沈利群 改编 (1=F, 6 3弦, 2/4, 118 Measures)
// 完整三部曲式（A段奔腾 → B段蒙古民歌《红旗歌》→ 跳弓变奏 → 拨奏与扬琴呼应 → A'高潮尾声）
// ============================================================================

const n = (p, oct = 0, d = 1.0, extra = {}) => {
  const u = extra.u !== undefined
    ? extra.u
    : (d === 0.5 ? 1 : (d === 0.25 ? 2 : (d === 0.75 ? 1 : (d === 0.125 ? 3 : 0))));
  const dot = extra.dot !== undefined ? extra.dot : (d === 1.5 || d === 0.75 || d === 0.375);
  return { p: String(p), oct, d, u, ...(dot ? { dot: true } : {}), ...extra };
};

const run16 = (seq, extraFirst = {}) =>
  seq.map(([p, oct], i) => n(p, oct, 0.25, i === 0 ? extraFirst : {}));

const pizzBar = (id, chord, seq, accompSeq, extraFirst = {}) => ({
  id,
  chord,
  notes: seq.map(([p, oct], i) =>
    n(p, oct, 0.5, { pizz: p !== 0 && p !== '0', ...(i === 0 ? extraFirst : {}) })
  ),
  slurs: [],
  accompNotes: accompSeq.map(([p, oct, d = 0.25]) => ({ p: String(p), oct, d, vel: 0.17 })),
});

// D minor / F major pentatonic voicings (relative to baseRootMidi = F4; 6̣ = D4 = -3)
const Dm = [-3, 0, 4];    // D - F - A  (6̣ - 1 - 3)
const C  = [-5, -1, 2];   // C - E - G  (5̣ - 7̣ - 2)
const C5 = [-5, 2, 7];    // C - G - C  (5̣ - 2 - 5)
const F  = [0, 4, 7];     // F - A - C  (1 - 3 - 5)
const Gm = [-10, -3, 2];  // G - D - G  (2̣ - 6̣ - 2)
const Am = [-8, -3, 4];   // A - D - A  (3̣ - 6̣ - 3)

export default {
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
  stringHint: '6 3弦',
  baseRootMidi: 65, // F4 (so 6̣ = D4 open inner string, 3 = A4 open outer string)
  timeSignature: { beats: 2, beatValue: 4 },
  beatLabels: ['强', '弱'],
  defaultBpm: 140,
  bpmRange: [68, 176],
  defaultTimbre: 'erhu',
  preludeText: '奔放、热烈地',
  excerpt: '取材于蒙古族民歌《红旗歌》，融合快弓、跳弓、拨奏与马嘶华彩，尽显万马奔腾之气势…',
  notesHint: '全曲采用 F 调（6 3 弦），建议初学时将速度调至 80–100 BPM 慢练十六分音符颗粒性。第 57–72 小节为清脆的跳弓变奏，第 73–87 小节进入特色「拨奏」乐段（开启「轻伴奏」可同步聆听扬琴《红旗歌》呼应声部），尾声第 105–118 小节逐级渐强推向骏马嘶鸣高潮。',

  transposePresets: [
    { value: 0,  label: '原谱调性（1=F · 6 3弦）' },
    { value: -3, label: 'D 调练习版（1=D，降3半音）' },
    { value: -5, label: 'C 调视唱版（1=C，降5半音）' },
    { value: 2,  label: 'G 调高亢版（1=G，升2半音）' },
  ],

  modes: [
    {
      id: 'full',
      label: '完整原版（A段 → B段红旗歌 → 跳弓 → 拨奏 → 尾声）',
      sections: [
        { name: 'A段 · 群马奔腾', branch: 'v1', keyOffset: 0, bars: [[1, 40]] },
        { name: 'B段 · 欢乐抒情', branch: 'v1', keyOffset: 0, bars: [[41, 56]] },
        { name: 'B\'段 · 跳弓变奏', branch: 'v1', keyOffset: 0, bars: [[57, 72]] },
        { name: '拨奏 · 扬琴呼应', branch: 'v1', keyOffset: 0, bars: [[73, 87]] },
        { name: 'A\'段 · 高潮尾声', branch: 'v1', keyOffset: 0, bars: [[88, 118]] },
      ],
    },
    {
      id: 'section_a',
      label: 'A段快板精练（第1–40小节）',
      sections: [
        { name: 'A段 · 群马奔腾', branch: 'v1', keyOffset: 0, bars: [[1, 40]] },
      ],
    },
    {
      id: 'section_b',
      label: 'B段歌唱与跳弓精练（第41–72小节）',
      sections: [
        { name: 'B段 · 欢乐抒情', branch: 'v1', keyOffset: 0, bars: [[41, 56]] },
        { name: 'B\'段 · 跳弓变奏', branch: 'v1', keyOffset: 0, bars: [[57, 72]] },
      ],
    },
    {
      id: 'section_pizz',
      label: '拨奏与高潮冲刺精练（第73–118小节）',
      sections: [
        { name: '拨奏 · 扬琴呼应', branch: 'v1', keyOffset: 0, bars: [[73, 87]] },
        { name: 'A\'段 · 高潮尾声', branch: 'v1', keyOffset: 0, bars: [[88, 118]] },
      ],
    },
  ],

  lines: [
    // ======================= A段 · 奔放、热烈地 (Bars 1–40) =======================
    {
      label: '第1行 · A段起势（骏马奔腾主题）',
      bars: [
        { id: 1, leftBar: 'double', chord: Dm, notes: [n(6, 0, 1.5, { mark: 'f' }), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 2]] },
        { id: 2, chord: Dm, notes: [n(6, 0, 1.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 2]] },
        { id: 3, chord: Dm, notes: [n(6, 0, 1.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[0, 2]] },
        { id: 4, chord: Dm, notes: [n(6, 0, 1.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[1, 2]] },
        { id: 5, chord: Dm, notes: run16([[6,0],[5,0],[3,0],[5,0],[6,0],[5,0],[3,0],[5,0]], { mark: 'p' }), slurs: [[0, 3], [4, 7]] },
        { id: 6, chord: Dm, notes: run16([[6,0],[5,0],[3,0],[5,0],[6,0],[5,0],[3,0],[5,0]]), slurs: [[0, 3], [4, 7]] },
        { id: 7, chord: Dm, notes: [n(6, 0, 0.5, { staccato: true }), n(6, 0, 0.5, { gr: { p: '5', oct: 0 }, staccato: true }), n(6, 0, 0.5, { staccato: true }), n(6, 0, 0.5, { gr: { p: '5', oct: 0 }, staccato: true })], slurs: [] },
      ],
    },
    {
      label: '第2行 · 蹄声疾驰与强弱交替',
      bars: [
        { id: 8,  chord: Dm, notes: [n(6, 0, 0.5, { staccato: true }), n(6, 0, 0.5, { gr: { p: '5', oct: 0 }, staccato: true }), n(6, 0, 0.5, { staccato: true }), n(6, 0, 0.5, { gr: { p: '5', oct: 0 }, staccato: true })], slurs: [] },
        { id: 9,  chord: Dm, notes: [n(6, -1, 0.5, { mark: 'f' }), n(3, 0, 0.5), n(1, 0, 0.5), n(6, -1, 0.5)], slurs: [[0, 1]] },
        { id: 10, chord: Am, notes: [n(3, 0, 0.5), n(6, 0, 0.5), n(5, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1]] },
        { id: 11, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[3,0],[2,0],[1,0]], { mark: 'p' }), slurs: [[0, 3], [4, 7]] },
        { id: 12, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[3,0],[2,0],[1,0]]), slurs: [[0, 3], [4, 7]] },
        { id: 13, chord: Dm, notes: [n(6, -1, 0.5, { mark: 'f' }), n(3, 0, 0.5), n(1, 0, 0.5), n(6, -1, 0.5)], slurs: [[0, 1]] },
        { id: 14, chord: Am, notes: [n(3, 0, 0.5), n(6, 0, 0.5), n(5, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1]] },
      ],
    },
    {
      label: '第3行 · 商音回旋与蓄势奔跑',
      bars: [
        { id: 15, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[3,0],[2,0],[1,0]], { mark: 'p' }), slurs: [[0, 3], [4, 7]] },
        { id: 16, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[3,0],[2,0],[1,0]]), slurs: [[0, 3], [4, 7]] },
        { id: 17, chord: C5, notes: [n(2, 0, 1.5), n(6, -1, 0.25), n(1, 0, 0.25)], slurs: [[0, 2]] },
        { id: 18, chord: C5, notes: [n(2, 0, 1.5), n(6, -1, 0.25), n(1, 0, 0.25)], slurs: [[0, 2]] },
        { id: 19, chord: C5, notes: [n(2, 0, 1.5), n(6, -1, 0.25), n(1, 0, 0.25)], slurs: [[0, 2]] },
        { id: 20, chord: C5, notes: [n(2, 0, 1.5), n(6, -1, 0.25), n(1, 0, 0.25)], slurs: [[0, 2]] },
        { id: 21, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[3,0],[2,0],[1,0]], { mark: 'p' }), slurs: [[0, 3], [4, 7]] },
      ],
    },
    {
      label: '第4行 · 渐强冲锋与高音豪迈强奏',
      bars: [
        { id: 22, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[3,0],[2,0],[1,0]]), slurs: [[0, 3], [4, 7]] },
        { id: 23, chord: C5, notes: [n(2, 0, 0.5, { mark: '渐强' }), n(2, 0, 0.5, { gr: { p: '1', oct: 0 } }), n(2, 0, 0.5), n(2, 0, 0.5, { gr: { p: '1', oct: 0 } })], slurs: [] },
        { id: 24, chord: C5, notes: [n(2, 0, 0.5), n(2, 0, 0.5, { gr: { p: '1', oct: 0 } }), n(2, 0, 0.5), n(2, 0, 0.5, { gr: { p: '1', oct: 0 } })], slurs: [[2, 3]] },
        { id: 25, chord: Dm, notes: [n(6, 1, 1, { mark: 'ff' }), n(6, 0, 1)], slurs: [] },
        { id: 26, chord: F,  notes: [n(5, 0, 1), n(3, 0, 1)], slurs: [] },
        { id: 27, chord: C5, notes: [n(2, 0, 1), n(5, 0, 1)], slurs: [] },
        { id: 28, chord: F,  notes: [n(3, 0, 1), n(1, 0, 1)], slurs: [] },
      ],
    },
    {
      label: '第5行 · 低音回声与空弦驰骋',
      bars: [
        { id: 29, chord: Dm, notes: [n(6, -1, 1, { mark: 'mp' }), n(6, 0, 1)], slurs: [] },
        { id: 30, chord: F,  notes: [n(5, 0, 1), n(3, 0, 1)], slurs: [] },
        { id: 31, chord: C5, notes: [n(2, 0, 1), n(5, 0, 1)], slurs: [] },
        { id: 32, chord: F,  notes: [n(3, 0, 1), n(1, 0, 1)], slurs: [] },
        { id: 33, chord: Dm, notes: [n(6, -1, 1.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2]] },
        { id: 34, chord: Dm, notes: [n(6, -1, 1.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2]] },
        { id: 35, chord: Dm, notes: [n(6, -1, 1.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2]] },
      ],
    },
    {
      label: '第6行 · A段收束与 B段《红旗歌》起句',
      bars: [
        { id: 36, chord: Dm, notes: [n(6, -1, 1.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2]] },
        { id: 37, chord: Dm, notes: run16([[6,-1],[2,0],[1,0],[2,0],[6,-1],[2,0],[1,0],[2,0]]), slurs: [[0, 3], [4, 7]] },
        { id: 38, chord: Dm, notes: run16([[6,-1],[2,0],[1,0],[2,0],[6,-1],[2,0],[1,0],[2,0]]), slurs: [[0, 3], [4, 7]] },
        { id: 39, chord: Dm, notes: [n(6, -1, 1), n(6, -1, 0.5), n(6, -1, 0.5)], slurs: [] },
        { id: 40, chord: Dm, notes: [n(6, -1, 1), n('-', 0, 1)], slurs: [] },
        { id: 41, chord: Dm, notes: [n(3, 0, 1, { mark: '欢乐地' }), n(6, 0, 0.75), n(1, 1, 0.25)], slurs: [[1, 2]] },
        { id: 42, chord: C5, notes: [n(5, 0, 1.5), n(3, 0, 0.5)], slurs: [[0, 1]] },
      ],
    },

    // ======================= B段 · 欢乐地（蒙古民歌《红旗歌》）(Bars 41–56) =======================
    {
      label: '第7行 · B段抒情歌唱（蒙古民歌《红旗歌》）',
      bars: [
        { id: 43, chord: C5, notes: [n(5, 0, 0.5), n(6, 0, 0.5), n(1, 1, 1, { trill: true })], slurs: [[0, 1]] },
        { id: 44, chord: Dm, notes: [n(6, 0, 1), n('-', 0, 1)], slurs: [] },
        { id: 45, chord: Dm, notes: [n(3, 0, 1), n(6, 0, 0.75), n(1, 1, 0.25)], slurs: [[1, 2]] },
        { id: 46, chord: C5, notes: [n(5, 0, 1), n(5, 0, 0.5), n(3, 0, 0.5)], slurs: [[1, 2]] },
        { id: 47, chord: C,  notes: [n(2, 0, 0.5), n(3, 0, 0.5), n(6, 0, 0.5), n(5, 0, 0.5)], slurs: [[0, 1]] },
        { id: 48, chord: Am, notes: [n(3, 0, 1), n('-', 0, 1)], slurs: [] },
        { id: 49, chord: F,  notes: [n(5, 0, 1), n(6, 0, 0.75), n(1, 1, 0.25)], slurs: [[1, 2]] },
      ],
    },
    {
      label: '第8行 · B段高扬舒展与颤音收束',
      bars: [
        { id: 50, chord: Dm, notes: [n(1, 1, 1.5, { mark: 'f' }), n(6, 0, 0.5)], slurs: [[0, 1]] },
        { id: 51, chord: C,  notes: [n(2, 0, 0.5), n(3, 0, 0.5), n(6, 0, 0.5), n(5, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 52, chord: Am, notes: [n(3, 0, 1), n(3, 0, 0.5, { mark: 'p' }), n(2, 0, 0.5)], slurs: [[1, 2]] },
        { id: 53, chord: F,  notes: [n(1, 0, 0.75), n(2, 0, 0.25), n(3, 0, 0.5), n(5, 0, 0.5)], slurs: [] },
        { id: 54, chord: Dm, notes: [n(6, 0, 1), n(6, 0, 1)], slurs: [] },
        { id: 55, chord: F,  notes: [n(2, 0, 0.5), n(3, 0, 0.5), n(1, 1, 1, { trill: true })], slurs: [] },
        { id: 56, chord: Dm, notes: [n(6, 0, 1), n('-', 0, 1)], slurs: [] },
      ],
    },

    // ======================= B'段 · 跳弓变奏 (Bars 57–72) =======================
    {
      label: '第9行 · B\'段清脆跳弓变奏（前句）',
      bars: [
        { id: 57, chord: Dm, notes: [n(3, 0, 0.5, { mark: '跳弓' }), n(3, 0, 0.25), n(3, 0, 0.25), n(6, 0, 0.5, { staccato: true }), n(1, 1, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 58, chord: C5, notes: [n(5, 0, 0.5), n(5, 0, 0.25), n(5, 0, 0.25), n(5, 0, 0.5, { staccato: true }), n(3, 0, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 59, chord: C5, notes: [n(5, 0, 0.5), n(5, 0, 0.25), n(6, 0, 0.25), n(1, 1, 0.5), n(2, 1, 0.25), n(1, 1, 0.25)], slurs: [] },
        { id: 60, chord: Dm, notes: [n(6, 0, 0.5), n(6, 0, 0.25), n(6, 0, 0.25), n(6, 0, 0.5, { staccato: true }), n(6, 0, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 61, chord: Dm, notes: [n(3, 0, 0.5), n(3, 0, 0.25), n(3, 0, 0.25), n(6, 0, 0.5, { staccato: true }), n(1, 1, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 62, chord: C5, notes: [n(5, 0, 0.5), n(5, 0, 0.25), n(5, 0, 0.25), n(5, 0, 0.5, { staccato: true }), n(3, 0, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 63, chord: C,  notes: [n(2, 0, 0.5), n(2, 0, 0.25), n(3, 0, 0.25), n(6, 0, 0.5, { staccato: true }), n(5, 0, 0.5, { staccato: true })], slurs: [[3, 4]] },
      ],
    },
    {
      label: '第10行 · B\'段跳弓变奏与飞驰十六分音符过渡',
      bars: [
        { id: 64, chord: Dm, notes: [n(3, 0, 0.5), n(3, 0, 0.25), n(5, 0, 0.25), n(3, 0, 0.5, { staccato: true }), n(6, -1, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 65, chord: F,  notes: [n(5, 0, 0.5), n(5, 0, 0.25), n(5, 0, 0.25), n(6, 0, 0.5, { staccato: true }), n(1, 1, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 66, chord: F,  notes: [n(1, 1, 0.5), n(1, 1, 0.25), n(1, 1, 0.25), n(1, 1, 0.5, { staccato: true }), n(6, 0, 0.5, { staccato: true })], slurs: [[3, 4]] },
        { id: 67, chord: C,  notes: [n(2, 0, 0.5), n(2, 0, 0.25), n(3, 0, 0.25), n(6, 0, 0.5), n(5, 0, 0.5)], slurs: [] },
        { id: 68, chord: Am, notes: [n(3, 0, 0.5), n(3, 0, 0.25), n(5, 0, 0.25), n(3, 0, 0.5), n(2, 0, 0.5)], slurs: [] },
        { id: 69, chord: F,  notes: run16([[1,0],[6,-1],[1,0],[2,0],[3,0],[2,0],[3,0],[5,0]], { mark: '渐强' }), slurs: [] },
        { id: 70, chord: Dm, notes: run16([[6,0],[5,0],[6,0],[1,1],[5,0],[6,0],[5,0],[3,0]]), slurs: [] },
      ],
    },

    // ======================= 拨奏段 · 弹拨呼应 (Bars 71–87) =======================
    {
      label: '第11行 · 特色「拨奏」乐段（二胡弹拨 + 扬琴主题呼应）',
      bars: [
        { id: 71, chord: C5, notes: run16([[2,0],[3,0],[2,0],[1,0],[2,0],[1,0],[6,-1],[1,0]]), slurs: [] },
        { id: 72, chord: Dm, notes: [n(6, -1, 1), n(6, 0, 1)], slurs: [] },
        pizzBar(73, Dm, [[0,0],[6,-1],[1,0],[3,0]], [[3,0],[3,0],[3,0],[3,0],[6,0],[6,0],[6,0],[6,0]], { mark: '拨奏' }),
        pizzBar(74, Dm, [[0,0],[6,-1],[1,0],[3,0]], [[5,0],[5,0],[5,0],[5,0],[5,0],[5,0],[3,0],[3,0]]),
        pizzBar(75, C,  [[0,0],[2,0],[7,-1],[2,0]], [[5,0],[5,0],[6,0],[6,0],[1,1],[1,1],[1,1],[1,1]]),
        pizzBar(76, Dm, [[6,-1],[3,0],[1,0],[3,0]], [[6,0],[6,0],[6,0],[6,0],[6,0],[6,0],[6,0],[6,0]]),
        pizzBar(77, Dm, [[0,0],[6,-1],[1,0],[3,0]], [[3,0],[3,0],[3,0],[3,0],[6,0],[6,0],[6,0],[6,0]]),
      ],
    },
    {
      label: '第12行 · 拨奏推进（草原欢腾律动）',
      bars: [
        pizzBar(78, Dm, [[0,0],[6,-1],[1,0],[3,0]], [[5,0],[5,0],[5,0],[5,0],[5,0],[5,0],[3,0],[3,0]]),
        pizzBar(79, C,  [[0,0],[2,0],[7,-1],[2,0]], [[2,0],[2,0],[3,0],[3,0],[6,0],[6,0],[5,0],[5,0]]),
        pizzBar(80, Dm, [[6,-1],[3,0],[1,0],[3,0]], [[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[3,0]]),
        pizzBar(81, F,  [[0,0],[6,-1],[1,0],[3,0]], [[5,0],[5,0],[5,0],[5,0],[6,0],[6,0],[1,1],[1,1]]),
        pizzBar(82, F,  [[0,0],[6,-1],[1,0],[3,0]], [[1,1],[1,1],[1,1],[1,1],[1,1],[1,1],[6,0],[6,0]]),
        pizzBar(83, C,  [[0,0],[2,0],[7,-1],[2,0]], [[2,0],[2,0],[3,0],[3,0],[6,0],[6,0],[5,0],[5,0]]),
        pizzBar(84, Dm, [[6,-1],[3,0],[1,0],[3,0]], [[3,0],[3,0],[3,0],[3,0],[3,0],[3,0],[2,0],[2,0]]),
      ],
    },
    {
      label: '第13行 · 拨奏收尾与 A\'段「拉奏」再现',
      bars: [
        pizzBar(85, F,  [[0,0],[5,0],[3,0],[2,0]],  [[1,0],[1,0],[2,0],[2,0],[3,0],[3,0],[5,0],[5,0]]),
        pizzBar(86, Dm, [[1,0],[2,0],[1,0],[6,-1]], [[6,0],[6,0],[6,0],[6,0],[6,0],[6,0],[6,0],[6,0]]),
        pizzBar(87, C5, [[2,0],[2,0],[3,0],[1,0]],  [[2,0],[2,0],[3,0],[3,0],[1,0],[1,0],[2,0],[2,0]]),
        { id: 88, chord: Dm, notes: [n(6, -1, 1.5, { mark: '拉奏' }), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[1, 2]] },
        { id: 89, chord: Dm, notes: [n(6, 0, 1.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[1, 2]] },
        { id: 90, chord: Dm, notes: [n(6, 0, 1.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[1, 2]] },
        { id: 91, chord: Dm, notes: [n(6, 0, 1.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[1, 2]] },
      ],
    },

    // ======================= A'段 · 再现与高潮尾声 (Bars 92–118) =======================
    {
      label: '第14行 · A\'段快弓疾驰再现',
      bars: [
        { id: 92, chord: Dm, notes: [n(6, -1, 1.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2]] },
        { id: 93, chord: F,  notes: run16([[3,0],[2,0],[3,0],[5,0],[6,0],[1,1],[6,0],[5,0]], { mark: 'p' }), slurs: [] },
        { id: 94, chord: F,  notes: run16([[3,0],[2,0],[3,0],[5,0],[6,0],[1,1],[6,0],[5,0]]), slurs: [] },
        { id: 95, chord: F,  notes: [n(3, 0, 0.25), n(5, 0, 0.25), n(3, 0, 0.25), n(2, 0, 0.25), n(1, 0, 0.5), n(3, 0, 0.5)], slurs: [] },
        { id: 96, chord: Dm, notes: [n(6, -1, 1.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2]] },
        { id: 97, chord: F,  notes: run16([[3,0],[2,0],[3,0],[5,0],[6,0],[1,1],[6,0],[5,0]], { mark: 'mf' }), slurs: [] },
        { id: 98, chord: F,  notes: run16([[3,0],[2,0],[3,0],[5,0],[6,0],[1,1],[6,0],[5,0]]), slurs: [] },
      ],
    },
    {
      label: '第15行 · 策马扬鞭与号角呼应',
      bars: [
        { id: 99,  chord: F,  notes: [n(3, 0, 0.25), n(5, 0, 0.25), n(3, 0, 0.25), n(2, 0, 0.25), n(1, 0, 0.5), n(3, 0, 0.5)], slurs: [] },
        { id: 100, chord: Dm, notes: [n(6, -1, 1.5), n(3, 0, 0.25), n(6, 0, 0.25)], slurs: [[1, 2]] },
        { id: 101, chord: Dm, notes: [n(1, 1, 0.5, { mark: 'f' }), n(6, 0, 0.5), n(6, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 102, chord: Dm, notes: [n(1, 1, 0.5), n(6, 0, 0.5), n(6, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 103, chord: Dm, notes: [n(1, 1, 0.5, { mark: 'f' }), n(6, 0, 0.5), n(6, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 104, chord: Dm, notes: [n(1, 1, 0.5), n(6, 0, 0.5), n(6, 0, 0.5), n(3, 0, 0.5)], slurs: [[0, 1], [2, 3]] },
        { id: 105, chord: F,  notes: [n(1, 0, 0.5, { mark: '渐强' }), n(6, -1, 0.25), n(1, 0, 0.25), n(2, 0, 0.5), n(1, 0, 0.25), n(2, 0, 0.25)], slurs: [[1, 2], [4, 5]] },
      ],
    },
    {
      label: '第16行 · 逐级冲刺（高把位飞驰）',
      bars: [
        { id: 106, chord: F,  notes: [n(3, 0, 0.5), n(2, 0, 0.25), n(3, 0, 0.25), n(5, 0, 0.5), n(3, 0, 0.25), n(5, 0, 0.25)], slurs: [[1, 2], [4, 5]] },
        { id: 107, chord: Dm, notes: [n(5, 0, 0.5), n(3, 0, 0.25), n(5, 0, 0.25), n(6, 0, 0.5), n(5, 0, 0.25), n(6, 0, 0.25)], slurs: [[1, 2], [4, 5]] },
        { id: 108, chord: F,  notes: [n(1, 1, 0.5), n(6, 0, 0.25), n(1, 1, 0.25), n(2, 1, 0.5), n(1, 1, 0.25), n(2, 1, 0.25)], slurs: [[1, 2], [4, 5]] },
        { id: 109, chord: F,  notes: run16([[3,1],[2,1],[1,1],[2,1],[3,1],[2,1],[1,1],[2,1]]), slurs: [] },
        { id: 110, chord: F,  notes: run16([[3,1],[2,1],[1,1],[2,1],[3,1],[2,1],[1,1],[2,1]]), slurs: [] },
        { id: 111, chord: F,  notes: run16([[3,1],[2,1],[1,1],[2,1],[3,1],[2,1],[1,1],[2,1]]), slurs: [] },
      ],
    },
    {
      label: '第17行 · 骏马嘶鸣与凯旋终曲',
      bars: [
        { id: 112, chord: F,  notes: run16([[3,1],[2,1],[1,1],[2,1],[3,1],[2,1],[3,1],[5,1]]), slurs: [] },
        { id: 113, chord: Dm, notes: [n(6, 1, 1, { trill: true, mark: 'ff' }), n('-', 0, 1)], slurs: [] },
        { id: 114, chord: C5, notes: [n(6, 1, 1, { tieFromPrev: true, trill: true }), n('-', 0, 1)], slurs: [] },
        { id: 115, chord: Gm, notes: [n(6, 1, 1, { tieFromPrev: true, trill: true }), n('-', 0, 1)], slurs: [] },
        { id: 116, chord: Dm, notes: [n(6, 1, 1, { tieFromPrev: true }), n(0, 0, 1)], slurs: [] },
        { id: 117, chord: Dm, notes: [n(6, 0, 1, { staccato: true }), n(6, 0, 1, { staccato: true })], slurs: [] },
        { id: 118, rightBar: 'fine', chord: Dm, notes: [n(6, 1, 1), n('-', 0, 1)], slurs: [] },
      ],
      crossSlurs: [
        { fromBar: 113, fromKey: 'n_0', toBar: 114, toKey: 'n_0', isTie: true },
        { fromBar: 114, fromKey: 'n_0', toBar: 115, toKey: 'n_0', isTie: true },
        { fromBar: 115, fromKey: 'n_0', toBar: 116, toKey: 'n_0', isTie: true },
      ],
    },
  ],
};
