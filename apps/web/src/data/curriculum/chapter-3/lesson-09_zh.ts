import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '上下文压缩',
  subtitle: '执行长任务而不触及上下文上限',
  keyInsight: '上下文必然会填满——三层压缩使无限期会话成为可能',
  description: '三层管道：静默截断旧输出、超限时 LLM 摘要压缩、以及给 Agent 的手动触发工具。',
  problem: '上下文窗口有固定上限。每次工具调用、文件读取、助手回复都在增加 token。单是 1000 行文件就约 4000 token。窗口填满后，模型报错或悄然丢弃早期上下文。长时运行的 Agent 必然触及天花板——怎么办？',
  sections: [
    {
      title: '三层结构',
      list: [
        '第一层 — microCompact：每轮静默地将旧工具结果替换为 [compacted: ...] 占位符。从不删除消息，从不调用 LLM。',
        '第二层 — autoCompact：当估计的 Token 数超过阈值时，请求 LLM 进行摘要，用两条消息（摘要 + 确认）替换整个历史。事先将完整转录保存到 .transcripts/。',
        '第三层 — compact 工具：当 Agent 感觉上下文变大时，可以自己触发压缩。',
      ],
      body: '为什么是三层而不是一层？每层应对不同的压力：microCompact 处理持续累积，无需 LLM 调用；autoCompact 处理硬性溢出；compact 工具让 Agent 在感知到上下文膨胀时主动出手，不必等到阈值。',
    },
    {
      title: 'autoCompact 的安全流程',
      body: '顺序至关重要：先保存（确保不丢数据），再摘要，最后替换。绝不能在保存前替换——摘要中途崩溃会丢失整段历史。',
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
      body: '设计取舍：保留每条消息（API 仍看到合法的轮次结构），但截断旧工具结果的内容。近期结果保留完整，更早的变为占位符。不调用 LLM、不写磁盘——纯原地替换。模型仍知道「发生过什么」，只是看不到完整输出。',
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
      body: '当 microCompact 不足以应对——token 数突破硬阈值——我们替换整段历史。取舍：失去原始细节，换来干净起点。先保存到 .transcripts/ 确保完整记录永不丢失。摘要成为模型眼中的早前上下文。',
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
      body: '为何让 Agent 触发压缩？阈值只是启发式——模型可能在触及阈值前就感知到膨胀，或在某个逻辑阶段后主动压缩（如「分析完成，接下来规划」）。给它 compact 工具，就是把控制权交给推理发生的地方。',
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
      body: '各层在不同时刻运行是有意为之：microCompact 每轮执行（廉价、常驻），autoCompact 在每次 LLM 调用前、超阈值时执行（昂贵、偶发），compact 工具仅在 Agent 主动请求时执行（由 Agent 驱动）。三者覆盖持续滴漏、突然溢出和主动清理。',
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
