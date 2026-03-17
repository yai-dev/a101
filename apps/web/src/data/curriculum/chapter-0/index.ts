import type { Chapter } from '../types'
import { en as en00 } from './lesson-00_en'
import { zh as zh00 } from './lesson-00_zh'

export const chapter0: Chapter = {
  id: 'chapter-0',
  number: 0,
  en: {
    title: 'Getting Started',
    subtitle: 'Everything you need before writing your first agent',
    description: 'Set up Node.js, pnpm, and your Anthropic API key. One-time setup, then every lesson runs out of the box.',
  },
  zh: {
    title: '准备工作',
    subtitle: '写第一个 Agent 之前的一次性环境配置',
    description: '配好 Node.js、pnpm 和 Anthropic API Key，后续所有课程开箱即用。',
  },
  lessons: [
    {
      slug: 'lesson-00',
      index: 0,
      chapter: '0.1',
      chapterIndex: 0,
      difficulty: 'beginner',
      duration: '15 min',
      en: en00,
      zh: zh00,
    },
  ],
}
