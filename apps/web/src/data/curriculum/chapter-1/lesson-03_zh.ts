import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '运行时引导',
  subtitle: '在 Agent 执行途中发送新指令',
  keyInsight: '工具运行期间输入被排队，在下次 LLM 调用前注入',
  description: '一个非阻塞的 stdin 队列在 Agent 忙于工具时收集输入，并在下一次 LLM 调用前将消息注入对话。',
  problem: '一旦 Agent 开始任务，事件循环就忙于等待工具调用。如果你输入了什么，要等当前这轮结束后才能被看到——这可能是一个长任务的几分钟之后。你需要一种不中断运行中工具的方式来发送新指令。',
  sections: [
    {
      title: '引导队列的工作方式',
      list: [
        'createSteeringQueue() 打开一个与 Agent 并行运行的 readline 接口。',
        '你输入的每一行都进入 queue: string[]。',
        '在每次 LLM 调用前，drain() 提取队列并将消息注入对话。',
      ],
    },
    {
      code: {
        lang: 'typescript',
        snippet: `// 内层循环：工具运行期间 OR 有待注入的引导消息时继续
while (hasToolCalls || pending.length > 0) {
  for (const msg of pending) messages.push(msg)  // 注入引导消息
  pending = []
  const response = await client.messages.create(...)
  // ... 执行工具，然后：
  pending = steering.drain()  // 收集工具执行期间输入的内容
}`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: '引导不会中断正在运行的工具。消息在下一次 LLM 调用前注入。Agent 在当前工具完成后检入时会读取到它。',
      },
    },
  ],
  whatChanged: {
    from: '1.2 工具系统',
    rows: [
      { component: '输入方式', before: '启动时单次提示', after: 'readline 队列随时接收输入' },
      { component: '循环结构', before: '单层 while 循环', after: '外层 + 内层循环，含 drain()' },
      { component: 'Agent 控制', before: '启动后无法干预', after: '通过 stdin 随时引导' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 3',
    prompts: [
      '递归列出这个目录下的所有文件',
      '（运行中输入）：只显示 TypeScript 文件',
      '写一份项目结构的摘要报告',
      '（运行中输入）：控制在 10 行以内',
    ],
  },
  implementationSteps: [
    {
      title: '引导队列',
      body: 'Agent 忙于执行工具时，stdin 会被忽略。引导队列在后台运行一个 readline 接口，积累你输入的内容，等待在下一次 LLM 调用前注入。',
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
      title: '邀请引导的系统提示词',
      body: '告诉模型它可能在任务进行中收到新指令，与实际传递这些指令同样重要。系统提示词设定预期；循环重组使传递成为可能。',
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
      title: '支持实时注入的内层循环',
      body: '内层循环在工具运行或消息队列非空时继续。每次 LLM 调用前，待处理消息被注入对话——模型在下一个推理步骤时就能看到它们。',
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
      title: '组装整体',
      body: '引导队列在外层循环开始前创建一次，传入每次 agentLoop 调用。退出时关闭它，防止 readline 句柄悬空。',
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
