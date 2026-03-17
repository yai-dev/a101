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
      'Coming soon — replace the bare bash tool with Docker-backed execution. Each command runs in a fresh container with network isolation and resource limits, separating agent code from the host system entirely.',
  },
  zh: {
    title: '隔离',
    subtitle: 'Agent 的安全执行边界',
    description:
      '即将上线——用 Docker 执行器替代裸 bash 工具。每条命令在独立容器中运行，具备网络隔离和资源限制，彻底分离 Agent 代码与宿主系统。',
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
