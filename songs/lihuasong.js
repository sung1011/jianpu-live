// ============================================================================
// 《梨花颂》— 杨乃林 曲 / 翁思再 词 (1=A–B♭, 2/4, 39 Measures)
// ============================================================================

export default {
  id: 'lihuasong',
  title: '梨花颂',
  subtitle: '京歌 · 《大唐贵妃》主题曲',
  composer: '杨乃林',
  lyricist: '翁思再',
  category: '京歌戏韵',
  tags: ['京歌', '梅派', '转调 A→B♭', '2/4'],
  difficulty: '进阶',
  keyDisplay: '1=A–B♭',
  baseRootMidi: 69, // A4 (440 Hz); 2段 B♭4 = baseRootMidi + 1
  timeSignature: { beats: 2, beatValue: 4 },
  beatLabels: ['板', '眼'],
  defaultBpm: 58,
  bpmRange: [36, 108],
  defaultTimbre: 'jinghu',
  preludeText: '前奏',
  bracketLabel: '1段A · 2段B♭',
  excerpt: '梨花开，春带雨，梨花落，春入泥。此生只为一人去，道他君王情也痴…',
  notesHint: '唱腔柔美典雅，重点留意第 4、22、26、29 小节的京剧润腔倚音，第 15–16 小节 1段京胡过门与 2段延音分支，以及第 2 遍半音升调（1=A → 1=B♭）后直达第 7 行尾声「长恨一曲千古思」的高潮收束。',

  transposePresets: [
    { value: 0,   label: '原谱调性（1=A → B♭）' },
    { value: -2,  label: '梅派常用调（1=G → A♭，降2半音）' },
    { value: -4,  label: '中低女声（1=F → G♭，降4半音）' },
    { value: 3,   label: '高亢明亮（1=C → D♭，升3半音）' },
    { value: -12, label: '低八度男声（降12半音）' },
  ],

  modes: [
    {
      id: 'abab',
      label: '完整演艺版（1段A → 中段A → 2段B♭ → 尾声B♭）',
      sections: [
        { name: '第1段',     branch: 'v1', keyOffset: 0, bars: [[1, 20]] },
        { name: '中段',      branch: 'v1', keyOffset: 0, bars: [[21, 39]] },
        { name: '第2段升调', branch: 'v2', keyOffset: 1, bars: [[1, 20]] },
        { name: '尾声高潮',  branch: 'v2', keyOffset: 1, bars: [[21, 39]] },
      ],
    },
    {
      id: 'aab',
      label: '两段连唱（1段A → 2段B♭ → 后段B♭）',
      sections: [
        { name: '第1段', branch: 'v1', keyOffset: 0, bars: [[1, 20]] },
        { name: '第2段', branch: 'v2', keyOffset: 1, bars: [[1, 20]] },
        { name: '后段',  branch: 'v2', keyOffset: 1, bars: [[21, 39]] },
      ],
    },
    {
      id: 'single_a',
      label: '单遍通唱（1段 · 全曲 1=A）',
      sections: [
        { name: '第1段', branch: 'v1', keyOffset: 0, bars: [[1, 20]] },
        { name: '后段',  branch: 'v1', keyOffset: 0, bars: [[21, 39]] },
      ],
    },
    {
      id: 'single_bb',
      label: '单遍通唱（2段 · 全曲 1=B♭）',
      sections: [
        { name: '第2段', branch: 'v2', keyOffset: 1, bars: [[1, 20]] },
        { name: '后段',  branch: 'v2', keyOffset: 1, bars: [[21, 39]] },
      ],
    },
    {
      id: 'aba',
      label: '三部再现版（1段A → 中段A → 2段B♭，止于第4行）',
      sections: [
        { name: '第1段',     branch: 'v1', keyOffset: 0, bars: [[1, 20]] },
        { name: '中段',      branch: 'v1', keyOffset: 0, bars: [[21, 39]] },
        { name: '第2段再现', branch: 'v2', keyOffset: 1, bars: [[1, 20]] },
      ],
    },
  ],

  lines: [
    {
      label: '第1行 · 梨花开，春带雨',
      bracket: 'start',
      bracketLabel: '1段A · 2段B♭',
      bars: [
        {
          id: 1, leftBar: 'double', chord: [0, 4, 7],
          notes: [
            { p: '2', oct: 0, d: 0.75, u: 1, dot: true, ly: '梨' },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '5', oct: 0, d: 0.5,  u: 1, ly: '花' },
            { p: '2', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[0, 1], [2, 3]],
        },
        {
          id: 2, chord: [-5, 2, 7],
          notes: [
            { p: '3', oct: 0, d: 1.5, u: 0, dot: true, ly: '开，' },
            { p: '2', oct: 0, d: 0.5, u: 1 },
          ],
          slurs: [[0, 1]],
        },
        {
          id: 3, chord: [0, 4, 7],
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
          id: 4, chord: [-3, 0, 4],
          notes: [
            { p: '6', oct: -1, d: 1.0, u: 0, ly: '雨，', gr: { p: '1', oct: 0 } },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
          ],
          slurs: [],
        },
      ],
    },
    {
      label: '第2行 · 梨花落，春入泥。此生只为',
      bracket: 'mid',
      bars: [
        {
          id: 5, chord: [-3, 0, 4],
          notes: [
            { p: '5', oct: -1, d: 0.25, u: 2, ly: '梨' },
            { p: '6', oct: -1, d: 0.25, u: 2 },
            { p: '5', oct: -1, d: 0.25, u: 2 },
            { p: '6', oct: -1, d: 0.25, u: 2 },
            { p: '1', oct: 0,  d: 1.0,  u: 0, ly: '花' },
          ],
          slurs: [[0, 3]],
        },
        {
          id: 6, chord: [-8, -5, 0],
          notes: [
            { p: '3', oct: -1, d: 0.5, u: 1, ly: '落，' },
            { p: '2', oct: -1, d: 0.5, u: 1 },
            { p: '3', oct: -1, d: 0.5, u: 1 },
            { p: '5', oct: -1, d: 0.5, u: 1 },
          ],
          slurs: [[0, 3]],
        },
        {
          id: 7, chord: [-10, -3, 2],
          notes: [
            { p: '2', oct: 0, d: 0.5,  u: 1, ly: '春' },
            { p: '2', oct: 0, d: 0.5,  u: 1, ly: '入' },
            { p: '1', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[1, 4]],
        },
        {
          id: 8, chord: [-5, 2, 7],
          notes: [
            { p: '1', oct: 0, d: 0.5, u: 1, ly: '泥。' },
            { p: '2', oct: 0, d: 1.5, u: 0, dot: true },
          ],
          slurs: [[0, 1]],
        },
        {
          id: 9, chord: [0, 4, 7],
          notes: [
            { p: '2', oct: 0, d: 0.75, u: 1, dot: true, ly: '此' },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '5', oct: 0, d: 0.5,  u: 1, ly: '生' },
            { p: '2', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[0, 1], [2, 3]],
        },
        {
          id: 10, chord: [-8, -5, 4],
          notes: [
            { p: '3', oct: 0, d: 0.5, u: 1, ly: '只' },
            { p: '3', oct: 0, d: 1.0, u: 0, ly: '为' },
            { p: '2', oct: 0, d: 0.5, u: 1 },
          ],
          slurs: [[1, 2]],
        },
      ],
    },
    {
      label: '第3行 · 一人去，道他君王（1段/2段过门）',
      bracket: 'mid',
      hasSplit: true,
      bars: [
        {
          id: 11, chord: [0, 4, 7],
          notes: [
            { p: '1', oct: 0, d: 0.75, u: 1, dot: true, ly: '一' },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.25, u: 2, ly: '人' },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '1', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[0, 1], [2, 4]],
        },
        {
          id: 12, chord: [-3, 0, 4],
          notes: [
            { p: '1', oct: 0,  d: 0.5, u: 1, ly: '去，' },
            { p: '6', oct: -1, d: 1.5, u: 0, dot: true },
          ],
          slurs: [[0, 1]],
        },
        {
          id: 13, chord: [-5, -1, 2],
          notes: [
            { p: '7', oct: -1, d: 0.5,  u: 1, ly: '道' },
            { p: '6', oct: -1, d: 0.25, u: 2 },
            { p: '7', oct: -1, d: 0.25, u: 2 },
            { p: '2', oct: 0,  d: 1.0,  u: 0, ly: '他' },
          ],
          slurs: [[0, 2]],
        },
        {
          id: 14, chord: [-5, -1, 2],
          notes: [
            { p: '2', oct: 0,  d: 0.25, u: 2, ly: '君' },
            { p: '3', oct: 0,  d: 0.25, u: 2 },
            { p: '7', oct: -1, d: 0.25, u: 2 },
            { p: '6', oct: -1, d: 0.25, u: 2 },
            { p: '5', oct: -1, d: 1.0,  u: 0, ly: '王' },
          ],
          slurs: [[0, 3]],
        },
        {
          id: 15, chord: [-5, 2, 7],
          split: {
            openParen: true,
            v1: [
              { p: '5', oct: -1, d: 0.375, u: 2, dot: true, isInterlude: true },
              { p: '6', oct: -1, d: 0.125, u: 3, isInterlude: true },
              { p: '1', oct: 0,  d: 0.25,  u: 2, isInterlude: true },
              { p: '2', oct: 0,  d: 0.25,  u: 2, isInterlude: true },
              { p: '6', oct: -1, d: 0.25,  u: 2, isInterlude: true },
              { p: '5', oct: -1, d: 0.25,  u: 2, isInterlude: true },
              { p: '3', oct: -1, d: 0.25,  u: 2, isInterlude: true },
              { p: '6', oct: -1, d: 0.25,  u: 2, isInterlude: true },
            ],
            v2: [
              { p: '5', oct: -1, d: 1.0, u: 0, isInterlude: true },
              { p: '-', oct: 0,  d: 1.0, u: 0, isInterlude: true },
            ],
          },
          slurs: [],
        },
      ],
    },
    {
      label: '第4行 · 情也痴，情也痴。',
      bracket: 'end',
      hasSplit: true,
      bars: [
        {
          id: 16, chord: [-5, 2, 7],
          splitBeat1: {
            closeParen: true,
            v1: [
              { p: '5', oct: -1, d: 0.25, u: 2, isInterlude: true },
              { p: '7', oct: -1, d: 0.25, u: 2, isInterlude: true },
              { p: '6', oct: -1, d: 0.25, u: 2, isInterlude: true },
              { p: '1', oct: 0,  d: 0.25, u: 2, isInterlude: true },
            ],
            v2: [
              { p: '5', oct: -1, d: 1.0, u: 0, isInterlude: true },
            ],
          },
          tailNotes: [
            { p: '2', oct: 0, d: 0.25, u: 2, ly: '情' },
            { p: '1', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.5,  u: 1, ly: '也' },
          ],
          tailSlurs: [[0, 1]],
        },
        {
          id: 17, chord: [-8, -5, 4],
          notes: [
            { p: '0', oct: 0,  d: 0.5,  u: 1 },
            { p: '3', oct: 0,  d: 0.5,  u: 1 },
            { p: '2', oct: 0,  d: 0.25, u: 2 },
            { p: '3', oct: 0,  d: 0.25, u: 2 },
            { p: '6', oct: -1, d: 0.25, u: 2 },
            { p: '5', oct: -1, d: 0.25, u: 2 },
          ],
          slurs: [],
        },
        {
          id: 18, chord: [-10, -3, 2],
          notes: [
            { p: '6', oct: -1, d: 0.75, u: 1, dot: true, ly: '痴' },
            { p: '1', oct: 0,  d: 0.25, u: 2 },
            { p: '2', oct: 0,  d: 1.0,  u: 0 },
          ],
          slurs: [[0, 2]],
        },
        {
          id: 19, chord: [-5, 2, 7],
          notes: [
            { p: '3', oct: 0, d: 0.5,  u: 1, ly: '情' },
            { p: '3', oct: 0, d: 0.5,  u: 1, ly: '也' },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '1', oct: 0, d: 0.25, u: 2 },
          ],
          slurs: [[1, 5]],
        },
        {
          id: 20, rightBar: 'fine', chord: [0, 4, 7],
          notes: [
            { p: '6', oct: -1, d: 0.5, u: 1, ly: '痴。' },
            { p: '1', oct: 0,  d: 1.5, u: 0, dot: true },
          ],
          slurs: [[0, 1]],
        },
      ],
      crossSlurs: [
        { fromBar: 16, fromKey: 'tail_2', toBar: 17, toKey: 'n_5' },
      ],
    },
    {
      label: '第5行 · 天生丽质难自弃，天生丽质',
      bars: [
        {
          id: 21, chord: [-3, 0, 4],
          notes: [
            { p: '6', oct: -1, d: 0.5,  u: 1, ly: '天' },
            { p: '6', oct: -1, d: 0.5,  u: 1, ly: '生' },
            { p: '5', oct: -1, d: 0.75, u: 1, dot: true, ly: '丽' },
            { p: '7', oct: -1, d: 0.25, u: 2 },
          ],
          slurs: [[2, 3]],
        },
        {
          id: 22, chord: [-3, 0, 4],
          notes: [
            { p: '6', oct: -1, d: 1.0, u: 0, ly: '质', gr: { p: '7', oct: -1 } },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
          ],
          slurs: [],
        },
        {
          id: 23, chord: [-7, 0, 5],
          notes: [
            { p: '1', oct: 0,  d: 1.0,  u: 0, ly: '难' },
            { p: '5', oct: -1, d: 0.25, u: 2, ly: '自' },
            { p: '4', oct: -1, d: 0.25, u: 2 },
            { p: '3', oct: -1, d: 0.25, u: 2 },
            { p: '5', oct: -1, d: 0.25, u: 2 },
          ],
          slurs: [[1, 4]],
        },
        {
          id: 24, chord: [-3, 0, 4],
          notes: [
            { p: '6', oct: -1, d: 1.0, u: 0, ly: '弃，' },
            { p: '-', oct: 0,  d: 1.0, u: 0 },
          ],
          slurs: [],
        },
        {
          id: 25, chord: [-8, -5, 4],
          notes: [
            { p: '3', oct: 0, d: 0.5,  u: 1, ly: '天' },
            { p: '3', oct: 0, d: 0.5,  u: 1, ly: '生' },
            { p: '2', oct: 0, d: 0.25, u: 2, ly: '丽' },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '4', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[2, 4]],
        },
        {
          id: 26, chord: [-5, 2, 7],
          notes: [
            { p: '3', oct: 0, d: 1.5, u: 0, dot: true, ly: '质', gr: { p: '5', oct: 0 } },
            { p: '2', oct: 0, d: 0.5, u: 1, gr: { p: '3', oct: 0 } },
          ],
          slurs: [[0, 1]],
        },
      ],
    },
    {
      label: '第6行 · 难自弃，长恨一曲千古',
      bars: [
        {
          id: 27, chord: [0, 4, 7],
          notes: [
            { p: '1', oct: 0, d: 0.75, u: 1, dot: true, ly: '难' },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '1', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[0, 4]],
        },
        {
          id: 28, chord: [-3, 0, 4],
          notes: [
            { p: '0', oct: 0,  d: 0.5, u: 1 },
            { p: '1', oct: 0,  d: 0.5, u: 1, ly: '自' },
            { p: '6', oct: -1, d: 0.5, u: 1 },
            { p: '3', oct: 0,  d: 0.5, u: 1 },
          ],
          slurs: [[1, 3]],
        },
        {
          id: 29, chord: [-5, 2, 7],
          notes: [
            { p: '2', oct: 0, d: 1.0, u: 0, ly: '弃，', gr: { p: '3', oct: 0 } },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [],
        },
        {
          id: 30, chord: [0, 4, 7],
          notes: [
            { p: '3', oct: 0, d: 0.25, u: 2, ly: '长' },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '1', oct: 0, d: 0.5,  u: 1 },
            { p: '2', oct: 0, d: 1.0,  u: 0, ly: '恨' },
          ],
          slurs: [[0, 2]],
        },
        {
          id: 31, chord: [-3, 0, 4],
          notes: [
            { p: '3', oct: 0, d: 0.5,  u: 1, ly: '一' },
            { p: '6', oct: 0, d: 0.5,  u: 1 },
            { p: '5', oct: 0, d: 0.25, u: 2, ly: '曲' },
            { p: '6', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[0, 1], [2, 4]],
        },
        {
          id: 32, chord: [0, 4, 7],
          notes: [
            { p: '2', oct: 0, d: 0.5,  u: 1, ly: '千' },
            { p: '3', oct: 0, d: 0.25, u: 2, ly: '古' },
            { p: '5', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '1', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[1, 5]],
        },
      ],
    },
    {
      label: '第7行 · 迷，长恨一曲千古思。',
      bars: [
        {
          id: 33, chord: [-5, -1, 2],
          notes: [
            { p: '3', oct: -1, d: 0.5,  u: 1, ly: '迷，' },
            { p: '5', oct: -1, d: 0.25, u: 2 },
            { p: '6', oct: -1, d: 0.25, u: 2 },
            { p: '7', oct: -1, d: 1.0,  u: 0 },
          ],
          slurs: [[0, 3]],
        },
        {
          id: 34, chord: [-3, 0, 4],
          notes: [
            { p: '0', oct: 0,  d: 0.5, u: 1 },
            { p: '6', oct: -1, d: 0.5, u: 1, ly: '长' },
            { p: '1', oct: 0,  d: 0.5, u: 1, ly: '恨' },
            { p: '2', oct: 0,  d: 0.5, u: 1 },
          ],
          slurs: [[2, 3]],
        },
        {
          id: 35, chord: [-3, 0, 4],
          notes: [
            { p: '3', oct: 0, d: 0.5,  u: 1, ly: '一' },
            { p: '6', oct: 0, d: 0.5,  u: 1 },
            { p: '5', oct: 0, d: 0.25, u: 2, ly: '曲' },
            { p: '6', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [[0, 1], [2, 4]],
        },
        {
          id: 36, chord: [0, 4, 7],
          notes: [
            { p: '2', oct: 0, d: 0.5,  u: 1, ly: '千' },
            { p: '3', oct: 0, d: 0.25, u: 2, ly: '古' },
            { p: '5', oct: 0, d: 0.25, u: 2 },
            { p: '2', oct: 0, d: 0.25, u: 2 },
            { p: '3', oct: 0, d: 0.25, u: 2 },
            { p: '1', oct: 0, d: 0.5,  u: 1 },
          ],
          slurs: [],
        },
        {
          id: 37, chord: [-3, 0, 4],
          notes: [
            { p: '0', oct: 0,  d: 0.5, u: 1 },
            { p: '3', oct: -1, d: 0.5, u: 1 },
            { p: '5', oct: -1, d: 0.5, u: 1 },
            { p: '6', oct: -1, d: 0.5, u: 1 },
          ],
          slurs: [],
        },
        {
          id: 38, chord: [0, 4, 7],
          notes: [
            { p: '1', oct: 0, d: 1.0, u: 0, ly: '思。' },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [],
        },
        {
          id: 39, rightBar: 'fine', chord: [0, 4, 7],
          notes: [
            { p: '1', oct: 0, d: 1.0, u: 0, tieFromPrev: true },
            { p: '-', oct: 0, d: 1.0, u: 0 },
          ],
          slurs: [],
        },
      ],
      crossSlurs: [
        { fromBar: 36, fromKey: 'n_1', toBar: 37, toKey: 'n_3' },
        { fromBar: 38, fromKey: 'n_0', toBar: 39, toKey: 'n_0', isTie: true },
      ],
    },
  ],
};
