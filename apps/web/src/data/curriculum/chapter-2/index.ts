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
    subtitle: 'Managing complex multi-step work',
    description:
      'Learn four patterns for keeping an agent on track: a self-updating todo list, sub-agent delegation, on-demand skill loading, and persistent file-based tasks.',
  },
  zh: {
    title: '编排',
    subtitle: '管理复杂的多步骤工作',
    description:
      '学习让 Agent 保持正轨的四种模式：自我更新的任务清单、子 Agent 委托、按需加载技能、以及持久化的文件任务系统。',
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
