import type { Chapter } from '../types'
import { en as en11 } from './lesson-11_en'
import { zh as zh11 } from './lesson-11_zh'
import { en as en12 } from './lesson-12_en'
import { zh as zh12 } from './lesson-12_zh'

export const chapter4: Chapter = {
  id: 'chapter-4',
  number: 4,
  en: {
    title: 'Concurrency',
    subtitle: 'Doing more than one thing at a time',
    description:
      'Run slow commands in the background so the agent can keep working. Completed results are automatically injected into the next LLM call.',
  },
  zh: {
    title: '并发',
    subtitle: '同时处理多件事情',
    description:
      '在后台运行慢命令，让 Agent 可以继续工作。已完成的结果会在下次 LLM 调用前自动注入。',
  },
  lessons: [
    {
      slug: 'lesson-11',
      index: 11,
      chapter: '4.1',
      chapterIndex: 4,
      difficulty: 'intermediate',
      duration: '30 min',
      sourceFile: 'apps/agent/ch4-concurrency/4.1-background.ts',
      en: en11,
      zh: zh11,
    },
    {
      slug: 'lesson-12',
      index: 12,
      chapter: '4.2',
      chapterIndex: 4,
      difficulty: 'intermediate',
      duration: '25 min',
      sourceFile: 'apps/agent/ch4-concurrency/4.2-parallel-tools.ts',
      en: en12,
      zh: zh12,
    },
  ],
}
