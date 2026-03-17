import type { Chapter } from '../types'
import { en as en00 } from './lesson-00_en'
import { zh as zh00 } from './lesson-00_zh'

export const chapter0: Chapter = {
  id: 'chapter-0',
  number: 0,
  en: {
    title: 'Getting Started',
    subtitle: 'Set up your environment before the first lesson',
    description: 'Install Node.js, pnpm, and your Anthropic API key so you\'re ready to run every agent lesson without interruption.',
  },
  zh: {
    title: '开始之前',
    subtitle: '第一课前的环境准备',
    description: '安装 Node.js、pnpm 和 Anthropic API Key，确保你能无障碍地运行每一课的 Agent 脚本。',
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
