import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Sub-Agent Delegation',
  subtitle: 'Spawn a fresh agent for focused sub-tasks',
  keyInsight: 'Sub-agents use independent messages[], keeping the parent context clean',
  description: 'The parent agent gets a task tool that launches a child agent with its own empty context. Only the child\'s final text summary returns to the parent.',
  problem: 'A long multi-part task fills the context window fast. Once the window fills, the agent starts dropping earlier context — it forgets what it already did. You need a way to offload deep, focused work without polluting the parent\'s conversation history.',
  sections: [
    {
      title: 'What the child has and doesn\'t have',
      list: [
        'Has: full access to the same filesystem.',
        'Does NOT have: the parent\'s conversation history.',
        'Does NOT have: the task tool (prevents recursive spawning).',
        'Returns: only a final text summary — the child\'s full context is discarded.',
      ],
    },
    {
      code: {
        lang: 'typescript',
        snippet: `async function spawnSubAgent(prompt: string): Promise<string> {
  const subMessages = [{ role: 'user', content: prompt }]
  // runs its own agent loop with BASE_TOOLS (no task tool)
  // returns last text block from subMessages
}`,
      },
    },
    {
      callout: {
        type: 'warning',
        text: 'The child can write files that the parent then reads. This is how they share detailed information beyond the summary: write a result file in the sub-task, read it in the parent.',
      },
    },
  ],
  whatChanged: {
    from: '2.1 ToDo',
    rows: [
      { component: 'Tools', before: '5', after: '6 (+task)' },
      { component: 'Context scope', before: 'single shared context', after: 'parent + isolated child contexts' },
      { component: 'Result handoff', before: 'direct', after: 'text summary only' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 6',
    prompts: [
      'Build a login module with tests — delegate the test writing to a sub-agent',
      'Research the codebase structure and write a summary to summary.md',
      'Create two separate modules, each built by a different sub-agent',
    ],
  },
  implementationSteps: [
    {
      title: 'A self-contained child agent',
      body: 'The child gets a fresh message array with only the delegated prompt — none of the parent\'s history. It runs its own tool loop, generates its own tool calls, and returns only its final text reply. The parent sees a clean summary, nothing else.',
      code: {
        lang: 'typescript',
        snippet: `async function spawnSubAgent(prompt: string, description?: string): Promise<string> {
  process.stdout.write(\`\\x1b[35m[sub-agent]\\x1b[0m spawning: \${description ?? prompt.slice(0, 80)}\\n\`)
  const subMessages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]
  // fresh context — the child starts with ONLY this prompt, not the parent's history
  const subSystem = \`You are a subagent at \${WORKDIR}. Complete the given task and summarize your findings concisely.\`

  for (let i = 0; i < 30; i++) {  // hard iteration cap — prevents infinite loops in the child
    const response = await client.messages.create({
      model: MODEL, system: subSystem, messages: subMessages,
      tools: BASE_API_TOOLS, max_tokens: 8000,  // API tools (run stripped) — no task tool (prevents recursion)
    })
    subMessages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') break  // child finished — extract summary below
    // ... execute tools ...
  }

  const lastContent = subMessages.at(-1)!.content
  if (Array.isArray(lastContent)) {
    return lastContent.filter(b => b.type === 'text').map(b => (b as Anthropic.TextBlock).text).join('') || '(no summary)'
    // only the text blocks come back — all tool calls / tool results are discarded
  }
  return String(lastContent)
}`,
      },
    },
    {
      title: 'The delegation tool',
      body: 'Wrapping spawnSubAgent in a tool definition gives the parent model control over when to delegate. The description explains the isolation contract — "fresh context, shared filesystem, text summary only."',
      code: {
        lang: 'typescript',
        snippet: `{
  name: 'task',
  description: 'Spawn a subagent with a fresh context. It shares the filesystem but not this conversation. Returns only its final summary.',
  input_schema: {
    type: 'object',
    properties: {
      prompt: { type: 'string', description: 'Full instructions for the subagent' },
      description: { type: 'string', description: 'Short label shown in logs' },
    },
    required: ['prompt'],
  },
}

// In HANDLERS:
task: ({ prompt, description }) => spawnSubAgent(prompt as string, description as string | undefined),`,
      },
    },
    {
      title: 'Framing the parent as a coordinator',
      body: 'The parent model needs to know it has a delegation option. A system prompt that describes the task tool and its contract (fresh context, filesystem access, text summary back) primes the model to use delegation for the right kind of work.',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a lead coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task.
Use the task tool to delegate focused sub-tasks to subagents.
Use bash, read_file, write_file, edit_file for your own work.\``,
      },
    },
    {
      title: 'Context isolation in action',
      body: 'The key property of sub-agent delegation is what does NOT come back: all the child\'s tool calls, file reads, and intermediate reasoning stay in the child\'s discarded message array. The parent stays focused on high-level decisions.',
      code: {
        lang: 'typescript',
        snippet: `// Only the final text summary returns to the parent — the sub-agent's full context is discarded
const lastContent = subMessages.at(-1)!.content
if (Array.isArray(lastContent)) {
  return lastContent.filter(b => b.type === 'text').map(b => (b as Anthropic.TextBlock).text).join('') || '(no summary)'
}
return String(lastContent)`,
      },
    },
  ],
}
