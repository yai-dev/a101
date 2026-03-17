import type { Chapter } from '../types'
import { en as en05 } from './lesson-05_en'
import { zh as zh05 } from './lesson-05_zh'
import { en as en06 } from './lesson-06_en'
import { zh as zh06 } from './lesson-06_zh'
import { en as en07 } from './lesson-07_en'
import { zh as zh07 } from './lesson-07_zh'
import { en as en08 } from './lesson-08_en'
import { zh as zh08 } from './lesson-08_zh'

export const chapter2: Chapter = {
  id: 'chapter-2',
  number: 2,
  en: {
    title: 'Orchestration',
    subtitle: 'Patterns for complex, multi-step work',
    description:
      'Four patterns that address real orchestration gaps: when agents drift off-task, when one context is too small, when hard-coded skills don\'t scale, and when multiple agents must coordinate without conflict.',
  },
  zh: {
    title: '编排',
    subtitle: '复杂多步骤工作的模式',
    description:
      '四种编排模式，对应四个真实痛点：Agent 跑偏、单上下文不够用、硬编码技能难扩展、多 Agent 需无冲突协作。',
  },
  lessons: [
    {
      slug: 'lesson-05',
      index: 5,
      chapter: '2.1',
      chapterIndex: 2,
      difficulty: 'intermediate',
      duration: '25 min',
      sourceFile: 'apps/agent/ch2-orchestration/2.1-todo.ts',
      en: en05,
      zh: zh05,
    },
    {
      slug: 'lesson-06',
      index: 6,
      chapter: '2.2',
      chapterIndex: 2,
      difficulty: 'intermediate',
      duration: '30 min',
      sourceFile: 'apps/agent/ch2-orchestration/2.2-sub-agent.ts',
      en: en06,
      zh: zh06,
    },
    {
      slug: 'lesson-07',
      index: 7,
      chapter: '2.3',
      chapterIndex: 2,
      difficulty: 'intermediate',
      duration: '25 min',
      sourceFile: 'apps/agent/ch2-orchestration/2.3-skills.ts',
      en: en07,
      zh: zh07,
    },
    {
      slug: 'lesson-08',
      index: 8,
      chapter: '2.4',
      chapterIndex: 2,
      difficulty: 'intermediate',
      duration: '30 min',
      sourceFile: 'apps/agent/ch2-orchestration/2.4-json-tasks.ts',
      en: en08,
      zh: zh08,
    },
  ],
}
