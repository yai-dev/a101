import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Sub-Agent Delegation',
  subtitle: 'Spawn a fresh agent for focused sub-tasks',
  keyInsight: 'Sub-agents use independent messages[], keeping the parent context clean',
  description: 'The parent agent gets a task tool that launches a child agent with its own empty context. Only the child\'s final text summary returns to the parent.',
  problem: 'Some tasks are too large for one context. A multi-part job — research, implement, test, document — quickly fills the window. The agent starts dropping earlier context and forgets what it already did. The solution is not a bigger window; it is a fresh window. Offload focused sub-work to a child agent that runs in isolation, then returns only a summary.',
  sections: [
    {
      title: 'What the child has and doesn\'t have',
      list: [
        'Has: full filesystem access (shared workspace).',
        'Does NOT have: the parent\'s conversation history — fresh context, no inherited noise.',
        'Does NOT have: the task tool — prevents recursive spawning.',
        'Returns: only a final text summary; the child\'s full context is discarded.',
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
      body: 'The child starts with a single message: the delegated prompt. No parent history. It runs its own tool loop, makes its own tool calls, and returns only its final text reply. Why discard the rest? Because the parent\'s job is coordination, not replaying every file read and bash run. A summary is enough.',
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
      body: 'Wrapping spawnSubAgent in a tool lets the parent decide when to delegate. The tool description encodes the contract: fresh context, shared filesystem, text summary only. The model learns when sub-work is worth the spawn cost.',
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
      body: 'The parent must know it can delegate. The system prompt describes the task tool and its contract — fresh context, shared filesystem, summary back. This primes the model to offload focused sub-tasks instead of cramming everything into one context.',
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
      body: 'The power of sub-agent delegation is what stays behind: tool calls, file reads, intermediate reasoning — all remain in the child\'s discarded message array. Only the final text block crosses the boundary. The parent stays lean and focused on high-level orchestration.',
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
