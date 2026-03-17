import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '工具并行执行',
  subtitle: '同一轮中并发运行多个工具',
  keyInsight: '用 Promise.allSettled 并行执行工具——部分失败不会影响其他结果',
  description:
    '当 LLM 在一次响应中返回多个 tool_use 块时，用 Promise.allSettled 并行执行。每个工具并发运行；失败的工具返回错误字符串，不会阻塞其余工具。',
  problem:
    '工具相互独立时，串行执行是浪费时间。模型在一次响应中返回多个 tool_use 块——例如三个 read_file 调用。for-await 循环会依次执行；总耗时是各工具之和。当工具互不依赖时，并行执行可降低延迟。且当其中一个失败时，其余结果仍应保留。',
  sections: [
    {
      title: 'Promise.allSettled 与 Promise.all',
      list: [
        'Promise.all：任一拒绝会导致整批失败；所有结果都会丢失。',
        'Promise.allSettled：每个结果要么 fulfilled 要么 rejected；你能拿到全部结果，并将错误传给 LLM。',
      ],
      body: '为何用 Promise.allSettled 而非 Promise.all？并行工具中，一个失败（如文件不存在）不应丢弃其他成功结果。allSettled 返回每个结果；将 rejection 映射为错误字符串传给 LLM，由它决定如何恢复。',
    },
    {
      title: '并行工具分发',
      code: {
        lang: 'typescript',
        snippet: `const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
const settled = await Promise.allSettled(
  toolBlocks.map(block => {
    const tool = TOOLS.find(t => t.name === block.name)
    return tool ? tool.run(block.input as Record<string, unknown>) : Promise.resolve(\`Unknown tool: \${block.name}\`)
  })
)
const results = settled.map((outcome, i) => ({
  type: 'tool_result' as const,
  tool_use_id: toolBlocks[i].id,
  content: outcome.status === 'fulfilled' ? outcome.value : \`Error: \${(outcome.reason as Error).message}\`
}))`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: '鼓励模型在一轮中调用多个独立工具。在 system prompt 中加入：「当需要读取多个文件或执行多个独立命令时，在一轮中调用它们以并行运行。」',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 12',
    prompts: [
      '在一轮中读取 package.json、README.md 和 tsconfig.json 并总结项目',
      '同时检查三个不同源文件的内容',
      '并行执行 apps/、packages/ 和根目录的 ls',
    ],
  },
  implementationSteps: [
    {
      title: '过滤 tool_use 块',
      body: '响应 content 可能混合文本和 tool_use 块。只过滤出 tool_use——那些才是要执行的。类型守卫收窄类型，使 TypeScript 知道每个块都有 name、id 和 input。',
      code: {
        lang: 'typescript',
        snippet: `const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')`,
      },
    },
    {
      title: '并行分发',
      body: '关键：map 内部不加 await。每个 tool.run() 返回 promise；全部立即启动。Promise.allSettled 等待每一个 settle。串行是在循环里逐个 await；并行是一次性启动、一次等待。',
      code: {
        lang: 'typescript',
        snippet: `const settled = await Promise.allSettled(
  toolBlocks.map(block => {
    const tool = TOOLS.find(t => t.name === block.name)
    return tool ? tool.run(block.input as Record<string, unknown>) : Promise.resolve(\`Unknown tool: \${block.name}\`)
  })
)`,
      },
    },
    {
      title: '将结果映射为 tool_result',
      body: '设计取舍：把错误当内容处理，而非异常。每个 settled 结果映射为 tool_result——fulfilled 的值原样通过，rejected 的 reason 转为错误字符串。LLM 在上下文中看到错误，可重试、跳过或调整。不静默丢弃。',
      code: {
        lang: 'typescript',
        snippet: `const results = settled.map((outcome, i) => ({
  type: 'tool_result' as const,
  tool_use_id: toolBlocks[i].id,
  content: outcome.status === 'fulfilled' ? outcome.value : \`Error: \${(outcome.reason as Error).message}\`
}))`,
      },
    },
  ],
}
