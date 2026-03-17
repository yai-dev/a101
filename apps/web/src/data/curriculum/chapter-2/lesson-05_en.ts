import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'ToDo System',
  subtitle: 'Give the agent a checklist',
  keyInsight: 'An agent without a visible plan drifts — list the steps first, then execute',
  description: 'A todo tool lets the agent track its own plan as a structured list. A Drift Guard injects a reminder if the agent stops updating its todos.',
  problem: 'On a 10-step task, the agent completes steps 1–3 then starts improvising because the plan faded from context. Tool results fill the window; the system prompt fades into the background. Without a persistent, visible plan, long tasks derail.',
  sections: [
    {
      title: 'How the todo tool works',
      list: [
        'The agent calls todo with its full item list — the list is replaced entirely each call.',
        'Only one item can be in_progress at a time, preventing the agent from claiming multiple tasks.',
        'Format: { id, text, status: "pending" | "in_progress" | "completed" }.',
      ],
    },
    {
      title: 'Drift Guard',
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
        text: 'The system prompt says "Use the todo tool at the start of every task." This is deliberate: telling the agent when to use a tool is as important as providing the tool.',
      },
    },
  ],
  whatChanged: {
    from: '1.2 Tools',
    rows: [
      { component: 'Tools', before: '4', after: '5 (+todo)' },
      { component: 'Planning', before: 'none', after: 'createAgenda() with statuses' },
      { component: 'Drift Guard', before: 'none', after: '<reminder> after 3 idle rounds' },
      { component: 'Loop', before: 'simple dispatch', after: '+staleTurns counter' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 5',
    prompts: [
      'Refactor hello.ts: add type hints, JSDoc, and a main guard',
      'Create a TypeScript package with index.ts, utils.ts, and tests/',
      'Review all TypeScript files and fix any lint issues',
    ],
  },
  implementationSteps: [
    {
      title: 'The plan data structure',
      body: 'A structured list with status fields is the minimum viable plan representation. Enforcing a single "active" item prevents the agent from claiming multiple tasks in flight simultaneously.',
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
      title: 'The todo tool',
      body: 'Giving the agent a tool to update its own plan keeps the plan visible in the conversation history. The list replaces itself entirely on each call — the agent owns its plan, not the host.',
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
      title: 'Instructing the agent to plan first',
      body: 'A tool is only useful if the model uses it at the right time. Adding an explicit instruction to call the todo tool at task start and on plan changes is the behavioral trigger that makes the system work.',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task and whenever your plan changes.
Use bash, read_file, write_file, edit_file to complete tasks.\``,
      },
    },
    {
      title: 'The drift guard',
      body: 'On long tasks, context fills up and the todo tool quietly disappears from the model\'s attention. Counting turns since the last update and appending a reminder to the last tool result when the counter exceeds a threshold brings the plan back into focus automatically.',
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
