// ============================================================================
// 《茉莉花》— 江苏民歌（何仿整理）(1=C, 4/4, 14 Measures)
// 经典五声羽/徵调式抒情民歌，完整歌词与两遍/升调演艺结构
// ============================================================================

const C   = [0, 4, 7];
const F   = [-7, 0, 5];
const G   = [-5, 2, 7];
const Am  = [-3, 0, 4];
const Dm7 = [-10, -3, 2];

export default {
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
  baseRootMidi: 60, // C4
  timeSignature: { beats: 4, beatValue: 4 },
  beatLabels: ['强', '弱', '次强', '弱'],
  defaultBpm: 76,
  bpmRange: [48, 120],
  defaultTimbre: 'guzheng',
  preludeText: '中速 · 优美抒情地',
  excerpt: '好一朵美丽的茉莉花，好一朵美丽的茉莉花，芬芳美丽满枝桠，又香又白人人夸…',
  notesHint: '全曲由宫、商、角、徵、羽五声构成，落音在低音 5（徵调式）。演唱或弹奏时注意一字多音的柔和圆滑线（如第 1 小节「的」、第 11 小节「给·别·人」、第 13 小节「茉·莉」），气息连贯如江南流水。',

  transposePresets: [
    { value: 0,  label: '原谱标准调（1=C）' },
    { value: 2,  label: '古筝常用调（1=D，升2半音）' },
    { value: 3,  label: '柔美抒情调（1=E♭，升3半音）' },
    { value: 5,  label: '女声/竹笛清亮调（1=F，升5半音）' },
    { value: 7,  label: '高亢明亮（1=G，升7半音）' },
    { value: -5, label: '中低男声（1=G 低八度，降5半音）' },
  ],

  modes: [
    {
      id: 'double',
      label: '完整两遍（两遍连唱 · 1=C）',
      sections: [
        { name: '第一遍', branch: 'v1', keyOffset: 0, bars: [[1, 14]] },
        { name: '第二遍', branch: 'v1', keyOffset: 0, bars: [[1, 14]] },
      ],
    },
    {
      id: 'single',
      label: '单遍视唱（14小节 · 1=C）',
      sections: [
        { name: '全曲', branch: 'v1', keyOffset: 0, bars: [[1, 14]] },
      ],
    },
    {
      id: 'modulate',
      label: '渐升转调版（第1遍 1=C → 第2遍 1=D）',
      sections: [
        { name: '第1遍', branch: 'v1', keyOffset: 0, bars: [[1, 14]] },
        { name: '第2遍升调', branch: 'v1', keyOffset: 2, bars: [[1, 14]] },
      ],
    },
  ],

  lines: [
    {
      label: '第1行 · 好一朵美丽的茉莉花（重复句）',
      bars: [
        {
          id: 1, leftBar: 'double', chord: C,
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
          id: 2, chord: C,
          notes: [
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '茉' },
            { p: '5', oct: 0, d: 0.5, u: 1, ly: '莉' },
            { p: '6', oct: 0, d: 0.5, u: 1 },
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '花，' },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [[1, 2]],
        },
        {
          id: 3, chord: C,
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
          id: 4, chord: C,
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
    },
    {
      label: '第2行 · 芬芳美丽满枝桠，又香又白人人夸',
      bars: [
        {
          id: 5, chord: C,
          notes: [
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '芬' },
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '芳' },
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '美' },
            { p: '3', oct: 0, d: 0.5, u: 1, ly: '丽' },
            { p: '5', oct: 0, d: 0.5, u: 1 },
          ],
          slurs: [[3, 4]],
        },
        {
          id: 6, chord: F,
          notes: [
            { p: '6', oct: 0, d: 1.0, u: 0, ly: '满' },
            { p: '6', oct: 0, d: 1.0, u: 0, ly: '枝' },
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '桠，' },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [],
        },
        {
          id: 7, chord: C,
          notes: [
            { p: '3', oct: 0, d: 1.0, u: 0, ly: '又' },
            { p: '2', oct: 0, d: 0.5, u: 1, ly: '香' },
            { p: '3', oct: 0, d: 0.5, u: 1, ly: '又' },
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '白' },
            { p: '3', oct: 0, d: 0.5, u: 1 },
            { p: '2', oct: 0, d: 0.5, u: 1 },
          ],
          slurs: [[3, 5]],
        },
        {
          id: 8, chord: C,
          notes: [
            { p: '1', oct: 0, d: 1.0, u: 0, ly: '人' },
            { p: '1', oct: 0, d: 0.5, u: 1, ly: '人' },
            { p: '2', oct: 0, d: 0.5, u: 1 },
            { p: '1', oct: 0, d: 1.0, u: 0, ly: '夸。' },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [[1, 2]],
        },
      ],
    },
    {
      label: '第3行 · 让我来将你摘下，送给别人',
      bars: [
        {
          id: 9, chord: Am,
          notes: [
            { p: '3', oct: 0, d: 0.5, u: 1, ly: '让' },
            { p: '2', oct: 0, d: 0.5, u: 1, ly: '我' },
            { p: '1', oct: 0, d: 0.5, u: 1, ly: '来' },
            { p: '3', oct: 0, d: 0.5, u: 1, ly: '将' },
            { p: '2', oct: 0, d: 1.5, u: 0, dot: true, ly: '你' },
            { p: '3', oct: 0, d: 0.5, u: 1 },
          ],
          slurs: [[4, 5]],
        },
        {
          id: 10, chord: C,
          notes: [
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '摘' },
            { p: '6', oct: 0, d: 0.5, u: 1 },
            { p: '1', oct: 1, d: 0.5, u: 1 },
            { p: '5', oct: 0, d: 1.0, u: 0, ly: '下，' },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [[0, 2]],
        },
        {
          id: 11, chord: G,
          notes: [
            { p: '2', oct: 0,  d: 1.0, u: 0, ly: '送' },
            { p: '3', oct: 0,  d: 0.5, u: 1, ly: '给' },
            { p: '5', oct: 0,  d: 0.5, u: 1 },
            { p: '2', oct: 0,  d: 0.5, u: 1, ly: '别' },
            { p: '3', oct: 0,  d: 0.5, u: 1 },
            { p: '1', oct: 0,  d: 0.5, u: 1, ly: '人' },
            { p: '6', oct: -1, d: 0.5, u: 1 },
          ],
          slurs: [[1, 2], [3, 4], [5, 6]],
        },
      ],
    },
    {
      label: '第4行 · 家，茉莉花呀茉莉花。',
      bars: [
        {
          id: 12, chord: G,
          notes: [
            { p: '5', oct: -1, d: 1.0, u: 0, ly: '家，' },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
            { p: '6', oct: -1, d: 1.0, u: 0, ly: '茉' },
            { p: '1', oct: 0,  d: 1.0, u: 0, ly: '莉' },
          ],
          slurs: [],
        },
        {
          id: 13, chord: Dm7,
          notes: [
            { p: '2', oct: 0,  d: 1.5, u: 0, dot: true, ly: '花' },
            { p: '3', oct: 0,  d: 0.5, u: 1, ly: '呀' },
            { p: '1', oct: 0,  d: 0.5, u: 1, ly: '茉' },
            { p: '2', oct: 0,  d: 0.5, u: 1 },
            { p: '1', oct: 0,  d: 0.5, u: 1, ly: '莉' },
            { p: '6', oct: -1, d: 0.5, u: 1 },
          ],
          slurs: [[2, 3], [4, 5]],
        },
        {
          id: 14, rightBar: 'fine', chord: G,
          notes: [
            { p: '5', oct: -1, d: 1.0, u: 0, ly: '花。' },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
          ],
          slurs: [],
        },
      ],
    },
  ],
};
