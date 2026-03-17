/*
 * Lesson 5.4 — Worktree & Task Isolation
 *
 * Tasks are the control plane; git worktrees are the execution plane.
 * New: Sandbox manages git worktrees; AuditLog records lifecycle events;
 *      TaskStore links tasks to worktrees via taskId binding.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir, readdir, appendFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { execa } from 'execa'
import { existsSync } from 'node:fs'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()
const WORKTREES_DIR = join(WORKDIR, '.worktrees')
const TASKS_DIR = join(WORKDIR, '.tasks')
const INDEX_FILE = join(WORKTREES_DIR, 'index.json')
const EVENTS_FILE = join(WORKTREES_DIR, 'events.jsonl')

// ── Types ─────────────────────────────────────────────────────────────────────

const TASK_STATUS = { Pending: 'pending', Active: 'in_progress', Done: 'completed' } as const
type TaskStatus = typeof TASK_STATUS[keyof typeof TASK_STATUS]

interface Task {
  id: number; subject: string; description: string
  status: TaskStatus; blockedBy: number[]; blocks: number[]; owner: string
  worktree?: string
}

interface WtEntry {
  name: string; path: string; branch: string
  status: 'active' | 'kept' | 'removed'; taskId?: number; createdAt: number
}

// ── AuditLog ──────────────────────────────────────────────────────────────────

// Append-only event log — provides observable history of worktree lifecycle
class AuditLog {
  async record(event: string, task?: Partial<Task>, worktree?: Partial<WtEntry>, error?: string): Promise<void> {
    await mkdir(WORKTREES_DIR, { recursive: true })
    const entry = { event, ts: new Date().toISOString(), task, worktree, error }
    await appendFile(EVENTS_FILE, JSON.stringify(entry) + '\n')
  }

  async recent(limit = 20): Promise<string> {
    if (!existsSync(EVENTS_FILE)) return '(no events)'
    try {
      const lines = (await readFile(EVENTS_FILE, 'utf-8')).trim().split('\n').filter(Boolean)
      return lines.slice(-limit).join('\n') || '(no events)'
    } catch { return '(no events)' }
  }
}

const auditLog = new AuditLog()

// ── TaskStore ─────────────────────────────────────────────────────────────────

class TaskStore {
  async read(id: number): Promise<Task> {
    return JSON.parse(await readFile(join(TASKS_DIR, `task_${id}.json`), 'utf-8')) as Task
  }

  async write(task: Task): Promise<void> {
    await mkdir(TASKS_DIR, { recursive: true })
    await writeFile(join(TASKS_DIR, `task_${task.id}.json`), JSON.stringify(task, null, 2))
  }

  async create(subject: string, description = ''): Promise<Task> {
    let id = 1
    if (existsSync(TASKS_DIR)) {
      const entries = await readdir(TASKS_DIR)
      const ids = entries.map(f => parseInt(f.replace('task_', '').replace('.json', ''))).filter(n => !isNaN(n))
      if (ids.length) id = Math.max(...ids) + 1
    }
    const task: Task = { id, subject, description, status: TASK_STATUS.Pending, blockedBy: [], blocks: [], owner: '' }
    await this.write(task)
    return task
  }

  async update(id: number, status?: TaskStatus, worktree?: string): Promise<Task> {
    const task = await this.read(id)
    if (status) task.status = status
    if (worktree !== undefined) task.worktree = worktree
    await this.write(task)
    return task
  }

  async list(): Promise<Task[]> {
    if (!existsSync(TASKS_DIR)) return []
    const entries = await readdir(TASKS_DIR)
    const tasks: Task[] = []
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue
      try { tasks.push(JSON.parse(await readFile(join(TASKS_DIR, entry), 'utf-8')) as Task) } catch { /* skip */ }
    }
    return tasks.sort((a, b) => a.id - b.id)
  }
}

const store = new TaskStore()

// ── Sandbox ───────────────────────────────────────────────────────────────────

class Sandbox {
  private async readIndex(): Promise<Record<string, WtEntry>> {
    if (!existsSync(INDEX_FILE)) return {}
    try { return JSON.parse(await readFile(INDEX_FILE, 'utf-8')) as Record<string, WtEntry> } catch { return {} }
  }

  private async writeIndex(index: Record<string, WtEntry>): Promise<void> {
    await mkdir(WORKTREES_DIR, { recursive: true })
    await writeFile(INDEX_FILE, JSON.stringify(index, null, 2))
  }

  async create(name: string, taskId?: number, baseRef = 'HEAD'): Promise<string> {
    if (!/^[\w-]+$/.test(name)) return 'Error: name must contain only letters, numbers, hyphens, underscores'
    const wtPath = join(WORKTREES_DIR, name)
    const branch = `wt/${name}`

    try {
      await execa('git', ['worktree', 'add', '-b', branch, wtPath, baseRef], { cwd: WORKDIR })
    } catch (e) {
      return `Error creating worktree: ${(e as Error).message}`
    }

    const entry: WtEntry = { name, path: wtPath, branch, status: 'active', taskId, createdAt: Date.now() }
    const index = await this.readIndex()
    index[name] = entry
    await this.writeIndex(index)

    if (taskId !== undefined) {
      try { await store.update(taskId, undefined, name) } catch { /* task may not exist */ }
    }

    await auditLog.record('worktree.created', taskId ? { id: taskId } : undefined, entry)
    return `Worktree '${name}' created at ${wtPath} (branch: ${branch})${taskId ? `, linked to task #${taskId}` : ''}`
  }

