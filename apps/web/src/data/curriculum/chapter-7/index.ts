import type { Chapter } from '../types'
import { en as en18 } from './lesson-18_en'
import { zh as zh18 } from './lesson-18_zh'
import { en as en19 } from './lesson-19_en'
import { zh as zh19 } from './lesson-19_zh'

export const chapter7: Chapter = {
  id: 'chapter-7',
  number: 7,
  en: {
    title: 'Extensions',
    subtitle: 'Beyond the core: browser automation and 24/7 assistant',
    description:
      'Extend the agent: Playwright for dynamic web interaction (SPAs, forms, screenshots) and an OpenClaw-style always-on assistant that polls for tasks and acts autonomously.',
  },
  zh: {
    title: '扩展',
    subtitle: '核心之外：浏览器自动化与 24 小时助手',
    description:
      '扩展 Agent：Playwright 实现动态网页交互（SPA、表单、截图），以及类似 OpenClaw 的常驻助手——轮询任务、自主行动。',
  },
  lessons: [
    {
      slug: 'lesson-18',
      index: 18,
      chapter: '7.1',
      chapterIndex: 7,
      difficulty: 'advanced',
      duration: 'coming soon',
      en: en18,
      zh: zh18,
    },
    {
      slug: 'lesson-19',
      index: 19,
      chapter: '7.2',
      chapterIndex: 7,
      difficulty: 'advanced',
      duration: 'coming soon',
      en: en19,
      zh: zh19,
    },
  ],
}
