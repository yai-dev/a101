import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '上下文压缩',
  subtitle: '执行长任务而不触及上下文上限',
  keyInsight: '上下文必然会填满——三层压缩使无限期会话成为可能',
  description: '三层管道：静默截断旧输出、超限时 LLM 摘要压缩、以及给 Agent 的手动触发工具。',
  problem: '每次工具调用都向历史记录添加消息。经过数百次调用后，上下文窗口填满，模型要么报错，要么开始忽略早期上下文。仅仅读取一个 1000 行的文件就会消耗约 4000 个 Token。没有压缩策略就无法运行长任务。',
  sections: [
    {
      title: '三层结构',
      list: [
        '第一层 — microCompact：每轮静默地将旧工具结果替换为 [compacted: ...] 占位符。从不删除消息，从不调用 LLM。',
        '第二层 — autoCompact：当估计的 Token 数超过阈值时，请求 LLM 进行摘要，用两条消息（摘要 + 确认）替换整个历史。事先将完整转录保存到 .transcripts/。',
        '第三层 — compact 工具：当 Agent 感觉上下文变大时，可以自己触发压缩。',
      ],
    },
    {
      title: 'autoCompact 的安全流程',
      code: {
        lang: 'typescript',
        snippet: `// 1. 将完整转录保存到磁盘
await writeFile(join(transcriptsDir, \`transcript_\${ts}.jsonl\`), ...)
// 2. 请求 LLM 进行摘要
const summary = await client.messages.create({ messages: [摘要提示] })
// 3. 用两条消息替换历史记录
messages.splice(0, messages.length,
  { role: 'user',      content: \`<context-summary>\${summary}</context-summary>\` },
  { role: 'assistant', content: 'Understood. Continuing from summary.' },
)`,
      },
    },
    {
      callout: {
        type: 'warning',
        text: '压缩以细节换取长度。摘要记录了发生了什么，但不包含每个原始工具输出。如果需要完整记录，它在 .transcripts/ 中。',
      },
    },
  ],
  whatChanged: {
    from: '1.2 工具系统（基准）',
    rows: [
      { component: '工具数量', before: '4', after: '11（含全部前课工具 + compact）' },
      { component: '上下文管理', before: '无', after: '三层压缩' },
      { component: 'microCompact', before: '无', after: '旧结果 → 占位符' },
      { component: 'autoCompact', before: '无', after: 'Token 阈值触发 + 转录保存' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 9',
    prompts: [
      '逐个读取 src/ 目录下的每个 TypeScript 文件',
      '持续读取文件直到自动压缩触发',
      '使用 compact 工具手动压缩对话',
    ],
  },
  implementationSteps: [
    {
      title: '微压缩：每轮静默裁剪',
      body: '旧工具结果通常不如近期的重要。将最新几条之外的内容替换为简短占位符，保持消息数量稳定，而无需删除任何消息——API 始终看到有效的对话结构。',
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
      title: '自动压缩：全量上下文替换',
      body: '当估算 token 数超过阈值时，自动压缩将完整记录保存到磁盘，请求模型总结发生了什么，然后用两条消息替换整个历史：摘要和确认。',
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
      title: 'Agent 主动触发压缩',
      body: '有时 Agent 比阈值更清楚上下文何时变得拥挤。compact 工具让它能按自己的判断触发 autoCompact，而不必等待自动触发器。',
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
      title: '三层顺序执行',
      body: '每层在循环的不同时机运行：microCompact 每次迭代触发，token 检查在每次 LLM 调用前触发，手动 compact 仅在 Agent 明确请求时触发。三者共同应对不同程度的上下文压力。',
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
