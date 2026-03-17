import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Steering',
  subtitle: 'Send new instructions while the agent is running',
  keyInsight: 'Input is queued while tools run, then injected before the next LLM call',
  description: 'A non-blocking stdin queue collects your input while the agent is busy with tools. The queued messages are injected before the next LLM call.',
  problem: 'The agent is listing every file recursively. You realize you only want TypeScript files — but it\'s already running. In 1.2, stdin is blocked until the inner loop exits. You wait, or kill and restart. Steering fixes that: type while it runs, your input queues up, and gets injected before the next LLM call. No tool interruption; the agent just sees your note when it checks in.',
  sections: [
    {
      title: 'How the steering queue works',
      list: [
        'createSteeringQueue() spawns a readline interface — non-blocking, runs in parallel with the agent.',
        'Lines you type go into queue: string[]. No await; the agent keeps running.',
        'Before each LLM call, drain() atomically empties the queue and injects as user messages. splice(0) ensures no double-delivery.',
      ],
    },
    {
      code: {
        lang: 'typescript',
        snippet: `// Inner loop: continues while tools are running OR pending steering messages exist
while (hasToolCalls || pending.length > 0) {
  for (const msg of pending) messages.push(msg)  // inject steering
  pending = []
  const response = await client.messages.create(...)
  // ... execute tools, then:
  pending = steering.drain()  // collect anything typed during tool execution
}`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: 'Steering does not interrupt a running tool. The message is injected before the next LLM call. The agent picks it up when it checks in after the current tool finishes.',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 3',
    prompts: [
      'List all files in this directory recursively',
      '(While it runs, type): actually, only show TypeScript files',
      'Write a summary report of the project structure',
      '(While it runs, type): keep it under 10 lines',
    ],
  },
  implementationSteps: [
    {
      title: 'The steering queue',
      body: 'The agent loop blocks on tool execution; stdin would normally wait. createSteeringQueue attaches a readline listener that pushes lines into a queue. The loop never reads stdin directly — it only drains the queue before each model call. Design: one queue per session; drain returns and clears in one step.',
      code: {
        lang: 'typescript',
        snippet: `function createSteeringQueue() {
  const queue: string[] = []
  let stdinClosed = false
  const rl = createInterface({ input: process.stdin, terminal: false })
  rl.on('line', line => { if (line.trim()) queue.push(line.trim()) })  // accumulates while agent is busy
  rl.on('close', () => { stdinClosed = true })  // track stdin state so the agent can stop polling
  return {
    drain(): Anthropic.MessageParam[] {
      return queue.splice(0).map(text => ({ role: 'user' as const, content: text }))
      // splice(0) atomically empties the queue — no message is delivered twice
    },
    isClosed(): boolean { return stdinClosed },
    close() { rl.close() },  // must close to free stdin on exit
  }
}`,
      },
    },
    {
      title: 'A system prompt that invites steering',
      body: 'The model must know steering is possible — otherwise it may ignore or misinterpret mid-task messages. One sentence in the system prompt: "The user may send additional instructions while you are working." Loop restructuring delivers them; the prompt tells the model to act on them.',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}. Use tools to complete tasks.
The user may send additional instructions while you are working — incorporate them into your plan.\`

async function agentLoop(initialMessages: Anthropic.MessageParam[], steering: ReturnType<typeof createSteeringQueue>): Promise<void> {
  const messages = initialMessages
  let pending = steering.drain()

  while (true) {
    let hasToolCalls = true
    // inner loop below ...
  }
}`,
      },
    },
    {
      title: 'The inner loop with live injection',
      body: 'Key change: the loop condition is hasToolCalls || pending.length > 0. That keeps the loop running when you type during tool execution — your message gets injected before the next call. Trade-off: we don\'t interrupt a running tool; the model sees steering only at reasoning boundaries. That\'s intentional — tools are atomic.',
      code: {
        lang: 'typescript',
        snippet: `// continue while tools ran OR there are queued steering messages to inject
while (hasToolCalls || pending.length > 0) {
  for (const msg of pending) {
    process.stdout.write(\`\\x1b[35m[steering]\\x1b[0m \${msg.content}\\n\`)
    messages.push(msg)  // inject before the LLM call — model sees them on its next reasoning step
  }
  pending = []

  const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
  messages.push({ role: 'assistant', content: response.content })

  if (response.stop_reason !== 'tool_use') { hasToolCalls = false; continue }

  // ... execute tools, collect results ...
  messages.push({ role: 'user', content: results })
  pending = steering.drain()  // pick up any messages typed during tool execution
}`,
      },
    },
    {
      title: 'Connecting the pieces',
      body: 'Steering is created once, shared across all agentLoop invocations. Pass it in so the inner loop can drain it. Must call steering.close() on exit — otherwise the readline handle keeps the process alive. Same pattern as 1.2 REPL, but the queue lives across the inner loop.',
      code: {
        lang: 'typescript',
        snippet: `const steering = createSteeringQueue()
const history: Anthropic.MessageParam[] = []

for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history, steering)
}

steering.close()`,
      },
    },
  ],
}
