import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Parallel Tool Execution',
  subtitle: 'Run multiple tools in one turn concurrently',
  keyInsight: 'Use Promise.allSettled so tools run in parallel — partial failures do not abort others',
  description:
    'When the LLM returns multiple tool_use blocks in one response, execute them in parallel with Promise.allSettled. Each tool runs concurrently; a failed tool returns an error string without blocking the rest.',
  problem:
    'Serial tool execution wastes time when tools are independent. The model returns multiple tool_use blocks in one response — three read_file calls, for example. A for-await loop runs them one after another; total time is the sum of each. When tools do not depend on each other, running them in parallel cuts latency. And when one fails, the rest should still deliver their results.',
  sections: [
    {
      title: 'Promise.allSettled vs Promise.all',
      list: [
        'Promise.all: one rejection aborts the whole batch; you lose all results.',
        'Promise.allSettled: each outcome is fulfilled or rejected; you get every result and can pass errors to the LLM.',
      ],
      body: 'Why Promise.allSettled over Promise.all? With parallel tools, one failure (e.g., file not found) should not discard successful results from the others. allSettled returns every outcome; you map rejections to error strings and pass them to the LLM so it can decide how to recover.',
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
      body: 'The response content can mix text and tool_use blocks. Filter to tool_use only — those are the ones we execute. The type guard narrows the type so TypeScript knows each block has name, id, and input.',
      code: {
        lang: 'typescript',
        snippet: `const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')`,
      },
    },
    {
      title: 'Dispatch in parallel',
      body: 'The key: no await inside the map. Each tool.run() returns a promise; all start immediately. Promise.allSettled waits for every one to settle. Serial would await each in a loop; parallel fires all at once and waits once.',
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
      body: 'Design choice: treat errors as content, not exceptions. Each settled outcome maps to a tool_result — fulfilled values go through, rejected reasons become error strings. The LLM sees the error in context and can retry, skip, or adapt. No silent drops.',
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
