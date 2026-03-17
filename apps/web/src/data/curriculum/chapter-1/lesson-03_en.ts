import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Steering',
  subtitle: 'Send new instructions while the agent is running',
  keyInsight: 'Input is queued while tools run, then injected before the next LLM call',
  description: 'A non-blocking stdin queue collects your input while the agent is busy with tools. The queued messages are injected before the next LLM call.',
  problem: 'Once the agent starts a task, the event loop is occupied waiting on tool calls. If you type something, it won\'t be seen until the current round finishes — which could be minutes into a long task. You need a way to send new instructions without interrupting the running tool.',
  sections: [
    {
      title: 'How the steering queue works',
      list: [
        'createSteeringQueue() opens a readline interface that runs alongside the agent.',
        'Every line you type goes into a queue: string[].',
        'Before each LLM call, drain() extracts the queue and injects the messages into the conversation.',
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
  whatChanged: {
    from: '1.2 Tools',
    rows: [
      { component: 'Input', before: 'single prompt at start', after: 'readline queue accepts input any time' },
      { component: 'Loop structure', before: 'single while loop', after: 'outer + inner loop with drain()' },
      { component: 'Agent control', before: 'none after launch', after: 'steer mid-task via stdin' },
    ],
  },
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
      body: 'While the agent is busy executing tools, stdin is ignored. The steering queue runs a readline interface in the background that accumulates whatever you type, ready to be injected before the next LLM call.',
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
      body: 'Telling the model it may receive mid-task instructions is as important as delivering them. The system prompt sets the expectation; the loop restructuring makes the delivery possible.',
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
      body: 'The inner loop continues as long as either tools ran or messages are waiting in the queue. Before each LLM call, pending messages are injected into the conversation — the model picks them up on its next reasoning step.',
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
      body: 'The steering queue is created once before the outer loop starts and passed into every agentLoop call. Closing it at the end prevents a dangling readline handle.',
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
