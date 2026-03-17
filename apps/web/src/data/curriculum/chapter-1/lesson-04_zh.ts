import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '追加任务',
  subtitle: '完成后继续追加',
  keyInsight: '所有轮次共享一个 messages 数组——Agent 记得所有之前的轮次',
  description: '外层循环让你在 Agent 回复后继续追加任务。所有轮次共享同一消息历史，Agent 不会忘记之前的内容。',
  problem: 'Agent 刚写好一个计算器。你想加 sqrt、写测试、再问现在有哪些函数。1.3 里每个都要重启进程——新运行、空历史、零记忆。追加机制把内层循环包起来：Agent 完成后问「追加？」，你回复就注入同一 messages 数组再跑一轮。同一上下文，新任务。',
  sections: [
    {
      title: '外层循环',
      body: '1.3：内层循环退出 → 程序结束。1.4：内层循环退出 → 打印回复 → promptFollowUp() → 若用户输入则 push 到 messages 并重新进入内层循环。messages 数组从不重置。设计：与聊天 UI 同构——每次「发送」是一次外层迭代；完整历史让模型像有记忆。',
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
        '追加内容 append 到同一 messages 数组——不截断、不摘要。Agent 看到全部。',
        'q 或空回车 → promptFollowUp 返回 [] → 外层循环退出。兼容 Ctrl+D 和管道输入。',
        '1.3 的引导仍可用——任务中仍可重定向。追加是给 Agent 完成后的场景。',
      ],
    },
    {
      callout: {
        type: 'info',
        text: '这与聊天应用使用的模式相同。每次"发送"是一次外层循环迭代。完整的历史记录让模型感觉像是记得你。',
      },
    },
  ],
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
      body: 'promptFollowUp 阻塞直到用户输入一行。边界：stdin 已关闭（管道、Ctrl+D）→ 立即返回 []，不挂起。空或 "q" → 返回 []。否则包装为 [{ role: "user", content }]。用 once("line") 和 once("close") 配合 removeAllListeners 避免两者同时触发时的重复 resolve。',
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
      body: '不加这句，模型可能把追加当成无关或冗余。「完成后你可能收到追加请求——视为同一会话的延续。」一句话改变推理：模型会预期上下文延续，并引用之前的工作。',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}. Use tools to complete tasks.
After finishing, you may receive follow-up requests — treat them as continuations of the same session.\``,
      },
    },
    {
      title: '外层对话循环',
      body: '流程：内层循环退出 → 打印最后一条 assistant 消息 → promptFollowUp → 若 [] 则 break；否则 push 到 messages，drain steering（捕获提示期间可能输入的内容），重新进入内层循环。prompt 后的 drain 很重要——用户可能在等待时输入。',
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
      body: 'history 数组只创建一次，传入 agentLoop，原地修改。每轮——初始任务、追加、引导——都 append。不摘要、不滑动窗口。取舍：上下文会增长；超长会话需要截断。对典型用法，完整历史是合理默认。',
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
