import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Parallel Tool Execution',
  subtitle: 'Run multiple tools in one turn concurrently',
  keyInsight: 'Use Promise.allSettled so tools run in parallel — partial failures do not abort others',
  description:
    'When the LLM returns multiple tool_use blocks in one response, execute them in parallel with Promise.allSettled. Each tool runs concurrently; a failed tool returns an error string without blocking the rest.',
  problem:
    'The default for-await loop runs tools sequentially. If the model requests three read_file calls, they execute one after another. Total time = sum of each. With independent tools, parallel execution cuts latency and partial failures should not discard successful results.',
  sections: [
    {
      title: 'Promise.allSettled vs Promise.all',
      list: [
        'Promise.all: one rejection aborts the whole batch; you lose all results.',
        'Promise.allSettled: each outcome is fulfilled or rejected; you get every result and can pass errors to the LLM.',
      ],
    },
    {
      title: 'Parallel tool dispatch',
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
        text: 'Encourage the model to call multiple independent tools in one turn. Add to the system prompt: "When you need to read multiple files or run several independent commands, call them in one turn so they run in parallel."',
      },
    },
  ],
  whatChanged: {
    from: '4.1 Background Tasks',
    rows: [
      { component: 'Tool dispatch', before: 'sequential (for-await)', after: 'parallel (Promise.allSettled)' },
      { component: 'Failure handling', before: 'first error stops loop', after: 'each tool result returned; errors as content' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 12',
    prompts: [
      'Read package.json, README.md, and tsconfig.json in one turn and summarize the project',
      'Check the contents of three different source files at once',
      'Run ls in apps/, packages/, and the root directory in parallel',
    ],
  },
  implementationSteps: [
    {
      title: 'Filter tool_use blocks',
      body: 'Extract only tool_use blocks from the response content. The type guard ensures TypeScript knows each block has name, id, and input.',
      code: {
        lang: 'typescript',
        snippet: `const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')`,
      },
    },
    {
      title: 'Dispatch in parallel',
      body: 'Map each block to its handler call. No await inside — all promises start immediately. Promise.allSettled waits for every one to settle (fulfill or reject).',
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
      title: 'Map outcomes to tool_result',
      body: 'Each settled outcome is either { status: "fulfilled", value } or { status: "rejected", reason }. Convert to tool_result format; errors become content strings so the LLM can decide how to recover.',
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
