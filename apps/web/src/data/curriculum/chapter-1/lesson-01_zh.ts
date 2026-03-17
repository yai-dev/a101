import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Agent 核心循环',
  subtitle: '一个循环，一个停止条件',
  keyInsight: '最小化 Agent 就是一个 while 循环，唯一出口：stop_reason !== "tool_use"',
  description: '把 Agent 精简到最小形态：一个 while 循环，不断调用 LLM、执行工具，直到模型说完成为止。',
  problem: 'Agent 到底是什么？语言模型只在文本里推理——读不了文件、跑不了测试、看不到结果。Agent 就是那座桥：调用模型、执行它要的、把结果喂回去、重复直到结束。没有这个循环，你就得自己粘贴结果——你成了循环。',
  sections: [
    {
      title: '这个循环',
      body: '退出条件由模型决定，不是你。stop_reason 只要不是 tool_use（end_turn、max_tokens 等），循环就结束。设计取舍：把工具结果当 user 消息，API 简单，模型在每次决策前都能看到完整的因果链。',
    },
    {
      code: {
        lang: 'typescript',
        snippet: `while (true) {
  const response = await client.messages.create({ model, system, messages, tools })
  messages.push({ role: 'assistant', content: response.content })
  if (response.stop_reason !== 'tool_use') return   // 完成
  // 执行每个 tool_use 块，收集结果
  messages.push({ role: 'user', content: results })
}`,
      },
    },
    {
      title: '三件值得注意的事',
      list: [
        '模型掌握停止权——stop_reason !== "tool_use" 是唯一退出条件。',
        '工具结果当 user 消息——模型必须先看到结果才能决定下一步。',
        '循环与工具解耦——只负责分派模型请求，不写死任何工具逻辑。',
      ],
    },
    {
      callout: {
        type: 'tip',
        text: '运行 1.1-core-loop.ts，让 Agent 列出文件或写一个小脚本。观察它在回复之前多次调用 bash——这就是循环在运作。',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 1',
    prompts: [
      '列出这个目录下所有的 TypeScript 文件',
      '创建一个名为 hello.ts 的文件，导出一个 greet() 函数',
      '当前的 git 分支是什么？',
      '创建一个 output/ 目录并在其中写入 3 个文件',
    ],
  },
  implementationSteps: [
    {
      title: '客户端与唯一工具',
      body: '架构选择：第一版只用 bash 一个工具。既能访问文件系统和进程，又让循环逻辑保持极简。后续加工具时，循环本身不用动。',
      code: {
        lang: 'typescript',
        snippet: `const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
// ANTHROPIC_BASE_URL lets you point at a proxy without changing code
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'  // swap models via env — no code change needed
const SYSTEM = \`You are a coding agent at \${process.cwd()}. Use bash to complete tasks. Act, don't explain.\`
// "Act, don't explain" cuts chatty preamble — the agent should produce output, not commentary

const TOOLS: Anthropic.Tool[] = [{
  name: 'bash',
  description: 'Run a shell command.',  // the model reads this to decide when to use the tool
  input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] },
}]`,
      },
    },
    {
      title: '安全的命令执行器',
      body: '错误当值处理，不抛异常——runBash 返回 Error: ... 字符串。循环保持线性，模型能看到失败并重试或调整。常见坑：让异常冒泡会打断循环、丢失上下文。',
      code: {
        lang: 'typescript',
        snippet: `async function runBash(command: string): Promise<string> {
  try {
    const { stdout, stderr } = await execa(command, { shell: true, timeout: 120_000 })  // 2-min cap for slow builds
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)  // cap at 50k — prevents context overflow
  } catch (e) {
    return \`Error: \${(e as Error).message}\`  // errors are values, not exceptions — the loop continues
  }
}`,
      },
    },
    {
      title: 'Agent 循环',
      body: '核心架构：调用模型 → 记录回复 → 若为 tool_use 则执行并推送结果 → 重复。循环在检查 stop_reason 前先记录 assistant 消息，保证最终回复一定在历史里。一次回复里的多个 tool_use 块会在一轮内处理完。',
      code: {
        lang: 'typescript',
        snippet: `async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })  // always record before checking stop_reason

    if (response.stop_reason !== 'tool_use') return  // model is done — no more tools requested

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {  // one response can contain multiple tool_use blocks
        const output = await runBash((block.input as { command: string }).command)
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })  // all results in a single user message
  }
}`,
      },
    },
    {
      title: 'REPL 交互外壳',
      body: 'REPL 复用同一个 history 数组，每轮往里追加。Agent 能看到之前的轮次，无需重新提示。设计：只打印最后一条消息里的 text 块，tool_use 块是内部结构，不展示。',
      code: {
        lang: 'typescript',
        snippet: `const history: Anthropic.MessageParam[] = []
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break  // 'q' or empty Enter exits
  history.push({ role: 'user', content: query })
  await agentLoop(history)  // history accumulates — the agent remembers previous turns
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\\n') }  // skip tool_use blocks
  }
}`,
      },
    },
  ],
}
