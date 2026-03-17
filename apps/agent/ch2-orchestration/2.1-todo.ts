/*
 * Lesson 2.1 — ToDo System
 *
 * Gives the agent a tool to track its own progress as a structured list.
 * New: createAgenda() factory, staleTurns counter, Drift Guard reminder injection.
 */

import Anthropic from '@anthropic-ai/sdk'
import { execa } from 'execa'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()

// ── Agenda ────────────────────────────────────────────────────────────────────

const STATUS = { Pending: 'pending', Active: 'in_progress', Done: 'completed' } as const
type AgendaStatus = typeof STATUS[keyof typeof STATUS]
interface AgendaItem { id: string; text: string; status: AgendaStatus }

function createAgenda() {
  let items: AgendaItem[] = []

  function sync(next: AgendaItem[]): string {
    if (next.length > 20) throw new Error('Max 20 items')
    // Only one item can be active at a time — prevents the agent from
    // claiming multiple tasks and losing focus
    if (next.filter(i => i.status === STATUS.Active).length > 1)
      throw new Error('Only one item can be active at a time')
    for (const item of next) {
      if (!item.id || !item.text || !Object.values(STATUS).includes(item.status))
        throw new Error(`Invalid item: ${JSON.stringify(item)}`)
    }
    items = next
    return format()
  }

  function format(): string {
    if (!items.length) return 'No items.'
    const ICON: Record<AgendaStatus, string> = { pending: '[ ]', in_progress: '[>]', completed: '[x]' }
    const lines = items.map(i => `${ICON[i.status]} #${i.id}: ${i.text}`)
    const done = items.filter(i => i.status === STATUS.Done).length
    return [...lines, `\n(${done}/${items.length} done)`].join('\n')
  }

  return { sync, format }
}

const agenda = createAgenda()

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
  todo: ({ items }) => {
    try {
      return Promise.resolve(agenda.sync(items as AgendaItem[]))
    } catch (e) {
      return Promise.resolve(`Error: ${(e as Error).message}`)
    }
  },
}

const SYSTEM = `You are a coding agent at ${WORKDIR}.
Use the todo tool to track your progress at the start of each task and whenever your plan changes.
Use bash, read_file, write_file, edit_file to complete tasks.`

const TOOLS: Anthropic.Tool[] = [
  { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
  { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
  { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
  {
    name: 'todo',
    description: 'Replace your entire todo list with a new set of items. Call this at the start of every task.',
    input_schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          description: 'Full list of todo items',
        },
      },
      required: ['items'],
    },
  },
]

// ── Agent Loop ────────────────────────────────────────────────────────────────

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  let staleTurns = 0

  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

    const results: Anthropic.ToolResultBlockParam[] = []
    let usedAgenda = false

    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const handler = HANDLERS[block.name]
        const output = handler
          ? await handler(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        if (block.name === 'todo') {
          process.stdout.write(`\x1b[36m[agenda]\x1b[0m\n${output}\n`)
          usedAgenda = true
        } else {
          process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        }
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }

    staleTurns = usedAgenda ? 0 : staleTurns + 1
    // Drift Guard: if the agent hasn't touched its agenda in 3 turns,
    // inject a reminder before tool results so it re-anchors to the plan
    if (staleTurns >= 3) {
      results.unshift({ type: 'tool_result', tool_use_id: 'drift-guard', content: '<reminder>Update your todos.</reminder>' })
      staleTurns = 0
    }
    messages.push({ role: 'user', content: results })
  }
}

const history: Anthropic.MessageParam[] = []
process.stdout.write('2.1 >> ')
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history)
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
  }
  process.stdout.write('\n2.1 >> ')
}
