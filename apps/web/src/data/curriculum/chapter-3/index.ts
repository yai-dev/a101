import type { Chapter } from '../types'
import { en as en09 } from './lesson-09_en'
import { zh as zh09 } from './lesson-09_zh'
import { en as en10 } from './lesson-10_en'
import { zh as zh10 } from './lesson-10_zh'

export const chapter3: Chapter = {
  id: 'chapter-3',
  number: 3,
  en: {
    title: 'Context',
    subtitle: 'Managing what the agent sees',
    description:
      'Learn how to keep agents running indefinitely with context compaction, and how to engineer context intentionally for better results.',
  },
  zh: {
    title: '上下文',
    subtitle: '管理 Agent 所看到的内容',
    description:
      '学习如何通过上下文压缩让 Agent 无限期运行，以及如何有意识地工程化上下文以获得更好的结果。',
  },
  lessons: [
    {
      slug: 'lesson-09',
      index: 9,
      chapter: '3.1',
      chapterIndex: 3,
      difficulty: 'intermediate',
      duration: '30 min',
      sourceFile: 'apps/agent/ch3-context/3.1-compaction.ts',
      en: en09,
      zh: zh09,
    },
    {
      slug: 'lesson-10',
      index: 10,
      chapter: '3.2',
      chapterIndex: 3,
      difficulty: 'intermediate',
      duration: '30 min',
      en: en10,
      zh: zh10,
    },
  ],
}
