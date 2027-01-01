// ============================================================================
// 《鬼子进村曲》(Devils Entered the Village) — EveryonePiano 双手简谱
// 1=G, 2/4, ♩=96, 47 Measures — 完整钢琴双手大谱表（右手主旋律 + 左手和声低音）
// ============================================================================

const n = (p, oct = 0, d = 1.0, extra = {}) => {
  const u = extra.u !== undefined
    ? extra.u
    : (d === 0.5 ? 1 : (d === 0.25 ? 2 : (d === 0.75 ? 1 : (d === 0.125 ? 3 : 0))));
  const dot = extra.dot !== undefined ? extra.dot : (d === 1.5 || d === 0.75 || d === 0.375);
  return { p: String(p), oct, d, u, ...(dot ? { dot: true } : {}), ...extra };
};

const st = (p, oct = 0, d = 0.5, extra = {}) => n(p, oct, d, { staccato: true, ...extra });

const dy = (pTop, octTop, pBot, octBot, d = 0.5, extra = {}) =>
  n(pTop, octTop, d, { lower: { p: String(pBot), oct: octBot }, ...extra });

const restBar = () => [n(0, 0, 1), n(0, 0, 1)];

const vamp67 = () => [
  dy(6, -1, 7, -2, 0.5),
  dy(6, -1, 7, -2, 0.5),
  dy(6, -1, 7, -2, 0.5),
  dy(6, -1, 7, -2, 0.5),
];

const vampMarch = () => [
  dy(3, -1, 4, -2, 0.5, { staccato: true }),
  dy(3, -1, 4, -2, 0.5, { staccato: true }),
  dy(6, -1, 7, -2, 0.5, { staccato: true }),
  dy(6, -1, 7, -2, 0.5, { staccato: true }),
];

