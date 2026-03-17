import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '子 Agent 委托',
  subtitle: '为专项任务启动全新的子 Agent',
  keyInsight: '子 Agent 使用独立的 messages[]，保持父 Agent 上下文清洁',
  description: '父 Agent 获得一个 task 工具，可以启动拥有空白上下文的子 Agent。只有子 Agent 的最终文字摘要会返回给父 Agent。',
  problem: '长而多部分的任务会快速填满上下文窗口。一旦窗口填满，Agent 开始丢弃早期上下文——它忘记了自己已经做过什么。你需要一种不污染父 Agent 对话历史的深度工作卸载方式。',
  sections: [
    {
      title: '子 Agent 有什么、没有什么',
      list: [
        '有：对同一文件系统的完整访问权限。',
        '没有：父 Agent 的对话历史。',
        '没有：task 工具（防止递归启动）。',
        '返回：只有最终的文字摘要——子 Agent 的完整上下文被丢弃。',
      ],
    },
    {
      code: {
        lang: 'typescript',
        snippet: `async function spawnSubAgent(prompt: string): Promise<string> {
  const subMessages = [{ role: 'user', content: prompt }]
  // 用 BASE_TOOLS（无 task 工具）运行自己的 Agent 循环
  // 返回 subMessages 中最后的文本块
}`,
      },
    },
    {
      callout: {
        type: 'warning',
        text: '子 Agent 可以写文件，父 Agent 之后读取它。这是它们在摘要之外共享详细信息的方式：在子任务中写结果文件，在父 Agent 中读取它。',
      },
    },
  ],
  whatChanged: {
    from: '2.1 任务清单',
    rows: [
      { component: '工具数量', before: '5', after: '6 (+task)' },
      { component: '上下文范围', before: '单一共享上下文', after: '父 + 隔离的子上下文' },
      { component: '结果传递', before: '直接', after: '仅文字摘要' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 6',
    prompts: [
      '构建一个带测试的登录模块——将测试编写委托给子 Agent',
      '研究代码库结构并将摘要写入 summary.md',
      '创建两个独立模块，各由不同的子 Agent 构建',
    ],
  },
  implementationSteps: [
    {
      title: '自包含的子 Agent',
      body: '子 Agent 获得一个只含委托提示的全新消息数组——没有父 Agent 的任何历史。它运行自己的工具循环，产生自己的工具调用，最终只返回文本回复。父 Agent 看到的是干净的摘要，仅此而已。',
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
      title: '委托工具',
      body: '将 spawnSubAgent 包装成工具定义，让父 Agent 的模型控制何时委托。工具描述说明了隔离契约——"独立上下文、共享文件系统、仅返回文本摘要"。',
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
      title: '将父 Agent 定位为协调者',
      body: '父 Agent 需要知道自己有委托选项。系统提示词描述委托工具及其契约（独立上下文、文件系统访问、文本摘要返回），让模型对合适的工作使用委托。',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a lead coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task.
Use the task tool to delegate focused sub-tasks to subagents.
Use bash, read_file, write_file, edit_file for your own work.\``,
      },
    },
    {
      title: '上下文隔离的实际效果',
      body: '子 Agent 委托的关键特性是什么不会回来：子 Agent 所有的工具调用、文件读取和中间推理都留在被丢弃的消息数组中。父 Agent 保持专注于高层决策。',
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
