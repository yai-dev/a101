/*
 * shared/llm.ts
 *
 * Thin wrapper around the Anthropic SDK.
 * chat() makes one API call and returns a typed LLMAction — either a tool call or final text.
 */

import Anthropic from '@anthropic-ai/sdk'
import type { ToolDef, Message, LLMAction } from './types.js'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })

export const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'

export async function chat(
  messages: Message[],
  tools: ToolDef[] = [],
  system?: string,
): Promise<LLMAction> {
  // Strip the run function before sending to the API — it's a local implementation detail
  const apiTools = tools.map(({ run: _, ...schema }) => schema)

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    messages,
    ...(system ? { system } : {}),
    ...(apiTools.length ? { tools: apiTools } : {}),
  })

  if (response.stop_reason === 'tool_use') {
    const block = response.content.find(b => b.type === 'tool_use')!
    return { type: 'tool', id: block.id, name: block.name, input: block.input as Record<string, unknown> }
  }

  const textBlock = response.content.find(b => b.type === 'text')
  return { type: 'final', text: textBlock ? textBlock.text : '' }
}
