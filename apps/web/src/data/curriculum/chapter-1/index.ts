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
      'Understand the loop that drives all agent behavior. Start with the simplest possible form, add tools, then learn two ways to interact with a running agent: steering mid-task and continuing after completion.',
  },
  zh: {
    title: 'Agent 核心循环与工具',
    subtitle: '所有 Agent 的基础所在',
    description:
      '理解驱动所有 Agent 行为的循环。从最简单的形态出发，逐步增加工具，再学习与运行中的 Agent 交互的两种方式：运行时引导与任务完成后追加。',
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
