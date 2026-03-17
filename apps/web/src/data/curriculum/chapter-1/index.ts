import type { Chapter } from '../types'
import { en as en01 } from './lesson-01_en'
import { zh as zh01 } from './lesson-01_zh'
import { en as en02 } from './lesson-02_en'
import { zh as zh02 } from './lesson-02_zh'
import { en as en03 } from './lesson-03_en'
import { zh as zh03 } from './lesson-03_zh'
import { en as en04 } from './lesson-04_en'
import { zh as zh04 } from './lesson-04_zh'

export const chapter1: Chapter = {
  id: 'chapter-1',
  number: 1,
  en: {
    title: 'Agent Core Loop & Tools',
    subtitle: 'The foundation every agent is built on',
    description:
      'Learn what an agent really is: a loop that calls the model and runs tools until done. Build from the minimal form, add a scalable tool system, then add steering (redirect mid-task) and follow-up (continue after completion).',
  },
  zh: {
    title: 'Agent 核心循环与工具',
    subtitle: '所有 Agent 的基础所在',
    description:
      '弄清 Agent 的本质：一个不断调用模型、执行工具直到完成的循环。从最小形态起步，加入可扩展的工具系统，再实现运行时引导与任务后追加。',
  },
  lessons: [
    {
      slug: 'lesson-01',
      index: 1,
      chapter: '1.1',
      chapterIndex: 1,
      difficulty: 'beginner',
      duration: '20 min',
      sourceFile: 'apps/agent/ch1-core/1.1-core-loop.ts',
      en: en01,
      zh: zh01,
    },
    {
      slug: 'lesson-02',
      index: 2,
      chapter: '1.2',
      chapterIndex: 1,
      difficulty: 'beginner',
      duration: '25 min',
      sourceFile: 'apps/agent/ch1-core/1.2-tools.ts',
      en: en02,
      zh: zh02,
    },
    {
      slug: 'lesson-03',
      index: 3,
      chapter: '1.3',
      chapterIndex: 1,
      difficulty: 'beginner',
      duration: '25 min',
      sourceFile: 'apps/agent/ch1-core/1.3-steering.ts',
      en: en03,
      zh: zh03,
    },
    {
      slug: 'lesson-04',
      index: 4,
      chapter: '1.4',
      chapterIndex: 1,
      difficulty: 'beginner',
      duration: '20 min',
      sourceFile: 'apps/agent/ch1-core/1.4-followup.ts',
      en: en04,
      zh: zh04,
    },
  ],
}
