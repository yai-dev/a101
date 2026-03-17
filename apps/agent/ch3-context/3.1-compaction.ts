/*
 * Lesson 3.1 — Compaction
 *
 * Three-layer pipeline that lets the agent run indefinitely without hitting context limits.
 * New: microCompact (silent per-turn truncation), autoCompact (LLM summarization + transcript
 *      save on threshold), manual compact tool (agent-triggered).
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { execa } from 'execa'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()

const THRESHOLD  = 50_000  // rough character count ÷ 4 ≈ tokens
const KEEP_RECENT = 3       // micro_compact keeps the last N tool_results intact

// ── Layer 1: Micro-Compact ────────────────────────────────────────────────────

// Replace old tool_result content with a short placeholder.
// Runs silently every turn before the LLM call — never removes messages, only truncates.
function microCompact(messages: Anthropic.MessageParam[]): void {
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

  // Keep only the most recent KEEP_RECENT tool_result messages intact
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

// ── Layer 2: Auto-Compact ─────────────────────────────────────────────────────

function roughTokens(messages: Anthropic.MessageParam[]): number {
  return JSON.stringify(messages).length / 4
}

// Save full transcript to disk, then ask the LLM for a summary.
// Returns a two-message replacement: [summary_as_user, assistant_ack].
async function autoCompact(messages: Anthropic.MessageParam[]): Promise<Anthropic.MessageParam[]> {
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

const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:       ({ command })                  => runBash(command as string),
  read_file:  ({ path, limit })              => runRead(path as string, limit as number | undefined),
  write_file: ({ path, content })            => runWrite(path as string, content as string),
  edit_file:  ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
  compact:    ()                             => Promise.resolve('Compaction triggered.'),
}

const TOOLS: Anthropic.Tool[] = [
  { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
  { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
  { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
  { name: 'compact', description: 'Compact the conversation history to free up context space. Use when context is getting large.', input_schema: { type: 'object', properties: {} } },
]

const SYSTEM = `You are a coding agent at ${WORKDIR}. Use tools to complete tasks.
If you notice your context getting very long, use the compact tool proactively.`

// ── Agent Loop ────────────────────────────────────────────────────────────────

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    // Layer 1: silent per-turn truncation of old tool results
    microCompact(messages)

    // Layer 2: automatic full compaction when context is too large
    if (roughTokens(messages) > THRESHOLD) {
      const compressed = await autoCompact(messages)
      messages.splice(0, messages.length, ...compressed)
    }

    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

    const results: Anthropic.ToolResultBlockParam[] = []
    let triggerCompact = false

    for (const block of response.content) {
      if (block.type === 'tool_use') {
        if (block.name === 'compact') triggerCompact = true
        const handler = HANDLERS[block.name]
        const output = handler
          ? await handler(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })

    // Layer 3: agent-triggered manual compaction
    if (triggerCompact) {
      const compressed = await autoCompact(messages)
      messages.splice(0, messages.length, ...compressed)
    }
  }
}

const history: Anthropic.MessageParam[] = []
process.stdout.write('3.1 >> ')
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history)
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
  }
  process.stdout.write('\n3.1 >> ')
}
