/*
 * Lesson 5.3 — Autonomous Agents
 *
 * Teammates operate in two phases: WORK (normal agent loop) and IDLE (polling).
 * New: findAvailableTasks() + acquireTask() for self-directed task claiming;
 *      identityBlock() re-injects agent identity after context compaction.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir, readdir, appendFile, rename } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { execa } from 'execa'
import { existsSync } from 'node:fs'

const POLL_INTERVAL = 5_000    // ms between idle polls
const IDLE_TIMEOUT  = 60_000   // ms before autonomous agent self-terminates

// ── Task types (shared with 2.4) ──────────────────────────────────────────────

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

// ── Mailbox (same as 5.1) ────────────────────────────────────────────────────

interface AgentMsg { from: string; to: string; type: string; content: string; ts: number }

class Mailbox {
  constructor(private inboxDir: string) {}
  private inboxPath(name: string) { return join(this.inboxDir, `${name}.jsonl`) }

  async deliver(from: string, to: string, content: string, type = 'message'): Promise<string> {
    const msg: AgentMsg = { from, to, type, content, ts: Date.now() }
    await mkdir(this.inboxDir, { recursive: true })
    await appendFile(this.inboxPath(to), JSON.stringify(msg) + '\n')
    return `Message delivered to ${to}`
  }

  async drain(name: string): Promise<AgentMsg[]> {
    const path = this.inboxPath(name)
    if (!existsSync(path)) return []
    try {
      const raw = await readFile(path, 'utf-8')
      await writeFile(path, '')
      return raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line) as AgentMsg)
    } catch { return [] }
  }
}

// ── Task scanning & claiming ──────────────────────────────────────────────────

// Find tasks with no owner and no unresolved blockers
async function findAvailableTasks(tasksDir: string): Promise<Task[]> {
  if (!existsSync(tasksDir)) return []
  try {
    const entries = await readdir(tasksDir)
    const tasks: Task[] = []
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue
      try {
        const task = JSON.parse(await readFile(join(tasksDir, entry), 'utf-8')) as Task
        if (task.status === TASK_STATUS.Pending && !task.owner && task.blockedBy.length === 0) {
          tasks.push(task)
        }
      } catch { /* skip */ }
    }
    return tasks.sort((a, b) => a.id - b.id)
  } catch { return [] }
}

// Claim a task by renaming it to a temp file, updating, then writing back (advisory lock)
async function acquireTask(tasksDir: string, taskId: number, owner: string): Promise<boolean> {
  const path = join(tasksDir, `task_${taskId}.json`)
  const temp = join(tasksDir, `task_${taskId}.lock`)
  try {
    await rename(path, temp)
    const task = JSON.parse(await readFile(temp, 'utf-8')) as Task
    if (task.owner) {
      await rename(temp, path)  // already claimed by someone else
      return false
    }
    task.owner = owner
    task.status = TASK_STATUS.Active
    await writeFile(temp, JSON.stringify(task, null, 2))
    await rename(temp, path)
    return true
  } catch { return false }
}

// Identity block re-injected after compaction so the model remembers who it is
function identityBlock(name: string, role: string, team: string): Anthropic.MessageParam {
  return {
    role: 'user',
    content: `<identity>You are '${name}', role: ${role}, team: ${team}. Continue your work.</identity>`,
  }
}

// ── Worker thread (autonomous teammate) ──────────────────────────────────────

