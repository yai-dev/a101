import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '工具并行执行',
  subtitle: '同一轮中并发运行多个工具',
  keyInsight: '用 Promise.allSettled 并行执行工具——部分失败不会影响其他结果',
  description:
    '当 LLM 在一次响应中返回多个 tool_use 块时，用 Promise.allSettled 并行执行。每个工具并发运行；失败的工具返回错误字符串，不会阻塞其余工具。',
  problem:
    '默认的 for-await 循环串行执行工具。如果模型请求三个 read_file 调用，它们会依次执行。总耗时 = 各工具耗时之和。对于相互独立的工具，并行执行可降低延迟，且部分失败不应丢弃已成功的结果。',
  sections: [
    {
      title: 'Promise.allSettled 与 Promise.all',
      list: [
        'Promise.all：任一拒绝会导致整批失败；所有结果都会丢失。',
        'Promise.allSettled：每个结果要么 fulfilled 要么 rejected；你能拿到全部结果，并将错误传给 LLM。',
      ],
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
  whatChanged: {
    from: '4.1 后台任务',
    rows: [
      { component: '工具分发', before: '串行（for-await）', after: '并行（Promise.allSettled）' },
      { component: '失败处理', before: '首个错误中断循环', after: '每个工具结果都返回；错误作为 content' },
    ],
  },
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
      body: '从响应 content 中只提取 tool_use 块。类型守卫确保 TypeScript 知道每个块都有 name、id 和 input。',
      code: {
        lang: 'typescript',
        snippet: `const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')`,
      },
    },
    {
      title: '并行分发',
      body: '将每个块映射到其 handler 调用。内部不加 await——所有 promise 立即启动。Promise.allSettled 等待每一个 settle（fulfill 或 reject）。',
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
      body: '每个 settled 结果要么是 { status: "fulfilled", value }，要么是 { status: "rejected", reason }。转换为 tool_result 格式；错误变成 content 字符串，让 LLM 决定如何恢复。',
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
