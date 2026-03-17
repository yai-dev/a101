import type { Chapter } from '../types'
import { en as en17 } from './lesson-17_en'
import { zh as zh17 } from './lesson-17_zh'

export const chapter6: Chapter = {
  id: 'chapter-6',
  number: 6,
  en: {
    title: 'Isolation',
    subtitle: 'Secure execution boundaries for agents',
    description:
      'Coming soon — replace bare bash with Docker-backed execution. Each command runs in a fresh container: kernel-enforced isolation, resource limits, optional network policy. The agent cannot escape; the host stays clean.',
  },
  zh: {
    title: '隔离',
    subtitle: 'Agent 的安全执行边界',
    description:
      '即将上线——用 Docker 执行器替代裸 bash。每条命令在全新容器中运行：内核级隔离、资源限制、可选网络策略。Agent 无法逃逸；宿主保持干净。',
  },
  lessons: [
    {
      slug: 'lesson-17',
      index: 17,
      chapter: '6.1',
      chapterIndex: 6,
      difficulty: 'advanced',
      duration: 'coming soon',
      en: en17,
      zh: zh17,
    },
  ],
}
