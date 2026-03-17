/*
 * Lesson 1.4 — Followup
 *
 * Followup lets you continue after the agent finishes, with shared history.
 * New: promptFollowUp() resumes the outer loop; all turns share the same message
 *      history so the agent remembers the full conversation.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { createInterface } from 'node:readline'

import Anthropic from '@anthropic-ai/sdk'
import { execa } from 'execa'

const client = new Anthropic({
  ...(process.env.ANTHROPIC_BASE_URL
    ? { baseURL: process.env.ANTHROPIC_BASE_URL }
    : {}),
})
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()

// ── Steering Queue (same as 3.2.1) ────────────────────────────────────────────

function createSteeringQueue() {
  const queue: string[] = []
  let stdinClosed = false
  const rl = createInterface({ input: process.stdin, terminal: false })
  rl.on('line', line => { if (line.trim()) queue.push(line.trim()) })
  rl.on('close', () => { stdinClosed = true })
  return {
    drain(): Anthropic.MessageParam[] {
      return queue.splice(0).map(text => ({ role: 'user' as const, content: text }))
    },
    isClosed(): boolean { return stdinClosed },
    close() { rl.close() },
  }
}

// ── Follow-Up Prompt ──────────────────────────────────────────────────────────

// Prompt after each agent turn. Returns the follow-up message, or [] to stop.
// Returns [] immediately when stdin is already closed (non-interactive / piped input).
async function promptFollowUp(stdinClosed: boolean): Promise<Anthropic.MessageParam[]> {
  if (stdinClosed || process.stdin.destroyed || process.stdin.readableEnded) return []
  process.stdout.write('\n[done] follow-up? (q to quit) >> ')
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const done = (text?: string) => {
      rl.removeAllListeners()
      rl.close()
      resolve(text && text !== 'q' ? [{ role: 'user' as const, content: text }] : [])
    }
    rl.once('line', line => done(line.trim()))
    rl.once('close', () => done())
  })
}

// ── Tools ─────────────────────────────────────────────────────────────────────

function safePath(p: string): string {
  const abs = resolve(WORKDIR, p)
  if (!abs.startsWith(WORKDIR)) throw new Error(`Path escapes workspace: ${p}`)
  return abs
}

async function runBash(command: string): Promise<string> {
  try {
    const { stdout, stderr } = await execa(command, { shell: true, cwd: WORKDIR, timeout: 120_000 })
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
  } catch (e) {
    return `Error: ${(e as Error).message}`
  }
}

async function runRead(path: string, limit?: number): Promise<string> {
  try {
    const lines = (await readFile(safePath(path), 'utf-8')).split('\n')
    const truncated = limit && limit < lines.length
      ? [...lines.slice(0, limit), `... (${lines.length - limit} more lines)`]
      : lines
    return truncated.join('\n').slice(0, 50_000)
  } catch (e) {
    return `Error: ${(e as Error).message}`
  }
}

async function runWrite(path: string, content: string): Promise<string> {
  try {
    const abs = safePath(path)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, content)
    return `Wrote ${content.length} bytes to ${path}`
  } catch (e) {
    return `Error: ${(e as Error).message}`
  }
}

async function runEdit(path: string, oldText: string, newText: string): Promise<string> {
  try {
    const abs = safePath(path)
    const src = await readFile(abs, 'utf-8')
    if (!src.includes(oldText)) return `Error: text not found in ${path}`
    await writeFile(abs, src.replace(oldText, newText))
    return `Edited ${path}`
  } catch (e) {
    return `Error: ${(e as Error).message}`
  }
}

const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:       ({ command })                  => runBash(command as string),
  read_file:  ({ path, limit })              => runRead(path as string, limit as number | undefined),
  write_file: ({ path, content })            => runWrite(path as string, content as string),
  edit_file:  ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
}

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
  {
    name: 'read_file',
    description: 'Read a file.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        limit: { type: 'integer' },
      },
      required: ['path'],
    },
  },
  {
    name: 'write_file',
    description: 'Write a file.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        content: { type: 'string' },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'edit_file',
    description: 'Replace exact text in a file.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        old_text: { type: 'string' },
        new_text: { type: 'string' },
      },
      required: ['path', 'old_text', 'new_text'],
    },
  },
]

const SYSTEM = `You are a coding agent at ${WORKDIR}. Use tools to complete tasks.
After finishing, you may receive follow-up requests — treat them as continuations of the same session.`

// ── Agent Loop ────────────────────────────────────────────────────────────────

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  const steering = createSteeringQueue()
  // Allow one event-loop tick so the readline 'close' event fires if stdin is already EOF
  await new Promise(r => setImmediate(r))
  let pending = steering.drain()

  // Outer loop: restarts when the user provides a follow-up after the agent stops.
  // All turns share the same `messages` array — the agent remembers the full conversation.
  while (true) {
    let hasToolCalls = true

    while (hasToolCalls || pending.length > 0) {
      for (const msg of pending) {
        process.stdout.write(`\x1b[35m[steering]\x1b[0m ${msg.content}\n`)
        messages.push(msg)
      }
      pending = []

      const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
      messages.push({ role: 'assistant', content: response.content })

      if (response.stop_reason !== 'tool_use') { hasToolCalls = false; continue }

      const results: Anthropic.ToolResultBlockParam[] = []
      for (const block of response.content) {
        if (block.type === 'tool_use') {
          const handler = HANDLERS[block.name]
          const output = handler
            ? await handler(block.input as Record<string, unknown>)
            : `Unknown tool: ${block.name}`
          process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
          results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
        }
      }
      messages.push({ role: 'user', content: results })
      pending = steering.drain()
    }

    // Print final response for this turn
    const last = messages.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }

    // Ask for follow-up. Empty response or 'q' exits the outer loop.
    const followUps = await promptFollowUp(steering.isClosed())
    if (!followUps.length) break

    // Inject follow-up and let the outer loop restart the inner loop
    for (const msg of followUps) messages.push(msg)
    pending = steering.drain()
  }

  steering.close()
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────

// Collect all stdin data first (handles both interactive and piped input),
// then start agentLoop. This avoids the conflict between the outer read
// and the readline interface created inside createSteeringQueue.
async function bootstrap() {
  const history: Anthropic.MessageParam[] = []
  process.stdout.write('1.4 >> ')
  const firstLine = await new Promise<string>(res => {
    let buf = ''
    process.stdin.once('data', chunk => { buf += chunk.toString() })
    process.stdin.once('end', () => res(buf.trim()))
    process.stdin.resume()
    setTimeout(() => {
      if (buf) res(buf.split('\n')[0].trim())
    }, 50)
  })
  if (firstLine && firstLine !== 'q') {
    history.push({ role: 'user', content: firstLine })
    await agentLoop(history)
  }
}

bootstrap()
