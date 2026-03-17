import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '追加任务',
  subtitle: '完成后继续追加',
  keyInsight: '所有轮次共享一个 messages 数组——Agent 记得所有之前的轮次',
  description: '外层循环让你在 Agent 回复后继续追加任务。所有轮次共享同一消息历史，Agent 不会忘记之前的内容。',
  problem: '内层循环退出、Agent 回复后，程序结束，所有上下文消失。如果你想追问或分配相关任务，就不得不重新开始——而 Agent 对刚才发生的事毫无记忆。',
  sections: [
    {
      title: '外层循环',
      body: '在 1.3 中，内层循环退出后程序结束。在 1.4 中，Agent 回复后我们询问"追加？"，如果用户回应就重新启动。整个对话——每次工具调用、每个结果——都跨轮次保留在 messages 数组中。',
    },
    {
      code: {
        lang: 'typescript',
        snippet: `while (true) {          // 外层循环：每轮对话一次迭代
  // ... 内层循环（引导 + 工具）...
  // 打印最终回复
  const followUps = await promptFollowUp()  // 询问用户
  if (!followUps.length) break              // 'q' 或空回车 → 退出
  for (const msg of followUps) messages.push(msg)  // 注入并重启
}`,
      },
    },
    {
      title: '关键点',
      list: [
        '追加消息添加到同一个 messages 数组——Agent 能看到完整历史。',
        '输入 q 或直接按回车退出外层循环。',
        '1.3 中的引导队列在内层循环中仍然有效。',
      ],
    },
    {
      callout: {
        type: 'info',
        text: '这与聊天应用使用的模式相同。每次"发送"是一次外层循环迭代。完整的历史记录让模型感觉像是记得你。',
      },
    },
  ],
  whatChanged: {
    from: '1.3 运行时引导',
    rows: [
      { component: '会话长度', before: '单次任务，回复后退出', after: '通过 promptFollowUp() 多轮对话' },
      { component: '记忆', before: '各次运行之间无记忆', after: '所有轮次共享完整 messages[]' },
      { component: '退出', before: '完成后自动退出', after: '用户输入 q 或空回车' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 4',
    prompts: [
      '在 calc.ts 中创建一个简单的计算器',
      '（追加）：给它添加一个平方根函数',
      '（追加）：为所有函数编写测试',
      '（追加）：这个文件现在有哪些函数？',
    ],
  },
  implementationSteps: [
    {
      title: '追问提示符',
      body: 'Agent 完成后，询问用户是否继续。该函数处理所有边界情况——stdin 已关闭、输入为空、退出信号"q"——返回追问消息或空数组表示结束。',
      code: {
        lang: 'typescript',
        snippet: `async function promptFollowUp(stdinClosed: boolean): Promise<Anthropic.MessageParam[]> {
  if (stdinClosed || process.stdin.destroyed || process.stdin.readableEnded) return []  // don't hang on a closed pipe
  process.stdout.write('\\n[done] follow-up? (q to quit) >> ')
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const done = (text?: string) => {
      rl.removeAllListeners()  // prevent double-resolve if both 'line' and 'close' fire
      rl.close()
      resolve(text && text !== 'q' ? [{ role: 'user' as const, content: text }] : [])
    }
    rl.once('line', line => done(line.trim()))
    rl.once('close', () => done())  // handles Ctrl+D / piped input ending
  })
}`,
      },
    },
    {
      title: '拥抱连续性的系统提示词',
      body: '模型应该知道自己处于多轮会话中，而不是一次性交互。系统提示词中的一句话改变了它对后续请求的推理方式。',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}. Use tools to complete tasks.
After finishing, you may receive follow-up requests — treat them as continuations of the same session.\``,
      },
    },
    {
      title: '外层对话循环',
      body: '内层工具执行循环退出后，外层循环询问是否继续。用户回复时，消息追加到同一历史中，内层循环再次运行——相同的上下文，新的任务。',
      code: {
        lang: 'typescript',
        snippet: `while (true) {
  // ... inner tool loop ...

  const last = messages.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\\n') }
  }

  const followUps = await promptFollowUp(steering.isClosed())
  if (!followUps.length) break  // user typed 'q' or empty Enter — session ends here

  for (const msg of followUps) messages.push(msg)  // inject into the same shared history
  pending = steering.drain()  // don't miss any messages typed while we were prompting
}`,
      },
    },
    {
      title: '跨轮次的共享消息历史',
      body: '将同一个数组传给每次 agentLoop 调用就是赋予 Agent 记忆的方式。每轮追加，从不重置。Agent 无需被重新告知即可引用任何之前的交互。',
      code: {
        lang: 'typescript',
        snippet: `// All turns share the same messages array — the agent remembers the full conversation.
async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  const steering = createSteeringQueue()
  await new Promise(r => setImmediate(r))  // yield to let readline register before first drain
  let pending = steering.drain()

  while (true) {
    // inner loop uses messages — never recreated
    // ...
  }

  steering.close()
}

const history: Anthropic.MessageParam[] = []
history.push({ role: 'user', content: firstLine })
await agentLoop(history)  // history grows with each turn — agent always has full memory`,
      },
    },
  ],
}