if (!isMainThread) {
  const { name, role, prompt, inboxDir, tasksDir, workdir } = workerData as {
    name: string; role: string; prompt: string
    inboxDir: string; tasksDir: string; workdir: string
  }

  const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
  const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
  const mailbox = new Mailbox(inboxDir)

  async function runBash(command: string): Promise<string> {
    try {
      const { stdout, stderr } = await execa(command, { shell: true, cwd: workdir, timeout: 120_000 })
      return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  async function updateTask(id: number, status: TaskStatus): Promise<string> {
    const path = join(tasksDir, `task_${id}.json`)
    try {
      const task = JSON.parse(await readFile(path, 'utf-8')) as Task
      task.status = status
      await writeFile(path, JSON.stringify(task, null, 2))
      return `Task ${id} updated to ${status}`
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
    bash:          ({ command })       => runBash(command as string),
    send_message:  ({ to, content })   => mailbox.deliver(name, to as string, content as string),
    read_inbox:    ()                  => mailbox.drain(name).then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
    complete_task: ({ id })            => updateTask(id as number, TASK_STATUS.Done),
    idle:          ()                  => Promise.resolve('Entering idle phase.'),
  }

  const TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'send_message', description: 'Send a message to another agent.', input_schema: { type: 'object', properties: { to: { type: 'string' }, content: { type: 'string' } }, required: ['to', 'content'] } },
    { name: 'read_inbox', description: 'Read and clear your inbox.', input_schema: { type: 'object', properties: {} } },
    { name: 'complete_task', description: 'Mark a task as completed.', input_schema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } },
    { name: 'idle', description: 'Signal that you have finished your current work and are ready for new tasks.', input_schema: { type: 'object', properties: {} } },
  ]

  const SYSTEM = `You are '${name}', a ${role} agent on a team.
When you finish your assigned task, use the idle tool to enter standby mode.
Check read_inbox regularly for new instructions.`

  // Two-phase loop: WORK → IDLE → WORK (or shutdown on timeout)
  async function runAutonomous(): Promise<void> {
    let messages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]

    while (true) {
      // ── WORK PHASE ──────────────────────────────────────────────────────────
      let wentIdle = false
      for (let i = 0; i < 50; i++) {
        const inbox = await mailbox.drain(name)
        for (const msg of inbox) {
          messages.push({ role: 'user', content: `Message from ${msg.from}: ${msg.content}` })
        }

        const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
        messages.push({ role: 'assistant', content: response.content })

        if (response.stop_reason !== 'tool_use') break

        const results: Anthropic.ToolResultBlockParam[] = []
        for (const block of response.content) {
          if (block.type === 'tool_use') {
            if (block.name === 'idle') { wentIdle = true }
            const handler = HANDLERS[block.name]
            const output = handler
              ? await handler(block.input as Record<string, unknown>)
              : `Unknown tool: ${block.name}`
            results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
          }
        }
        messages.push({ role: 'user', content: results })
        if (wentIdle) break
      }

      // ── IDLE PHASE ──────────────────────────────────────────────────────────
      let resumed = false
      const deadline = Date.now() + IDLE_TIMEOUT
      while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, POLL_INTERVAL))

        const inbox = await mailbox.drain(name)
        if (inbox.length) {
          // Re-inject identity after potential compaction, then inject inbox
          messages = [identityBlock(name, role, 'team')]
          for (const msg of inbox) {
            messages.push({ role: 'user', content: `Message from ${msg.from}: ${msg.content}` })
          }
          messages.push({ role: 'assistant', content: 'Resuming from idle.' })
          resumed = true
          break
        }

        const available = await findAvailableTasks(tasksDir)
        if (available.length) {
          const task = available[0]
          const claimed = await acquireTask(tasksDir, task.id, name)
          if (claimed) {
            messages = [identityBlock(name, role, 'team')]
            messages.push({ role: 'user', content: `New task claimed: #${task.id} — ${task.subject}\n${task.description}` })
            messages.push({ role: 'assistant', content: 'Starting work on the task.' })
            resumed = true
            break
          }
        }
      }

      if (!resumed) break  // idle timeout — self-terminate
    }

    parentPort!.postMessage({ type: 'done', name })
  }

  await runAutonomous()
}

// ── Main thread (lead) ────────────────────────────────────────────────────────

