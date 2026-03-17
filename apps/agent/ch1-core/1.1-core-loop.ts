/*
 * Lesson 1.1 — Agent Core Loop
 *
 * The entire secret of an agent: keep calling the LLM until it stops asking for tools.
 * New: the simplest possible agent — one tool (bash), one loop, no abstraction.
 */

import Anthropic from '@anthropic-ai/sdk'
import { execa } from 'execa'

const client = new Anthropic({
  ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}),
})
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const SYSTEM = `You are a coding agent at ${process.cwd()}. Use bash to complete tasks. Act, don't explain.`

const TOOLS: Anthropic.Tool[] = [
  {
    name: 'bash',
    description: 'Run a shell command.',
    input_schema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
      },
      required: ['command'],
    },
  },
]

async function runBash(command: string): Promise<string> {
  try {
    const { stdout, stderr } = await execa(command, { shell: true, timeout: 120_000 })
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
  } catch (e) {
    return `Error: ${(e as Error).message}`
  }
}

// The entire secret of an agent in one loop:
// while the model wants to call tools, execute them and feed results back
async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    const response = await client.messages.create({
      model: MODEL,
      system: SYSTEM,
      messages,
      tools: TOOLS,
      max_tokens: 8000,
    })
    messages.push({ role: 'assistant', content: response.content })

    if (response.stop_reason !== 'tool_use') return

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const output = await runBash((block.input as { command: string }).command)
        process.stdout.write(`\x1b[33m$ ${(block.input as { command: string }).command}\x1b[0m\n${output.slice(0, 300)}\n`)
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })
  }
}

async function bootstrap() {
  const history: Anthropic.MessageParam[] = []
  process.stdout.write('1.1 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) {
        if ('text' in b) process.stdout.write(b.text + '\n')
      }
    }
    process.stdout.write('\n1.1 >> ')
  }
}

bootstrap()
