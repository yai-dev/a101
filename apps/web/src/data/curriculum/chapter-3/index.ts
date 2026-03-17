import type { Chapter } from '../types'
import { en as en09 } from './lesson-09_en'
import { zh as zh09 } from './lesson-09_zh'
import { en as en10 } from './lesson-10_en'
import { zh as zh10 } from './lesson-10_zh'

export const chapter3: Chapter = {
  id: 'chapter-3',
  number: 3,
  en: {
    title: 'Context',
    subtitle: 'Managing what the agent sees',
    description:
      'Context fills up — learn three-layer compaction to run long sessions. Then understand context engineering: what the model sees at each step determines agent quality.',
  },
  zh: {
    title: '上下文',
    subtitle: '管理 Agent 所看到的内容',
    description:
      '上下文会填满——学习三层压缩以支撑长时会话。进而理解上下文工程：模型在每一步看到什么，决定了 Agent 的质量。',
  },
  lessons: [
    {
      slug: 'lesson-09',
      index: 9,
      chapter: '3.1',
      chapterIndex: 3,
      difficulty: 'intermediate',
      duration: '30 min',
      sourceFile: 'apps/agent/ch3-context/3.1-compaction.ts',
      en: en09,
      zh: zh09,
    },
    {
      slug: 'lesson-10',
      index: 10,
      chapter: '3.2',
      chapterIndex: 3,
      difficulty: 'intermediate',
      duration: '30 min',
      en: en10,
      zh: zh10,
    },
  ],
}
