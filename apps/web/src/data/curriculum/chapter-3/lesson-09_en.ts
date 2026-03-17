import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Compaction',
  subtitle: 'Run long tasks without hitting context limits',
  keyInsight: 'Context will fill up — three-layer compression enables indefinite sessions',
  description: 'A three-layer pipeline silently trims old output, summarizes when context grows too large, and gives the agent a tool to compact on its own terms.',
  problem: 'The context window has a fixed limit. Each tool call, file read, and assistant reply adds tokens. A 1000-line file alone costs ~4000 tokens. When the window fills, the model errors or silently drops early context. Long-running agents will hit this ceiling — what then?',
  sections: [
    {
      title: 'Three layers',
      list: [
        'Layer 1 — microCompact: silently replaces old tool results with [compacted: ...] placeholders every turn. Never removes messages, never calls the LLM.',
        'Layer 2 — autoCompact: when estimated token count crosses a threshold, asks the LLM for a summary, replaces the whole history with two messages (summary + ack). Saves the full transcript to .transcripts/ first.',
        'Layer 3 — compact tool: the agent itself can trigger compaction when it senses the context is getting large.',
      ],
      body: 'Why three layers instead of one? Each addresses a different pressure point: microCompact handles steady accumulation without LLM cost; autoCompact handles hard overflows; the compact tool lets the agent act before the threshold when it knows context is bloated.',
    },
    {
      title: 'Safe sequence for autoCompact',
      body: 'Order matters: save first (so nothing is lost), then summarize, then replace. Never replace before saving — a crash mid-summary would lose the entire history.',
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
      body: 'Design trade-off: we keep every message (so the API sees a valid turn-taking structure) but truncate the content of older tool results. Recent results stay full; older ones become placeholders. No LLM call, no disk I/O — pure in-place replacement. The model still knows something happened, just not the full output.',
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
      body: 'When microCompact is not enough — token count crosses a hard threshold — we replace the whole history. Trade-off: we lose raw detail but gain a clean slate. Saving to .transcripts/ first ensures we never lose the full record. The summary becomes the new "earlier context" the model sees.',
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
      body: 'Why let the agent trigger compaction? The threshold is a heuristic — the model may sense bloat before we hit it, or want to compact after a logical phase (e.g., "I finished analyzing, now I will plan"). Giving it a compact tool puts control where the reasoning happens.',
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
      body: 'The layers run at different moments by design: microCompact every turn (cheap, always-on), autoCompact before each LLM call when over threshold (expensive, rare), compact tool only when the agent asks (agent-driven). Together they cover steady drip, sudden overflow, and proactive cleanup.',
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