  async run(name: string, command: string): Promise<string> {
    const index = await this.readIndex()
    const wt = index[name]
    if (!wt) return `Error: no worktree named '${name}'`
    if (wt.status === 'removed') return `Error: worktree '${name}' has been removed`
    try {
      const { stdout, stderr } = await execa(command, { shell: true, cwd: wt.path, timeout: 120_000 })
      return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  async drop(name: string, force = false, closeTask = false): Promise<string> {
    const index = await this.readIndex()
    const wt = index[name]
    if (!wt) return `Error: no worktree named '${name}'`

    const args = ['worktree', 'remove', ...(force ? ['--force'] : []), wt.path]
    try {
      await execa('git', args, { cwd: WORKDIR })
    } catch (e) {
      return `Error removing worktree: ${(e as Error).message}`
    }

    if (closeTask && wt.taskId !== undefined) {
      try { await store.update(wt.taskId, TASK_STATUS.Done) } catch { /* ignore */ }
    }

    wt.status = 'removed'
    await this.writeIndex(index)
    await auditLog.record('worktree.dropped', wt.taskId ? { id: wt.taskId } : undefined, wt)
    return `Worktree '${name}' removed${closeTask && wt.taskId ? ` and task #${wt.taskId} closed` : ''}`
  }

  async keep(name: string): Promise<string> {
    const index = await this.readIndex()
    const wt = index[name]
    if (!wt) return `Error: no worktree named '${name}'`
    wt.status = 'kept'
    await this.writeIndex(index)
    await auditLog.record('worktree.kept', undefined, wt)
    return `Worktree '${name}' marked as kept`
  }

  async list(): Promise<string> {
    const index = await this.readIndex()
    const entries = Object.values(index).filter(e => e.status !== 'removed')
    if (!entries.length) return 'No active worktrees.'
    return entries.map(e => `[${e.status}] ${e.name} → ${e.branch}${e.taskId ? ` (task #${e.taskId})` : ''}`).join('\n')
  }
}

const sandbox = new Sandbox()

// ── Tools ─────────────────────────────────────────────────────────────────────

async function runBash(command: string, cwd = WORKDIR): Promise<string> {
  try {
    const abs = resolve(cwd)
    if (!abs.startsWith(WORKDIR)) return 'Error: working directory escapes workspace'
    const { stdout, stderr } = await execa(command, { shell: true, cwd: abs, timeout: 120_000 })
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
  } catch (e) { return `Error: ${(e as Error).message}` }
}

const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:              ({ command })                           => runBash(command as string),
  task_create:       async ({ subject, description }) => {
    const task = await store.create(subject as string, description as string | undefined)
    return `Task #${task.id} created: ${task.subject}`
  },
  task_list:         async () => {
    const tasks = await store.list()
    if (!tasks.length) return 'No tasks.'
    const ICON: Record<TaskStatus, string> = { pending: '[ ]', in_progress: '[>]', completed: '[x]' }
    return tasks.map(t => `${ICON[t.status]} #${t.id}: ${t.subject}${t.worktree ? ` [wt:${t.worktree}]` : ''}`).join('\n')
  },
  task_update:       ({ id, status }) => store.update(id as number, status as TaskStatus | undefined).then(t => JSON.stringify(t)),
  worktree_create:   ({ name, task_id, base_ref }) => sandbox.create(name as string, task_id as number | undefined, base_ref as string | undefined),
  worktree_run:      ({ name, command })           => sandbox.run(name as string, command as string),
  worktree_drop:     ({ name, force, close_task }) => sandbox.drop(name as string, force as boolean | undefined, close_task as boolean | undefined),
  worktree_keep:     ({ name })                    => sandbox.keep(name as string),
  worktree_list:     ()                            => sandbox.list(),
  worktree_events:   ({ limit })                   => auditLog.recent(limit as number | undefined),
}

const TOOLS: Anthropic.Tool[] = [
  { name: 'bash', description: 'Run a shell command in the main workspace.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'task_create', description: 'Create a task.', input_schema: { type: 'object', properties: { subject: { type: 'string' }, description: { type: 'string' } }, required: ['subject'] } },
  { name: 'task_list', description: 'List all tasks.', input_schema: { type: 'object', properties: {} } },
  { name: 'task_update', description: 'Update task status.', input_schema: { type: 'object', properties: { id: { type: 'integer' }, status: { type: 'string' } }, required: ['id'] } },
  { name: 'worktree_create', description: 'Create a git worktree, optionally linked to a task.', input_schema: { type: 'object', properties: { name: { type: 'string' }, task_id: { type: 'integer' }, base_ref: { type: 'string' } }, required: ['name'] } },
  { name: 'worktree_run', description: 'Run a command inside a worktree directory.', input_schema: { type: 'object', properties: { name: { type: 'string' }, command: { type: 'string' } }, required: ['name', 'command'] } },
  { name: 'worktree_drop', description: 'Remove a worktree. Set close_task:true to also complete the linked task.', input_schema: { type: 'object', properties: { name: { type: 'string' }, force: { type: 'boolean' }, close_task: { type: 'boolean' } }, required: ['name'] } },
  { name: 'worktree_keep', description: 'Mark a worktree as kept (preserved, not active).', input_schema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } },
  { name: 'worktree_list', description: 'List all active worktrees.', input_schema: { type: 'object', properties: {} } },
  { name: 'worktree_events', description: 'Show recent lifecycle events from the audit log.', input_schema: { type: 'object', properties: { limit: { type: 'integer' } } } },
]

const SYSTEM = `You are a coding agent at ${WORKDIR} with git worktree support.
Use worktree_create to create isolated branches for tasks, worktree_run to execute work inside them,
worktree_drop with close_task:true to finish up. Use worktree_events to audit what happened.`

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
process.stdout.write('5.4 >> ')
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history)
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
  }
  process.stdout.write('\n5.4 >> ')
}
