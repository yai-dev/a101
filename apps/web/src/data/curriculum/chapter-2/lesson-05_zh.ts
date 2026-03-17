import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '任务清单系统',
  subtitle: '给 Agent 一张可更新的清单',
  keyInsight: '没有可见计划的 Agent 会跑偏——先列步骤，再执行',
  description: 'todo 工具让 Agent 用结构化列表跟踪自己的计划。如果 Agent 连续三轮不更新清单，Drift Guard 会自动注入提醒。',
  problem: '复杂任务往往有十几步。Agent 前几步做得很好，随后开始跑偏：工具结果越堆越多，原始计划从上下文中滑落，模型开始即兴发挥。这不是能力问题，而是注意力问题——计划还在系统提示里，但已经不再显眼。',
  sections: [
    {
      title: 'todo 工具的工作方式',
      list: [
        'Agent 用完整条目列表调用 todo——每次调用整体替换（计划由 Agent 拥有）。',
        '同一时间只能有一个 in_progress，避免「多任务并行」的假象。',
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
        text: '系统提示明确要求「每次任务开始时使用 todo 工具」。这是刻意为之：告诉 Agent 何时用工具，与提供工具本身同样重要。',
      },
    },
  ],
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
      body: '带状态字段的结构化列表是最简可行的计划表示。为什么只允许一个进行中？因为模型无法真正并行——允许多个 in_progress 会制造「多任务」假象，实际是 Agent 在多个半成品之间跳来跳去。',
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
      body: '计划必须活在对话里，而不是系统提示里。工具让 Agent 把计划写进工具结果——可见、可更新、每轮刷新。每次调用整体替换（不合并）保证 Agent 掌控计划，宿主不越权。',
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
      body: '工具只有在正确时机被调用才有价值。系统提示里明确要求：任务开始和计划变更时调用 todo。这个行为触发器与工具定义同样重要。',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task and whenever your plan changes.
Use bash, read_file, write_file, edit_file to complete tasks.\``,
      },
    },
    {
      title: '漂移守卫',
      body: '即便有 todo 工具，长任务仍会导致模型停止更新。漂移守卫统计自上次 todo 调用以来的轮次；超过阈值（如 3 轮）后，将提醒追加到最后一条工具结果。计划无需重新写系统提示即可重新浮现——干预最小，效果最大。',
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
