/*
 * Lesson 2.4 — JSON File-based Task System
 *
 * Tasks persist across agent restarts as individual JSON files in .tasks/.
 * New: TaskStore with dependency graph (blockedBy/blocks); completing a task
 *      automatically unblocks dependents.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { execa } from 'execa'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()

// ── TaskStore ─────────────────────────────────────────────────────────────────

const TASK_STATUS = { Pending: 'pending', Active: 'in_progress', Done: 'completed' } as const
type TaskStatus = typeof TASK_STATUS[keyof typeof TASK_STATUS]

interface Task {
  id: number
  subject: string
  description: string
  status: TaskStatus
  blockedBy: number[]
  blocks: number[]
  owner: string
}

class TaskStore {
  constructor(private dir: string) {}

  private filePath(id: number): string {
    return join(this.dir, `task_${id}.json`)
  }

  private async read(id: number): Promise<Task> {
    const raw = await readFile(this.filePath(id), 'utf-8')
    return JSON.parse(raw) as Task
  }

  private async write(task: Task): Promise<string> {
    await mkdir(this.dir, { recursive: true })
    await writeFile(this.filePath(task.id), JSON.stringify(task, null, 2))
    return JSON.stringify(task, null, 2)
  }

  async create(subject: string, description = ''): Promise<string> {
    let id = 1
    try {
      const entries = await readdir(this.dir)
      const ids = entries
        .map(f => parseInt(f.replace('task_', '').replace('.json', '')))
        .filter(n => !isNaN(n))
      if (ids.length) id = Math.max(...ids) + 1
    } catch { /* dir doesn't exist yet */ }
    const task: Task = { id, subject, description, status: TASK_STATUS.Pending, blockedBy: [], blocks: [], owner: '' }
    return this.write(task)
  }

  async get(id: number): Promise<string> {
    try {
      return JSON.stringify(await this.read(id), null, 2)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  async update(id: number, status?: TaskStatus, owner?: string, addBlockedBy?: number[], addBlocks?: number[]): Promise<string> {
    try {
      const task = await this.read(id)
      if (status) {
        task.status = status
        // When a task completes, remove it from every other task's blockedBy list
        if (status === TASK_STATUS.Done) await this.unblock(id)
      }
      if (owner !== undefined) task.owner = owner
      if (addBlockedBy?.length) {
        task.blockedBy = [...new Set([...task.blockedBy, ...addBlockedBy])]
      }
      if (addBlocks?.length) {
        task.blocks = [...new Set([...task.blocks, ...addBlocks])]
        // Bidirectional: also add this task to each dependent's blockedBy list
        for (const depId of addBlocks) {
          try {
            const dep = await this.read(depId)
            dep.blockedBy = [...new Set([...dep.blockedBy, id])]
            await this.write(dep)
          } catch { /* ignore missing dependents */ }
        }
      }
      return this.write(task)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  private async unblock(completedId: number): Promise<void> {
    try {
      const entries = await readdir(this.dir)
      for (const entry of entries) {
        if (!entry.endsWith('.json')) continue
        try {
          const task = JSON.parse(await readFile(join(this.dir, entry), 'utf-8')) as Task
          if (task.blockedBy.includes(completedId)) {
            task.blockedBy = task.blockedBy.filter(id => id !== completedId)
            await writeFile(join(this.dir, entry), JSON.stringify(task, null, 2))
          }
        } catch { /* skip */ }
      }
    } catch { /* dir doesn't exist */ }
  }

  async list(): Promise<string> {
    try {
      const entries = await readdir(this.dir)
      const tasks: Task[] = []
      for (const entry of entries) {
        if (!entry.endsWith('.json')) continue
        try {
          tasks.push(JSON.parse(await readFile(join(this.dir, entry), 'utf-8')) as Task)
        } catch { /* skip */ }
      }
      tasks.sort((a, b) => a.id - b.id)
      if (!tasks.length) return 'No tasks.'
      const ICON: Record<TaskStatus, string> = { pending: '[ ]', in_progress: '[>]', completed: '[x]' }
      return tasks.map(t => {
        const blocked = t.blockedBy.length ? ` (blocked by: ${t.blockedBy.join(', ')})` : ''
        return `${ICON[t.status]} #${t.id}: ${t.subject}${blocked}`
      }).join('\n')
    } catch { return 'No tasks.' }
  }
}

const store = new TaskStore(join(WORKDIR, '.tasks'))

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
  bash:          ({ command })                  => runBash(command as string),
  read_file:     ({ path, limit })              => runRead(path as string, limit as number | undefined),
  write_file:    ({ path, content })            => runWrite(path as string, content as string),
  edit_file:     ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
  task_create:   ({ subject, description })     => store.create(subject as string, description as string | undefined),
  task_get:      ({ id })                       => store.get(id as number),
  task_list:     ()                             => store.list(),
  task_update:   ({ id, status, owner, add_blocked_by, add_blocks }) =>
    store.update(id as number, status as TaskStatus | undefined, owner as string | undefined, add_blocked_by as number[] | undefined, add_blocks as number[] | undefined),
}

const TOOLS: Anthropic.Tool[] = [
  { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
  { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
  { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
  { name: 'task_create', description: 'Create a new task.', input_schema: { type: 'object', properties: { subject: { type: 'string' }, description: { type: 'string' } }, required: ['subject'] } },
  { name: 'task_get', description: 'Get a task by ID.', input_schema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } },
  { name: 'task_list', description: 'List all tasks with their status.', input_schema: { type: 'object', properties: {} } },
  {
    name: 'task_update',
    description: 'Update a task status, owner, or dependencies.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        status: { type: 'string', description: 'pending | in_progress | completed' },
        owner: { type: 'string' },
        add_blocked_by: { type: 'array', description: 'Task IDs this task is blocked by' },
        add_blocks: { type: 'array', description: 'Task IDs this task blocks' },
      },
      required: ['id'],
    },
  },
]

const SYSTEM = `You are a project agent at ${WORKDIR}.
Use task_create to define work items, task_update to track progress, task_list to review status.
Use bash, read_file, write_file, edit_file to do the actual work.`

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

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
  }
}

const history: Anthropic.MessageParam[] = []
process.stdout.write('2.4 >> ')
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history)
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
  }
  process.stdout.write('\n2.4 >> ')
}