export default {
  id: 'guizijincun',
  title: '鬼子进村曲',
  subtitle: '经典影视配乐 · 钢琴双手简谱 (Devils Entered the Village)',
  composer: '经典影视配乐',
  arranger: 'EveryonePiano',
  lyricist: '',
  category: '影视经典',
  tags: ['钢琴双手', '顿音', '影视配乐', '2/4'],
  difficulty: '进阶',
  grandStaff: true,
  keyDisplay: '1=G',
  baseRootMidi: 67, // G4
  timeSignature: { beats: 2, beatValue: 4 },
  beatLabels: ['强', '弱'],
  defaultBpm: 96,
  bpmRange: [56, 136],
  defaultTimbre: 'piano',
  preludeText: '诙谐、轻巧地 · 钢琴双手',
  excerpt: '极具辨识度的诙谐顿音进行曲，由低音区单手潜行起势，随后双手复调对答与鼓点式和弦层层推进…',
  notesHint: '全曲采用双手大谱表排布：第 1–9 小节为右手低音区轻巧顿音独奏，第 10 小节左手加入形成谐趣复调，第 26–35 小节左手双音柱式伴奏营造行军鼓点律动。可在「演奏设置」中随时关闭「左手伴奏」单练右手。',

  transposePresets: [
    { value: 0,  label: '原谱调性（1=G）' },
    { value: -2, label: '低全音（1=F，降2半音）' },
    { value: 2,  label: '明亮调（1=A，升2半音）' },
    { value: 5,  label: 'C 调视奏（1=C，升5半音）' },
    { value: -7, label: 'C 调低音（1=C，降7半音）' },
  ],

  modes: [
    {
      id: 'full',
      label: '完整原版（全曲 47 小节 · 双手原谱）',
      sections: [
        { name: '潜行主题', branch: 'v1', keyOffset: 0, bars: [[1, 9]] },
        { name: '双手复调', branch: 'v1', keyOffset: 0, bars: [[10, 25]] },
        { name: '柱式行进', branch: 'v1', keyOffset: 0, bars: [[26, 35]] },
        { name: '再现尾声', branch: 'v1', keyOffset: 0, bars: [[36, 47]] },
      ],
    },
    {
      id: 'double',
      label: '两遍连奏（反复演艺 · 94 小节）',
      sections: [
        { name: '第一遍', branch: 'v1', keyOffset: 0, bars: [[1, 47]] },
        { name: '第二遍', branch: 'v1', keyOffset: 0, bars: [[1, 47]] },
      ],
    },
    {
      id: 'part1',
      label: '前半段精练（第 1–25 小节）',
      sections: [
        { name: '潜行主题', branch: 'v1', keyOffset: 0, bars: [[1, 9]] },
        { name: '双手复调', branch: 'v1', keyOffset: 0, bars: [[10, 25]] },
      ],
    },
    {
      id: 'part2',
      label: '后半段行进与尾声精练（第 26–47 小节）',
      sections: [
        { name: '柱式行进', branch: 'v1', keyOffset: 0, bars: [[26, 35]] },
        { name: '再现尾声', branch: 'v1', keyOffset: 0, bars: [[36, 47]] },
      ],
    },
  ],

  lines: [
    // ======================= Page 1: Systems 1–5 (Bars 1–25) =======================
    {
      label: '第1行 · 右手潜行主题（低音区轻巧顿音）',
      bars: [
        {
          id: 1, chord: [],
          notes: [st(3, -1, 0.5), st(4, -1, 0.5), st(6, -1, 0.5), st(7, -1, 0.5)],
          leftNotes: restBar(),
        },
        {
          id: 2, chord: [],
          notes: [n(3, 0, 1), n(7, -1, 0.5), n(6, -1, 0.5)],
          leftNotes: restBar(),
        },
        {
          id: 3, chord: [],
          notes: [n(4, -1, 1), st(6, -1, 0.5), st(4, -1, 0.5)],
          leftNotes: restBar(),
        },
        {
          id: 4, chord: [],
          notes: [n(3, -1, 0.5), n(1, -1, 0.5), n(3, -1, 1)],
          leftNotes: restBar(),
        },
        {
          id: 5, chord: [],
          notes: [st(4, -1, 0.5), st(7, -1, 0.5), st(4, -1, 1)],
          leftNotes: restBar(),
        },
      ],
    },
    {
      label: '第2行 · 主题收束与高八度双手进入',
      bars: [
        {
          id: 6, chord: [],
          notes: [n(3, -1, 1), n(7, -1, 0.5), n(6, -1, 0.5)],
          leftNotes: restBar(),
        },
        {
          id: 7, chord: [],
          notes: [n(3, -1, 1), st(4, -1, 0.5), st(5, -1, 0.5, { acc: '#' })],
          leftNotes: restBar(),
        },
        {
          id: 8, chord: [],
          notes: [n(4, -1, 0.5), n(3, -1, 0.5), n(1, -1, 1)],
          leftNotes: restBar(),
        },
        {
          id: 9, chord: [],
          notes: [st(3, 0, 0.5), st(4, 0, 0.5), st(6, 0, 0.5), st(7, 0, 0.5)],
          leftNotes: restBar(),
        },
        {
          id: 10, chord: [],
          notes: [n(3, 1, 1), n(7, 0, 0.5), n(6, 0, 0.5)],
          leftNotes: [st(7, -2, 0.5), st(1, -1, 0.5), st(3, -1, 0.5), st(4, -1, 0.5)],
        },
      ],
    },
    {
      label: '第3行 · 双手复调对答（升音 ♯5 诙谐转折）',
      bars: [
        {
          id: 11, chord: [],
          notes: [n(4, 0, 1), st(6, 0, 0.5), st(4, 0, 0.5)],
          leftNotes: [n(7, -2, 1), n(4, -1, 0.5), n(3, -1, 0.5)],
        },
        {
          id: 12, chord: [],
          notes: [n(3, 0, 0.5), n(1, 0, 0.5), n(3, 0, 1)],
          leftNotes: [n(1, -1, 1), st(3, -1, 0.5), st(1, -1, 0.5)],
        },
        {
          id: 13, chord: [],
          notes: [st(4, 0, 0.5), st(6, 0, 0.5), st(4, 0, 1)],
          leftNotes: [n(7, -2, 0.5), n(5, -2, 0.5), n(7, -2, 1)],
        },
        {
          id: 14, chord: [],
          notes: [n(3, 0, 1), n(7, 0, 0.5), n(6, 0, 0.5)],
          leftNotes: [st(1, -1, 0.5), st(4, -1, 0.5), st(1, -1, 1)],
        },
        {
          id: 15, chord: [],
          notes: [n(3, 0, 1), st(4, 0, 0.5), st(5, 0, 0.5, { acc: '#' })],
          leftNotes: [n(7, -2, 1), n(4, -1, 0.5), n(3, -1, 0.5)],
        },
      ],
    },
    {
      label: '第4行 · 错拍切分与高音跳进',
      bars: [
        {
          id: 16, chord: [],
          notes: [n(4, 0, 0.5), n(3, 0, 0.5), n(1, 0, 1)],
          leftNotes: [n(7, -2, 1), st(1, -1, 0.5), st(2, -1, 0.5)],
        },
        {
          id: 17, chord: [],
          notes: [n(0, 0, 1), st(3, 0, 0.5), st(4, 0, 0.5)],
          leftNotes: [n(1, -1, 0.5), n(7, -2, 0.5), n(5, -2, 1, { acc: '#' })],
        },
        {
          id: 18, chord: [],
          notes: [st(6, 0, 0.5), st(7, 0, 0.5), n(3, 1, 1)],
          leftNotes: [st(5, -2, 0.5), st(6, -2, 0.5), st(1, -1, 0.5), st(2, -1, 0.5)],
        },
        {
          id: 19, chord: [],
          notes: [n(7, 0, 0.5), n(6, 0, 0.5), n(4, 0, 1)],
          leftNotes: [n(5, -1, 1), n(2, -1, 0.5), n(1, -1, 0.5)],
        },
        {
          id: 20, chord: [],
          notes: [st(6, 0, 0.5), st(4, 0, 0.5), n(3, 0, 0.5), n(1, 0, 0.5)],
          leftNotes: [n(6, -2, 1), st(1, -1, 0.5), st(6, -2, 0.5)],
        },
      ],
    },
    {
      label: '第5行 · 密集十六分音符顿音衔接',
      bars: [
        {
          id: 21, chord: [],
          notes: [n(3, 0, 1), st(4, 0, 0.5), st(6, 0, 0.5)],
          leftNotes: [n(5, -2, 0.5, { acc: '#' }), n(3, -2, 0.5), n(5, -2, 1)],
        },
        {
          id: 22, chord: [],
          notes: [st(4, 0, 1), n(3, 0, 1)],
          leftNotes: [st(6, -2, 0.5), st(2, -1, 0.5), st(6, -2, 1)],
        },
        {
          id: 23, chord: [],
          notes: [n(7, 0, 0.5), n(6, 0, 0.5), n(3, 0, 1)],
          leftNotes: [n(5, -2, 1, { acc: '#' }), n(2, -1, 0.5), n(1, -1, 0.5)],
        },
        {
          id: 24, chord: [],
          notes: [st(4, 0, 0.5), st(5, 0, 0.5, { acc: '#' }), n(4, 0, 0.5), n(3, 0, 0.5)],
          leftNotes: [n(5, -2, 1, { acc: '#' }), st(6, -2, 0.5), st(7, -2, 0.5)],
        },
        {
          id: 25, chord: [],
          notes: [n(1, 0, 1), st(6, 0, 0.25), st(6, 0, 0.25), st(6, 0, 0.25), st(6, 0, 0.25)],
          leftNotes: [n(6, -2, 0.5), n(5, -2, 0.5, { acc: '#' }), n(3, -2, 1)],
        },
      ],
    },

    // ======================= Page 2: Systems 6–10 (Bars 26–47) =======================
    {
      label: '第6行 · 柱式双音鼓点与欢腾顿音',
      bars: [
        {
          id: 26, chord: [],
          notes: [st(3, 0, 0.5), st(3, 0, 0.5), st(1, 0, 0.5), st(1, 0, 0.5)],
          leftNotes: vamp67(),
        },
        {
          id: 27, chord: [],
          notes: [n(3, 0, 1), st(7, 0, 0.25), st(7, 0, 0.25), st(7, 0, 0.25), st(7, 0, 0.25)],
          leftNotes: vamp67(),
        },
        {
          id: 28, chord: [],
          notes: [st(4, 0, 0.5), st(4, 0, 0.5), st(7, -1, 0.5), st(7, -1, 0.5)],
          leftNotes: vamp67(),
        },
        {
          id: 29, chord: [],
          notes: [n(3, 0, 1), n(0, 0, 1)],
          leftNotes: vamp67(),
        },
        {
          id: 30, chord: [],
          notes: [st(3, -1, 0.5), st(4, -1, 0.5), st(6, -1, 0.5), st(7, -1, 0.5)],
          leftNotes: vampMarch(),
        },
      ],
    },
    {
      label: '第7行 · 强节奏双音进行曲再现与双八度大跳',
      bars: [
        {
          id: 31, chord: [],
          notes: [n(3, 0, 1), n(7, -1, 0.5), n(6, -1, 0.5)],
          leftNotes: vampMarch(),
        },
        {
          id: 32, chord: [],
          notes: [n(4, -1, 1), st(6, -1, 0.5), st(4, -1, 0.5)],
          leftNotes: vampMarch(),
        },
        {
          id: 33, chord: [],
          notes: [n(3, -1, 0.5), n(1, -1, 0.5), n(3, -1, 1)],
          leftNotes: vampMarch(),
        },
        {
          id: 34, chord: [],
          notes: [st(4, -1, 0.5), st(7, -1, 0.5), st(4, -1, 1)],
          leftNotes: vampMarch(),
        },
        {
          id: 35, chord: [],
          notes: [n(3, -1, 1), n(3, 1, 1)],
          leftNotes: vampMarch(),
        },
      ],
    },
    {
      label: '第8行 · 复调再现与轻快呼应',
      bars: [
        {
          id: 36, chord: [],
          notes: [n(7, 0, 0.5), n(6, 0, 0.5), n(4, 0, 1)],
          leftNotes: [st(3, -1, 0.5), st(4, -1, 0.5), n(7, -2, 1)],
        },
        {
          id: 37, chord: [],
          notes: [st(6, 0, 0.5), st(4, 0, 0.5), n(3, 0, 0.5), n(1, 0, 0.5)],
          leftNotes: [n(4, -1, 0.5), n(3, -1, 0.5), n(1, -1, 1)],
        },
        {
          id: 38, chord: [],
          notes: [n(3, 0, 1), n(0, 0, 1)],
          leftNotes: [st(3, -1, 0.5), st(1, -1, 0.5), st(3, -1, 0.5), st(1, -1, 0.5)],
        },
        {
          id: 39, chord: [],
          notes: [st(4, 0, 0.5), st(7, 0, 0.5), st(4, 0, 1)],
          leftNotes: [n(7, -2, 0.5), n(5, -2, 0.5), n(7, -2, 1)],
        },
        {
          id: 40, chord: [],
          notes: [n(3, 0, 1), n(7, 0, 0.5), n(6, 0, 0.5)],
          leftNotes: [st(1, -1, 0.5), st(4, -1, 0.5), st(1, -1, 1)],
        },
      ],
    },
    {
      label: '第9行 · 低音下潜（倍低音 6̤̣ 收势）',
      bars: [
        {
          id: 41, chord: [],
          notes: [n(3, 0, 1), st(4, 0, 0.5), st(5, 0, 0.5, { acc: '#' })],
          leftNotes: [n(7, -2, 1), n(4, -1, 0.5), n(3, -1, 0.5)],
        },
        {
          id: 42, chord: [],
          notes: [n(4, 0, 0.5), n(3, 0, 0.5), n(1, 0, 1)],
          leftNotes: [n(7, -2, 1), st(1, -1, 0.5), st(2, -1, 0.5)],
        },
        {
          id: 43, chord: [],
          notes: [n(0, 0, 1), st(3, 0, 0.5), st(4, 0, 0.5)],
          leftNotes: [n(1, -1, 0.5), n(7, -2, 0.5), n(3, -2, 1)],
        },
        {
          id: 44, chord: [],
          notes: [n(3, 0, 0.5), n(1, 0, 0.5), n(6, -1, 1)],
          leftNotes: [n(6, -3, 0.5), n(4, -1, 0.5), n(4, -1, 0.5), n(2, -2, 0.5)],
        },
      ],
    },
    {
      label: '第10行 · 双手柱式和弦干脆收尾',
      bars: [
        {
          id: 45, chord: [],
          notes: [n(3, 0, 0.5), n(1, 0, 0.5), n(6, -1, 1)],
          leftNotes: [n(7, -3, 0.5), dy(4, -1, 1, -1, 0.5), dy(4, -1, 1, -1, 0.5), n(4, -2, 0.5)],
        },
        {
          id: 46, chord: [],
          notes: [dy(3, 0, 4, -1, 1), dy(1, 0, 3, -1, 1)],
          leftNotes: [n(7, -2, 1), n(4, -2, 1)],
        },
        {
          id: 47, rightBar: 'fine', chord: [],
          notes: [dy(6, -1, 7, -2, 1), n(0, 0, 1)],
          leftNotes: [dy(4, -2, 6, -3, 1), n(0, 0, 1)],
        },
      ],
    },
  ],
};
