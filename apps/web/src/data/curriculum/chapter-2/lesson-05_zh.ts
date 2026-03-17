import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '任务清单系统',
  subtitle: '给 Agent 一张可更新的清单',
  keyInsight: '没有可见计划的 Agent 会跑偏——先列步骤，再执行',
  description: 'todo 工具让 Agent 用结构化列表跟踪自己的计划。如果 Agent 连续三轮不更新清单，Drift Guard 会自动注入提醒。',
  problem: '在一个 10 步的任务中，Agent 完成步骤 1-3 后开始即兴发挥，因为计划已经从上下文中消退。工具结果填满了窗口，系统提示淡出背景。没有持久、可见的计划，长任务就会偏轨。',
  sections: [
    {
      title: 'todo 工具的工作方式',
      list: [
        'Agent 用完整的条目列表调用 todo——每次调用完全替换列表。',
        '同一时间只能有一个条目处于 in_progress 状态，防止 Agent 同时认领多个任务。',
        '格式：{ id, text, status: "pending" | "in_progress" | "completed" }。',
      ],
    },
    {
      title: 'Drift Guard（漂移守卫）',
      code: {
        lang: 'typescript',
        snippet: `staleTurns = usedAgenda ? 0 : staleTurns + 1
if (staleTurns >= 3 && results.length > 0) {
  const last = results[results.length - 1]
  last.content = (last.content as string) + '\\n\\n<reminder>Update your todos.</reminder>'
  staleTurns = 0
}
messages.push({ role: 'user', content: results })`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: '系统提示说"在每次任务开始时使用 todo 工具"。这是刻意为之的：告诉 Agent 何时使用工具，和提供工具本身同样重要。',
      },
    },
  ],
  whatChanged: {
    from: '1.2 工具系统',
    rows: [
      { component: '工具数量', before: '4', after: '5 (+todo)' },
      { component: '计划管理', before: '无', after: 'createAgenda()，含状态字段' },
      { component: 'Drift Guard', before: '无', after: '3 轮空闲后注入 <reminder>' },
      { component: '循环', before: '简单调度', after: '+staleTurns 计数器' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 5',
    prompts: [
      '重构 hello.ts：添加类型注解、JSDoc 和 main 守卫',
      '创建一个包含 index.ts、utils.ts 和 tests/ 的 TypeScript 包',
      '检查所有 TypeScript 文件并修复 lint 问题',
    ],
  },
  implementationSteps: [
    {
      title: '计划数据结构',
      body: '带状态字段的结构化列表是最简可行的计划表示方式。强制只允许一个"进行中"条目，防止 Agent 同时声称多个任务在进行。',
      code: {
        lang: 'typescript',
        snippet: `const STATUS = { Pending: 'pending', Active: 'in_progress', Done: 'completed' } as const
type AgendaStatus = typeof STATUS[keyof typeof STATUS]
interface AgendaItem { id: string; text: string; status: AgendaStatus }

function createAgenda() {
  let items: AgendaItem[] = []

  function sync(next: AgendaItem[]): string {
    if (next.length > 20) throw new Error('Max 20 items')
    if (next.filter(i => i.status === STATUS.Active).length > 1)
      throw new Error('Only one item can be active at a time')  // prevents multi-tasking illusion
    items = next  // the whole list is replaced, not merged — agent owns its plan
    return format()
  }

  function format(): string {
    const ICON: Record<AgendaStatus, string> = { pending: '[ ]', in_progress: '[>]', completed: '[x]' }
    const lines = items.map(i => \`\${ICON[i.status]} #\${i.id}: \${i.text}\`)
    const done = items.filter(i => i.status === STATUS.Done).length
    return [...lines, \`\\n(\${done}/\${items.length} done)\`].join('\\n')
    // returns a formatted string — the model sees this as a tool result
  }

  return { sync, format }
}`,
      },
    },
    {
      title: 'Todo 工具',
      body: '给 Agent 一个更新自己计划的工具，使计划在对话历史中保持可见。列表在每次调用时整体替换——Agent 拥有自己的计划，而不是宿主。',
      code: {
        lang: 'typescript',
        snippet: `todo: ({ items }) => {
  try {
    return Promise.resolve(agenda.sync(items as AgendaItem[]))
  } catch (e) {
    return Promise.resolve(\`Error: \${(e as Error).message}\`)
  }
},

// In TOOLS:
{
  name: 'todo',
  description: 'Replace your entire todo list with a new set of items. Call this at the start of every task.',
  input_schema: {
    type: 'object',
    properties: { items: { type: 'array', description: 'Full list of todo items' } },
    required: ['items'],
  },
}`,
      },
    },
    {
      title: '指导 Agent 先规划再行动',
      body: '工具只有在正确时机被使用才有价值。在系统提示词中明确要求在任务开始和计划变更时调用 todo 工具，是让整个系统生效的行为触发器。',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task and whenever your plan changes.
Use bash, read_file, write_file, edit_file to complete tasks.\``,
      },
    },
    {
      title: '漂移守卫',
      body: '长任务中，上下文填满后 todo 工具会悄悄从模型的注意力中消失。统计自上次更新以来的轮次，当计数超过阈值时将提醒追加到最后一条工具结果中，把计划重新带回焦点。',
      code: {
        lang: 'typescript',
        snippet: `let staleTurns = 0

// After executing tools in each turn:
staleTurns = usedAgenda ? 0 : staleTurns + 1  // reset if todo was used; count up otherwise
if (staleTurns >= 3 && results.length > 0) {
  const last = results[results.length - 1]
  last.content = (last.content as string) + '\\n\\n<reminder>Update your todos.</reminder>'
  staleTurns = 0  // reset after firing — next breach needs another 3 idle rounds
}
messages.push({ role: 'user', content: results })`,
      },
    },
  ],
}
