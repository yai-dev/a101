import type { Chapter } from '../types'
import { en as en13 } from './lesson-13_en'
import { zh as zh13 } from './lesson-13_zh'
import { en as en14 } from './lesson-14_en'
import { zh as zh14 } from './lesson-14_zh'
import { en as en15 } from './lesson-15_en'
import { zh as zh15 } from './lesson-15_zh'
import { en as en16 } from './lesson-16_en'
import { zh as zh16 } from './lesson-16_zh'

export const chapter5: Chapter = {
  id: 'chapter-5',
  number: 5,
  en: {
    title: 'Collaboration',
    subtitle: 'Agents working together',
    description:
      'Multi-agent architecture: file-based mailboxes for inter-process communication, typed request-response protocols, autonomous WORK/IDLE scheduling, and one git worktree per task for filesystem isolation.',
  },
  zh: {
    title: '协作',
    subtitle: 'Agent 协同工作',
    description:
      '多 Agent 架构：基于文件的进程间通信邮箱、类型化请求-响应协议、自主 WORK/IDLE 调度，以及每任务一个 git worktree 实现文件系统隔离。',
  },
  lessons: [
    {
      slug: 'lesson-13',
      index: 13,
      chapter: '5.1',
      chapterIndex: 5,
      difficulty: 'advanced',
      duration: '30 min',
      sourceFile: 'apps/agent/ch5-collaboration/5.1-team.ts',
      en: en13,
      zh: zh13,
    },
    {
      slug: 'lesson-14',
      index: 14,
      chapter: '5.2',
      chapterIndex: 5,
      difficulty: 'advanced',
      duration: '25 min',
      sourceFile: 'apps/agent/ch5-collaboration/5.2-protocol.ts',
      en: en14,
      zh: zh14,
    },
    {
      slug: 'lesson-15',
      index: 15,
      chapter: '5.3',
      chapterIndex: 5,
      difficulty: 'advanced',
      duration: '35 min',
      sourceFile: 'apps/agent/ch5-collaboration/5.3-autonomous.ts',
      en: en15,
      zh: zh15,
    },
    {
      slug: 'lesson-16',
      index: 16,
      chapter: '5.4',
      chapterIndex: 5,
      difficulty: 'advanced',
      duration: '30 min',
      sourceFile: 'apps/agent/ch5-collaboration/5.4-worktree.ts',
      en: en16,
      zh: zh16,
    },
  ],
}
