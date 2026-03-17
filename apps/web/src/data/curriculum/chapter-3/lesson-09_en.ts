import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Compaction',
  subtitle: 'Run long tasks without hitting context limits',
  keyInsight: 'Context will fill up — three-layer compression enables indefinite sessions',
  description: 'A three-layer pipeline silently trims old output, summarizes when context grows too large, and gives the agent a tool to compact on its own terms.',
  problem: 'Every tool call adds messages to the history. After hundreds of calls, the context window fills and the model either errors or starts ignoring early context. A single read_file on a 1000-line file costs ~4000 tokens. You cannot run long tasks without a compression strategy.',
  sections: [
    {
      title: 'Three layers',
      list: [
        'Layer 1 — microCompact: silently replaces old tool results with [compacted: ...] placeholders every turn. Never removes messages, never calls the LLM.',
        'Layer 2 — autoCompact: when estimated token count crosses a threshold, asks the LLM for a summary, replaces the whole history with two messages (summary + ack). Saves the full transcript to .transcripts/ first.',
        'Layer 3 — compact tool: the agent itself can trigger compaction when it senses the context is getting large.',
      ],
    },
    {
      title: 'Safe sequence for autoCompact',
      code: {
        lang: 'typescript',
        snippet: `// 1. Save full transcript to disk
await writeFile(join(transcriptsDir, \`transcript_\${ts}.jsonl\`), ...)
// 2. Ask LLM to summarize
const summary = await client.messages.create({ messages: [summarizePrompt] })
// 3. Replace history with two messages
messages.splice(0, messages.length,
  { role: 'user',      content: \`<context-summary>\${summary}</context-summary>\` },
  { role: 'assistant', content: 'Understood. Continuing from summary.' },
)`,
      },
    },
    {
      callout: {
        type: 'warning',
        text: 'Compaction trades detail for length. The summary captures what happened, but not every raw tool output. The full transcript is in .transcripts/ if you need it.',
      },
    },
  ],
  whatChanged: {
    from: '1.2 Tools (baseline)',
    rows: [
      { component: 'Tools', before: '4', after: '11 (all prior + compact)' },
      { component: 'Context mgmt', before: 'none', after: 'three-layer compression' },
      { component: 'microCompact', before: 'none', after: 'old results → placeholders' },
      { component: 'autoCompact', before: 'none', after: 'token threshold trigger + transcript save' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 9',
    prompts: [
      'Read every TypeScript file in the src/ directory one by one',
      'Keep reading files until compression triggers automatically',
      'Use the compact tool to manually compress the conversation',
    ],
  },
  implementationSteps: [
    {
      title: 'Micro-compaction: silent per-turn trimming',
      body: 'Old tool results rarely matter as much as recent ones. Replacing the content of all but the last few with a short placeholder keeps the message count stable without ever removing a message — the API always sees a valid conversation.',
      code: {
        lang: 'typescript',
        snippet: `const KEEP_RECENT = 3  // always preserve the last 3 tool results in full

function microCompact(messages: Anthropic.MessageParam[]): void {
  const toolResultIndices: number[] = []
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i]
    if (msg.role !== 'user' || !Array.isArray(msg.content)) continue
    for (const block of msg.content) {
      if ((block as Anthropic.ToolResultBlockParam).type === 'tool_result') {
        toolResultIndices.push(i)
      }
    }
  }
  const toTruncate = toolResultIndices.slice(0, -KEEP_RECENT)  // everything except the newest KEEP_RECENT
  for (const idx of toTruncate) {
    const msg = messages[idx]
    if (!Array.isArray(msg.content)) continue
    msg.content = (msg.content as Anthropic.ToolResultBlockParam[]).map(block => {
      if (block.type !== 'tool_result') return block
      const content = Array.isArray(block.content) ? block.content[0] : block.content
      const text = typeof content === 'string' ? content : (content as Anthropic.TextBlockParam)?.text ?? ''
      if (text.startsWith('[compacted]')) return block  // already compacted — skip
      return { ...block, content: \`[compacted: \${text.slice(0, 60).replace(/\\n/g, ' ')}...]\` }
      // replaces content in-place — message structure stays valid for the API
    })
  }
}`,
      },
    },
    {
      title: 'Auto-compaction: full context replacement',
      body: 'When the estimated token count exceeds a threshold, a full compaction saves the transcript to disk, asks the model to summarize what happened, and replaces the entire history with two messages: the summary and an acknowledgement.',
      code: {
        lang: 'typescript',
        snippet: `const THRESHOLD = 50_000

function roughTokens(messages: Anthropic.MessageParam[]): number {
  return JSON.stringify(messages).length / 4
}

async function autoCompact(messages: Anthropic.MessageParam[]): Promise<Anthropic.MessageParam[]> {
  const ts = Date.now()
  const transcriptDir = join(WORKDIR, '.transcripts')
  await mkdir(transcriptDir, { recursive: true })
  await writeFile(
    join(transcriptDir, \`transcript_\${ts}.jsonl\`),
    messages.map(m => JSON.stringify(m)).join('\\n'),
  )

  const summaryResponse = await client.messages.create({
    model: MODEL, max_tokens: 2000,
    messages: [{ role: 'user', content: \`Summarize this agent conversation. Keep: completed work, current state, key decisions, pending tasks.\\n\\n\${JSON.stringify(messages)}\` }],
  })

  const summary = summaryResponse.content.find(b => b.type === 'text')?.text ?? '(no summary)'
  return [
    { role: 'user', content: \`<context-summary>\\n\${summary}\\n</context-summary>\` },
    { role: 'assistant', content: 'Understood. Continuing from summary.' },
  ]
}`,
      },
    },
    {
      title: 'Agent-triggered compaction',
      body: 'Sometimes the agent knows better than the threshold when the context is getting crowded. A compact tool gives it the ability to trigger autoCompact on its own terms, without waiting for the automatic trigger.',
      code: {
        lang: 'typescript',
        snippet: `{ name: 'compact', description: 'Compact the conversation history to free up context space. Use when context is getting large.', input_schema: { type: 'object', properties: {} } },

// In agentLoop, after collecting results:
if (triggerCompact) {
  const compressed = await autoCompact(messages)
  messages.splice(0, messages.length, ...compressed)
}`,
      },
    },
    {
      title: 'Three layers in sequence',
      body: 'Each layer runs at a different point in the loop: microCompact fires every iteration, the token check fires before each LLM call, and the manual compact fires only when the agent explicitly requests it. Together they handle the full range of context pressure.',
      code: {
        lang: 'typescript',
        snippet: `async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    // Layer 1: silent per-turn truncation of old tool results
    microCompact(messages)

    // Layer 2: automatic full compaction when context is too large
    if (roughTokens(messages) > THRESHOLD) {
      const compressed = await autoCompact(messages)
      messages.splice(0, messages.length, ...compressed)
    }

    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: API_TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

    // ... execute tools, detect compact trigger ...

    // Layer 3: agent-triggered manual compaction
    if (triggerCompact) {
      const compressed = await autoCompact(messages)
      messages.splice(0, messages.length, ...compressed)
    }
  }
}`,
      },
    },
  ],
}
