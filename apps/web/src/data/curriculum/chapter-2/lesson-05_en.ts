import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'ToDo System',
  subtitle: 'Give the agent a checklist',
  keyInsight: 'An agent without a visible plan drifts — list the steps first, then execute',
  description: 'A todo tool lets the agent track its own plan as a structured list. A Drift Guard injects a reminder if the agent stops updating its todos.',
  problem: 'Complex work spans many steps. The agent nails steps 1–3, then drifts: tool results pile up, the original plan slips out of context, and the model starts improvising. This is not a capability gap — it is an attention gap. The plan exists in the system prompt, but it is no longer salient.',
  sections: [
    {
      title: 'How the todo tool works',
      list: [
        'The agent calls todo with its full item list — each call replaces the list entirely (agent owns the plan).',
        'Only one item can be in_progress at a time — prevents the illusion of multitasking.',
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
      body: 'A structured list with status fields is the minimum viable plan representation. Why only one active item? Because the model cannot truly multitask — allowing multiple in_progress items creates the illusion of parallel work while the agent actually hops between half-done tasks.',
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
      body: 'The plan must live in the conversation, not only in the system prompt. A tool lets the agent write its plan into tool results — visible, updatable, and refreshed each turn. Full replacement on each call (no merge) keeps the agent in charge: it owns the plan, not the host.',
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
      body: 'Tools are useless if the model never calls them. The system prompt must explicitly instruct: call todo at task start and whenever the plan changes. This behavioral trigger is as important as the tool definition itself.',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task and whenever your plan changes.
Use bash, read_file, write_file, edit_file to complete tasks.\``,
      },
    },
    {
      title: 'The drift guard',
      body: 'Even with a todo tool, long tasks cause drift: the model stops updating. The Drift Guard counts turns since the last todo call; after a threshold (e.g. 3), it appends a reminder to the last tool result. The plan resurfaces without a new system prompt — minimal intervention, maximum effect.',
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
