import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Agent 核心循环',
  subtitle: '一个循环，一个停止条件',
  keyInsight: '最小化 Agent 就是一个 while 循环，唯一出口：stop_reason !== "tool_use"',
  description: '把 Agent 精简到最小形态：一个 while 循环，不断调用 LLM、执行工具，直到模型说完成为止。',
  problem: '语言模型能推理代码，但它碰不到真实世界——它无法读取文件、运行测试或检查错误。没有循环，你就得手动把每次工具结果粘贴回去。你自己成了循环。',
  sections: [
    {
      title: '这个循环',
      body: '循环何时结束由模型控制，而非你。当 stop_reason 不是 tool_use 时——无论是 end_turn、max_tokens 还是其他——循环退出。每个工具结果作为 user 消息返回，让模型在决定下一步之前看到发生了什么。',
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
        '模型决定何时停止——stop_reason !== "tool_use" 是退出条件。',
        '工具结果作为 user 消息返回。模型需要看到发生了什么。',
        '循环不知道运行了什么工具。它只是分派模型要求的任何工具。',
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
      body: 'Agent 需要一个与真实世界交互的通道。第一个版本只用一个 bash 工具——越简单越好，先搞懂循环再扩展。',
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
      body: 'LLM 无法直接执行 shell 命令，需要一个桥接层。runBash 把任何 shell 命令转换为 Promise<string>——包括错误——循环永远不必处理异常。',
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
      body: '循环是核心思路：调用模型，执行它要求的操作，重复。唯一的退出条件是模型停止请求工具。调用了哪个工具、返回了什么——这些细节都在循环内部处理。',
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
      body: '用 read-eval-print loop 包装 Agent，让你可以从 stdin 发送任务。history 数组跨轮次持久化，Agent 可以引用之前交互中发生的事情。',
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
