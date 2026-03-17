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
      'Extend the agent with Playwright for browser automation and with an OpenClaw-style 24/7 AI assistant that stays on duty.',
  },
  zh: {
    title: '扩展',
    subtitle: '核心之外：浏览器自动化与 24 小时助手',
    description:
      '用 Playwright 扩展 Agent 的浏览器自动化能力，构建类似 OpenClaw 的 24 小时待命智能体助手。',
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
