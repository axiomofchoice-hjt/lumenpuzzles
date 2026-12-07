import type { Level, LevelChapter } from './types';

export const CHAPTERS: LevelChapter[] = [
  {
    id: 'dawn',
    label: '晨光',
    english: 'MORNING',
    note: '从基础规则开始。',
  },
  {
    id: 'drift',
    label: '浮光',
    english: 'AFTERNOON',
    note: '组合开始变多。',
  },
  {
    id: 'dusk',
    label: '余晖',
    english: 'EVENING',
    note: '更长的连锁，更少的亮块。',
  },
];

/**
 * Level notation:
 *   .    empty
 *   +    plus, unlit
 *   +*   plus, lit
 *   -    minus, unlit
 *   -*   minus, lit
 * Tokens are separated by spaces.
 */
export const LEVELS: Level[] = [
  {
    id: 1,
    name: '初光',
    english: 'FIRST LIGHT',
    subtitle: '从一束光开始。',
    chapter: 'dawn',
    size: 3,
    accent: '#e8a13f',
    rows: [
      '. . .',
      '+* + -',
      '. . .',
    ],
  },
  {
    id: 2,
    name: '回声',
    english: 'ECHO',
    subtitle: '每走一步，棋盘都会改变。',
    chapter: 'dawn',
    size: 3,
    accent: '#dfa54c',
    rows: [
      '. . .',
      '- +* +',
      '. - .',
    ],
  },
  {
    id: 3,
    name: '折射',
    english: 'REFRACTION',
    subtitle: '光会绕过障碍再回来。',
    chapter: 'dawn',
    size: 3,
    accent: '#e0a252',
    rows: [
      '. +* .',
      '- - +',
      '. + .',
    ],
  },
  {
    id: 4,
    name: '涟漪',
    english: 'RIPPLE',
    subtitle: '一次点击会影响周围一片。',
    chapter: 'drift',
    size: 4,
    accent: '#e58c6f',
    rows: [
      '+* . . +*',
      '. - +* .',
      '. -* - .',
      '-* . . +*',
    ],
  },
  {
    id: 5,
    name: '交织',
    english: 'INTERLACE',
    subtitle: '光在这里交汇。',
    chapter: 'drift',
    size: 4,
    accent: '#de8c74',
    rows: [
      '. +* -* .',
      '+* + -* +*',
      '+* -* - -',
      '. - -* .',
    ],
  },
  {
    id: 6,
    name: '静默',
    english: 'STILLNESS',
    subtitle: '亮块更少，需要更谨慎。',
    chapter: 'drift',
    size: 4,
    accent: '#d98d7d',
    rows: [
      '+ -* + -',
      '- +* - +',
      '+ - +* -',
      '-* + -* +',
    ],
  },
  {
    id: 7,
    name: '星环',
    english: 'HALO',
    subtitle: '沿着星环，逐格清理。',
    chapter: 'dusk',
    size: 5,
    accent: '#8f86c9',
    rows: [
      '. . +* . .',
      '. +* -* +* .',
      '+* -* +* -* +*',
      '. + -* +* .',
      '. . +* . .',
    ],
  },
  {
    id: 8,
    name: '花火',
    english: 'SPARK',
    subtitle: '让光在棋盘上散开。',
    chapter: 'dusk',
    size: 5,
    accent: '#8c80c4',
    rows: [
      '+* . +* . +*',
      '. +* -* +* .',
      '+* -* +* -* +*',
      '. +* -* +* .',
      '+* . +* . +*',
    ],
  },
  {
    id: 9,
    name: '长夜',
    english: 'LONG NIGHT',
    subtitle: '亮块更少，空间更紧。',
    chapter: 'dusk',
    size: 5,
    accent: '#7779bb',
    rows: [
      '. -* +* - .',
      '- +* -* + -',
      '+* -* +* - +',
      '-* +* -* +* -*',
      '. -* +* -* .',
    ],
  },
  {
    id: 10,
    name: '天明',
    english: 'DAYBREAK',
    subtitle: '最后一关，清空全部。',
    chapter: 'dusk',
    size: 5,
    accent: '#6d74b5',
    rows: [
      '+* - +* - +*',
      '-* +* -* + -*',
      '+* - +* -* +',
      '- +* -* +* -',
      '+* -* + -* +*',
    ],
  },
];

export const TOTAL_STARS = LEVELS.length * 3;

export function getLevel(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function getChapter(level: Level): LevelChapter {
  return CHAPTERS.find((chapter) => chapter.id === level.chapter) ?? CHAPTERS[0];
}
