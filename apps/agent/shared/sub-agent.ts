/*
 * shared/sub-agent.ts
 *
 * Child agent that runs a full tool loop in a fresh context.
 * Only the final text summary returns to the parent — the sub-agent's
 * full conversation history is discarded.
 * Introduced in lesson 2.2.
 */

import Anthropic from '@anthropic-ai/sdk'

import { client, MODEL } from './llm.js'
import { BASE_TOOLS, BASE_API_TOOLS } from './tools.js'
import type { ToolDef } from './types.js'

const WORKDIR = process.cwd()

export async function spawnSubAgent(prompt: string, description?: string): Promise<string> {
  process.stdout.write(`\x1b[35m[sub-agent]\x1b[0m spawning: ${description ?? prompt.slice(0, 80)}\n`)
  const subMessages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]
  const subSystem = `You are a subagent at ${WORKDIR}. Complete the given task and summarize your findings concisely.`

  for (let i = 0; i < 30; i++) {
    const response = await client.messages.create({
      model: MODEL,
      system: subSystem,
      messages: subMessages,
      tools: BASE_API_TOOLS,
      max_tokens: 8000,
    })
    subMessages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') break

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const tool = BASE_TOOLS.find(t => t.name === block.name)
        const output = tool
          ? await tool.run(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    subMessages.push({ role: 'user', content: results })
  }

  const lastContent = subMessages.at(-1)!.content
  if (Array.isArray(lastContent)) {
    return lastContent.filter(b => b.type === 'text').map(b => (b as Anthropic.TextBlock).text).join('') || '(no summary)'
  }
  return String(lastContent)
}

export const taskTool: ToolDef = {
  name: 'task',
  description: 'Spawn a subagent with a fresh context. It shares the filesystem but not this conversation. Returns only its final summary.',
  input_schema: {
    type: 'object',
    properties: {
      prompt: { type: 'string', description: 'Full instructions for the subagent' },
      description: { type: 'string', description: 'Short label shown in logs' },
    },
    required: ['prompt'],
  },
  run: ({ prompt, description }) => spawnSubAgent(prompt as string, description as string | undefined),
}
