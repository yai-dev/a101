/*
 * Lesson 2.2 — Sub-Agent Delegation
 *
 * The parent agent can delegate work to a child agent with a fresh context.
 * New: spawnSubAgent() runs a full agent loop in isolation; only its final summary returns.
 */

import Anthropic from '@anthropic-ai/sdk'
import { execa } from 'execa'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()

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
  } catch (e) { return `Error: ${(e as Error).message}` }
}

async function runRead(path: string, limit?: number): Promise<string> {
  try {
    const lines = (await readFile(safePath(path), 'utf-8')).split('\n')
    const truncated = limit && limit < lines.length
      ? [...lines.slice(0, limit), `... (${lines.length - limit} more lines)`]
      : lines
    return truncated.join('\n').slice(0, 50_000)
  } catch (e) { return `Error: ${(e as Error).message}` }
}

async function runWrite(path: string, content: string): Promise<string> {
  try {
    const abs = safePath(path)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, content)
    return `Wrote ${content.length} bytes to ${path}`
  } catch (e) { return `Error: ${(e as Error).message}` }
}

async function runEdit(path: string, oldText: string, newText: string): Promise<string> {
  try {
    const abs = safePath(path)
    const src = await readFile(abs, 'utf-8')
    if (!src.includes(oldText)) return `Error: text not found in ${path}`
    await writeFile(abs, src.replace(oldText, newText))
    return `Edited ${path}`
  } catch (e) { return `Error: ${(e as Error).message}` }
}

const BASE_TOOLS: Anthropic.Tool[] = [
  { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
  { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
  { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
]

const BASE_HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:       ({ command })                  => runBash(command as string),
  read_file:  ({ path, limit })              => runRead(path as string, limit as number | undefined),
  write_file: ({ path, content })            => runWrite(path as string, content as string),
  edit_file:  ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
}

// ── Sub-Agent ─────────────────────────────────────────────────────────────────

// Child agent runs in a fresh context with no task tool — prevents recursion.
// It shares the filesystem but not the parent's conversation history.
async function spawnSubAgent(prompt: string, description?: string): Promise<string> {
  process.stdout.write(`\x1b[35m[sub-agent]\x1b[0m spawning: ${description ?? prompt.slice(0, 80)}\n`)
  const subMessages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]
  const subSystem = `You are a subagent at ${WORKDIR}. Complete the given task and summarize your findings concisely.`

  for (let i = 0; i < 30; i++) {
    const response = await client.messages.create({
      model: MODEL, system: subSystem, messages: subMessages,
      tools: BASE_TOOLS, max_tokens: 8000,
    })
    subMessages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') break

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const handler = BASE_HANDLERS[block.name]
        const output = handler
          ? await handler(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    subMessages.push({ role: 'user', content: results })
  }

  // Only the final text summary returns to the parent — the sub-agent's full context is discarded
  const lastContent = subMessages.at(-1)!.content
  if (Array.isArray(lastContent)) {
    return lastContent.filter(b => b.type === 'text').map(b => (b as Anthropic.TextBlock).text).join('') || '(no summary)'
  }
  return String(lastContent)
}

// ── Parent Agent ──────────────────────────────────────────────────────────────

const PARENT_TOOLS: Anthropic.Tool[] = [
  ...BASE_TOOLS,
  {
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
  },
]

const PARENT_HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  ...BASE_HANDLERS,
  task: ({ prompt, description }) => spawnSubAgent(prompt as string, description as string | undefined),
}

const SYSTEM = `You are a lead coding agent at ${WORKDIR}.
Use the task tool to delegate focused sub-tasks to subagents.
Use bash, read_file, write_file, edit_file for your own work.`

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: PARENT_TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const handler = PARENT_HANDLERS[block.name]
        const output = handler
          ? await handler(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        if (block.name !== 'task') {
          process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        }
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })
  }
}

const history: Anthropic.MessageParam[] = []
process.stdout.write('2.2 >> ')
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history)
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
  }
  process.stdout.write('\n2.2 >> ')
}
