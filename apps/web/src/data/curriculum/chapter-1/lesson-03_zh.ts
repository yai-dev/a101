import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '运行时引导',
  subtitle: '在 Agent 执行途中发送新指令',
  keyInsight: '工具运行期间输入被排队，在下次 LLM 调用前注入',
  description: '一个非阻塞的 stdin 队列在 Agent 忙于工具时收集输入，并在下一次 LLM 调用前将消息注入对话。',
  problem: 'Agent 正在递归列出所有文件。你突然只想看 TypeScript 文件——但它已经在跑了。1.2 里 stdin 被阻塞，直到内层循环结束。你只能等，或者杀掉重来。引导机制解决这个问题：运行中照常输入，内容进队列，在下次 LLM 调用前注入。不打断工具；Agent 在检入时自然看到你的补充。',
  sections: [
    {
      title: '引导队列的工作方式',
      list: [
        'createSteeringQueue() 启动 readline 接口——非阻塞，与 Agent 并行运行。',
        '你输入的行进入 queue: string[]。无需 await；Agent 继续跑。',
        '每次 LLM 调用前，drain() 原子清空队列并注入为 user 消息。splice(0) 保证不重复投递。',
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
      body: 'Agent 循环在工具执行时阻塞；stdin 本会一直等。createSteeringQueue 挂一个 readline 监听器，把行推入队列。循环从不直接读 stdin——只在每次模型调用前 drain 队列。设计：每会话一个队列；drain 一步返回并清空。',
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
      body: '模型必须知道引导是允许的——否则可能忽略或误解任务中的消息。系统提示词加一句：「用户可能在执行过程中发送额外指令。」循环负责投递；提示词告诉模型要据此行动。',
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
      body: '关键改动：循环条件为 hasToolCalls || pending.length > 0。这样在工具执行期间你输入时，循环会继续跑，你的消息在下次调用前被注入。取舍：不打断正在运行的工具；模型只在推理边界看到引导。这是刻意的——工具是原子的。',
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
      body: '引导队列只创建一次，在所有 agentLoop 调用间共享。传入内层循环以便 drain。退出时必须 steering.close()——否则 readline 句柄会让进程常驻。与 1.2 的 REPL 同构，但队列贯穿内层循环。',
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
