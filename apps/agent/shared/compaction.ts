/*
 * shared/compaction.ts
 *
 * Three-layer pipeline that lets the agent run indefinitely without hitting context limits.
 *   Layer 1 — microCompact: silent per-turn truncation of old tool results
 *   Layer 2 — autoCompact: LLM summarization + transcript save when threshold exceeded
 *   Layer 3 — manual compact tool: agent-triggered compaction
 * Introduced in lesson 3.1.
 */

import { writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import Anthropic from '@anthropic-ai/sdk'

import { client, MODEL } from './llm.js'
import type { ToolDef } from './types.js'

export const THRESHOLD = 50_000
export const KEEP_RECENT = 3

export function microCompact(messages: Anthropic.MessageParam[]): void {
  const toolResultIndices: number[] = []

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i]
    if (msg.role !== 'user') continue
    if (!Array.isArray(msg.content)) continue
    for (const block of msg.content) {
      if ((block as Anthropic.ToolResultBlockParam).type === 'tool_result') {
        toolResultIndices.push(i)
      }
    }
  }

  const toTruncate = toolResultIndices.slice(0, -KEEP_RECENT)
  for (const idx of toTruncate) {
    const msg = messages[idx]
    if (!Array.isArray(msg.content)) continue
    msg.content = (msg.content as Anthropic.ToolResultBlockParam[]).map(block => {
      if (block.type !== 'tool_result') return block
      const content = Array.isArray(block.content) ? block.content[0] : block.content
      const text = typeof content === 'string' ? content : (content as Anthropic.TextBlockParam)?.text ?? ''
      if (text.startsWith('[compacted]')) return block
      return { ...block, content: `[compacted: ${text.slice(0, 60).replace(/\n/g, ' ')}...]` }
    })
  }
}

export function roughTokens(messages: Anthropic.MessageParam[]): number {
  return JSON.stringify(messages).length / 4
}

export async function autoCompact(messages: Anthropic.MessageParam[]): Promise<Anthropic.MessageParam[]> {
  const WORKDIR = process.cwd()
  const ts = Date.now()
  const transcriptDir = join(WORKDIR, '.transcripts')
  await mkdir(transcriptDir, { recursive: true })
  await writeFile(
    join(transcriptDir, `transcript_${ts}.jsonl`),
    messages.map(m => JSON.stringify(m)).join('\n'),
  )

  const summaryResponse = await client.messages.create({
    model: MODEL,
    max_tokens: 2000,
    messages: [
      {
        role: 'user',
        content: `Summarize this agent conversation. Keep: completed work, current state, key decisions, pending tasks.\n\n${JSON.stringify(messages)}`,
      },
    ],
  })

  const summary = summaryResponse.content.find(b => b.type === 'text')?.text ?? '(no summary)'
  process.stdout.write(`\x1b[36m[compact] transcript saved, summary: ${summary.slice(0, 100)}...\x1b[0m\n`)

  return [
    { role: 'user', content: `<context-summary>\n${summary}\n</context-summary>` },
    { role: 'assistant', content: 'Understood. Continuing from summary.' },
  ]
}

export function createCompactTool(): ToolDef {
  return {
    name: 'compact',
    description: 'Compact the conversation history to free up context space. Use when context is getting large.',
    input_schema: {
      type: 'object',
      properties: {},
    },
    run: () => Promise.resolve('Compaction triggered.'),
  }
}
