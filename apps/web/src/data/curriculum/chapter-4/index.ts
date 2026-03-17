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
      'Run slow commands in the background so the agent keeps working; run independent tools in parallel so one response does not wait for the sum of all. Results flow back into context when ready.',
  },
  zh: {
    title: '并发',
    subtitle: '同时处理多件事情',
    description:
      '在后台运行慢命令，让 Agent 持续工作；并行执行独立工具，避免一轮响应等待所有工具耗时之和。结果就绪时自动注入上下文。',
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