if (isMainThread) {
  const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
  const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
  const WORKDIR = process.cwd()
  const INBOX_DIR = join(WORKDIR, '.team', 'inbox')
  const TASKS_DIR = join(WORKDIR, '.tasks')
  const TEAM_CONFIG = join(WORKDIR, '.team', 'config.json')

  const mailbox = new Mailbox(INBOX_DIR)

  async function runBash(command: string): Promise<string> {
    try {
      const { stdout, stderr } = await execa(command, { shell: true, cwd: WORKDIR, timeout: 120_000 })
      return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  async function runRead(path: string, limit?: number): Promise<string> {
    try {
      const abs = resolve(WORKDIR, path)
      const lines = (await readFile(abs, 'utf-8')).split('\n')
      const truncated = limit && limit < lines.length
        ? [...lines.slice(0, limit), `... (${lines.length - limit} more lines)`]
        : lines
      return truncated.join('\n').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  async function createTask(subject: string, description = ''): Promise<string> {
    await mkdir(TASKS_DIR, { recursive: true })
    let id = 1
    try {
      const entries = await readdir(TASKS_DIR)
      const ids = entries.map(f => parseInt(f.replace('task_', '').replace('.json', ''))).filter(n => !isNaN(n))
      if (ids.length) id = Math.max(...ids) + 1
    } catch { /* dir doesn't exist yet */ }
    const task: Task = { id, subject, description, status: TASK_STATUS.Pending, blockedBy: [], blocks: [], owner: '' }
    await writeFile(join(TASKS_DIR, `task_${id}.json`), JSON.stringify(task, null, 2))
    return `Task #${id} created: ${subject}`
  }

  async function hireAutonomous(name: string, role: string, prompt: string): Promise<string> {
    await mkdir(dirname(TEAM_CONFIG), { recursive: true })
    let config: Record<string, { role: string; status: string }> = {}
    try { config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) } catch { /* first time */ }
    config[name] = { role, status: 'active' }
    await writeFile(TEAM_CONFIG, JSON.stringify(config, null, 2))
    new Worker(new URL(import.meta.url), {
      workerData: { name, role, prompt, inboxDir: INBOX_DIR, tasksDir: TASKS_DIR, workdir: WORKDIR },
    })
    return `Hired autonomous teammate '${name}' (${role})`
  }

  const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
    bash:              ({ command })                  => runBash(command as string),
    read_file:         ({ path, limit })              => runRead(path as string, limit as number | undefined),
    task_create:       ({ subject, description })     => createTask(subject as string, description as string | undefined),
    task_list:         ()                             => findAvailableTasks(TASKS_DIR).then(tasks => tasks.map(t => `#${t.id}: ${t.subject} (${t.status})`).join('\n') || 'No available tasks.'),
    hire_autonomous:   ({ name, role, prompt })       => hireAutonomous(name as string, role as string, prompt as string),
    send_message:      ({ to, content })              => mailbox.deliver('lead', to as string, content as string),
    read_inbox:        ()                             => mailbox.drain('lead').then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
  }

  const TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
    { name: 'task_create', description: 'Create a task for autonomous agents to pick up.', input_schema: { type: 'object', properties: { subject: { type: 'string' }, description: { type: 'string' } }, required: ['subject'] } },
    { name: 'task_list', description: 'List all available (unclaimed) tasks.', input_schema: { type: 'object', properties: {} } },
    { name: 'hire_autonomous', description: 'Hire an autonomous agent that self-manages its workload.', input_schema: { type: 'object', properties: { name: { type: 'string' }, role: { type: 'string' }, prompt: { type: 'string' } }, required: ['name', 'role', 'prompt'] } },
    { name: 'send_message', description: 'Send a message to a teammate.', input_schema: { type: 'object', properties: { to: { type: 'string' }, content: { type: 'string' } }, required: ['to', 'content'] } },
    { name: 'read_inbox', description: 'Read and clear your inbox.', input_schema: { type: 'object', properties: {} } },
  ]

  const SYSTEM = `You are the lead agent at ${WORKDIR}.
Create tasks with task_create. Hire autonomous teammates who will self-assign and complete them.
Check your inbox for status updates.`

  async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
    while (true) {
      const inbox = await mailbox.drain('lead')
      for (const msg of inbox) {
        process.stdout.write(`\x1b[36m[inbox]\x1b[0m from ${msg.from}: ${msg.content.slice(0, 100)}\n`)
        messages.push({ role: 'user', content: `Message from ${msg.from}: ${msg.content}` })
        messages.push({ role: 'assistant', content: 'Acknowledged.' })
      }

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
  process.stdout.write('5.3 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }
    process.stdout.write('\n5.3 >> ')
  }
  process.exit(0)
}
