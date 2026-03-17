/*
 * Lesson 5.4 — Worktree & Task Isolation
 *
 * Tasks are the control plane; git worktrees are the execution plane.
 * New: Sandbox manages git worktrees; AuditLog records lifecycle events;
 *      TaskStore links tasks to worktrees via worktree field.
 *      Lead agent gains both autonomous hiring and worktree management capabilities.
 */

import { readFile, writeFile, mkdir, readdir, appendFile, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

import Anthropic from '@anthropic-ai/sdk'
import { execa } from 'execa'

import { client, MODEL } from '../shared/llm.js'
import { bashTool, readFileTool, runBashIn, BASE_TOOLS } from '../shared/tools.js'
import type { ToolDef } from '../shared/types.js'
import { createAgenda, createTodoTool } from '../shared/agenda.js'
import { taskTool } from '../shared/sub-agent.js'
import { SkillRegistry, createLoadSkillTool } from '../shared/skills.js'
import { TaskStore, type TaskStatus, TASK_STATUS, type Task, createTaskStoreTools } from '../shared/task-store.js'
import { microCompact, roughTokens, autoCompact, THRESHOLD, createCompactTool } from '../shared/compaction.js'
import { handleJobSubprocess, JobQueue, createBackgroundTools } from '../shared/job-queue.js'
import { Mailbox, type RequestStatus } from '../shared/mailbox.js'

const WORKDIR = process.cwd()
const AGENT_DIR = dirname(fileURLToPath(import.meta.url))
const TSX_BIN = join(AGENT_DIR, '..', 'node_modules', '.bin', 'tsx')
const WORKTREES_DIR = join(WORKDIR, '.worktrees')
const INDEX_FILE = join(WORKTREES_DIR, 'index.json')
const EVENTS_FILE = join(WORKTREES_DIR, 'events.jsonl')

// ── Worktree types (new in 5.4) ──────────────────────────────────────────────

interface WtEntry {
  name: string; path: string; branch: string
  status: 'active' | 'kept' | 'removed'; taskId?: number; createdAt: number
}

// ── AuditLog (new in 5.4) ────────────────────────────────────────────────────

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

// ── Sandbox (new in 5.4) ─────────────────────────────────────────────────────

// Sandbox wraps git worktree commands and uses runBashIn to execute inside them.
// Each worktree is an isolated branch; its lifecycle is tracked in .worktrees/index.json.
class Sandbox {
  constructor(private store: TaskStore, private log: AuditLog) {}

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
      const { stdout, stderr } = await execa('git', ['worktree', 'add', '-b', branch, wtPath, baseRef], { cwd: WORKDIR })
      if (stderr && stderr.includes('fatal')) return `Error creating worktree: ${stderr}`
      void stdout
    } catch (e) {
      return `Error creating worktree: ${(e as Error).message}`
    }

    const entry: WtEntry = { name, path: wtPath, branch, status: 'active', taskId, createdAt: Date.now() }
    const index = await this.readIndex()
    index[name] = entry
    await this.writeIndex(index)

    await this.log.record('worktree.created', taskId ? { id: taskId } : undefined, entry)
    return `Worktree '${name}' created at ${wtPath} (branch: ${branch})${taskId ? `, linked to task #${taskId}` : ''}`
  }

  async run(name: string, command: string): Promise<string> {
    const index = await this.readIndex()
    const wt = index[name]
    if (!wt) return `Error: no worktree named '${name}'`
    if (wt.status === 'removed') return `Error: worktree '${name}' has been removed`
    return runBashIn(command, wt.path)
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
      try { await this.store.update(wt.taskId, TASK_STATUS.Done) } catch { /* ignore */ }
    }

    wt.status = 'removed'
    await this.writeIndex(index)
    await this.log.record('worktree.dropped', wt.taskId ? { id: wt.taskId } : undefined, wt)
    return `Worktree '${name}' removed${closeTask && wt.taskId ? ` and task #${wt.taskId} closed` : ''}`
  }

  async keep(name: string): Promise<string> {
    const index = await this.readIndex()
    const wt = index[name]
    if (!wt) return `Error: no worktree named '${name}'`
    wt.status = 'kept'
    await this.writeIndex(index)
    await this.log.record('worktree.kept', undefined, wt)
    return `Worktree '${name}' marked as kept`
  }

  async list(): Promise<string> {
    const index = await this.readIndex()
    const entries = Object.values(index).filter(e => e.status !== 'removed')
    if (!entries.length) return 'No active worktrees.'
    return entries.map(e => `[${e.status}] ${e.name} → ${e.branch}${e.taskId ? ` (task #${e.taskId})` : ''}`).join('\n')
  }
}

// ── Autonomous task scanning and claiming (from 5.3) ──────────────────────────

const POLL_INTERVAL = 5_000    // ms between idle polls
const IDLE_TIMEOUT  = 60_000   // ms before autonomous agent self-terminates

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

async function acquireTask(tasksDir: string, taskId: number, owner: string): Promise<boolean> {
  const path = join(tasksDir, `task_${taskId}.json`)
  const temp = join(tasksDir, `task_${taskId}.lock`)
  try {
    await rename(path, temp)
    const task = JSON.parse(await readFile(temp, 'utf-8')) as Task
    if (task.owner) {
      await rename(temp, path)
      return false
    }
    task.owner = owner
    task.status = TASK_STATUS.Active
    await writeFile(temp, JSON.stringify(task, null, 2))
    await rename(temp, path)
    return true
  } catch { return false }
}

function identityBlock(name: string, role: string, team: string): Anthropic.MessageParam {
  return {
    role: 'user',
    content: `<identity>You are '${name}', role: ${role}, team: ${team}. Continue your work.</identity>`,
  }
}

// ── Spawned subprocess: background job ────────────────────────────────────────

await handleJobSubprocess()

// ── Spawned subprocess: autonomous teammate ───────────────────────────────────

if (process.env.__TEAMMATE_NAME && process.env.__TASKS_DIR) {
  const name = process.env.__TEAMMATE_NAME
  const role = process.env.__TEAMMATE_ROLE ?? 'assistant'
  const prompt = process.env.__TEAMMATE_PROMPT ?? role
  const inboxDir = process.env.__TEAMMATE_INBOX!
  const tasksDir = process.env.__TASKS_DIR!

  const mailbox = new Mailbox(inboxDir)

  async function updateTask(id: number, status: TaskStatus): Promise<string> {
    const path = join(tasksDir as string, `task_${id}.json`)
    try {
      const task = JSON.parse(await readFile(path, 'utf-8')) as Task
      task.status = status
      await writeFile(path, JSON.stringify(task, null, 2))
      return `Task ${id} updated to ${status}`
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  const sendMessageTool: ToolDef = {
    name: 'send_message',
    description: 'Send a message to another agent.',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'string' },
        content: { type: 'string' },
      },
      required: ['to', 'content'],
    },
    run: ({ to, content }) => mailbox.deliver(name, to as string, content as string),
  }

  const readInboxTool: ToolDef = {
    name: 'read_inbox',
    description: 'Read and clear your inbox.',
    input_schema: { type: 'object', properties: {} },
    run: () => mailbox.drain(name).then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
  }

  const completeTaskTool: ToolDef = {
    name: 'complete_task',
    description: 'Mark a task as completed.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
      },
      required: ['id'],
    },
    run: ({ id }) => updateTask(id as number, TASK_STATUS.Done),
  }

  const idleTool: ToolDef = {
    name: 'idle',
    description: 'Signal that you have finished your current work and are ready for new tasks.',
    input_schema: { type: 'object', properties: {} },
    run: () => Promise.resolve('Entering idle phase.'),
  }

  const TOOLS: ToolDef[] = [bashTool, sendMessageTool, readInboxTool, completeTaskTool, idleTool]
  const API_TOOLS = TOOLS.map(({ run: _, ...schema }) => schema)

  const SYSTEM = `You are '${name}', a ${role} agent on a team.
When you finish your assigned task, use the idle tool to enter standby mode.
Check read_inbox regularly for new instructions.`

  // Two-phase loop: WORK → IDLE → WORK (or shutdown on timeout)
  async function runAutonomous(): Promise<void> {
    let messages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]

    while (true) {
      // ── WORK PHASE ──────────────────────────────────────────────────────
      let wentIdle = false
      for (let i = 0; i < 50; i++) {
        const inbox = await mailbox.drain(name)
        for (const msg of inbox) {
          messages.push({ role: 'user', content: `Message from ${msg.from}: ${msg.content}` })
        }

        const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: API_TOOLS, max_tokens: 8000 })
        messages.push({ role: 'assistant', content: response.content })
        if (response.stop_reason !== 'tool_use') break

        const results: Anthropic.ToolResultBlockParam[] = []
        for (const block of response.content) {
          if (block.type === 'tool_use') {
            if (block.name === 'idle') { wentIdle = true }
            const tool = TOOLS.find(t => t.name === block.name)
            const output = tool
              ? await tool.run(block.input as Record<string, unknown>)
              : `Unknown tool: ${block.name}`
            results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
          }
        }
        messages.push({ role: 'user', content: results })
        if (wentIdle) break
      }

      // ── IDLE PHASE ──────────────────────────────────────────────────────
      let resumed = false
      const deadline = Date.now() + IDLE_TIMEOUT
      while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, POLL_INTERVAL))

        const inbox = await mailbox.drain(name)
        if (inbox.length) {
          messages = [identityBlock(name, role, 'team')]
          for (const msg of inbox) {
            messages.push({ role: 'user', content: `Message from ${msg.from}: ${msg.content}` })
          }
          messages.push({ role: 'assistant', content: 'Resuming from idle.' })
          resumed = true
          break
        }

        const available = await findAvailableTasks(tasksDir as string)
        if (available.length) {
          const task = available[0]
          const claimed = await acquireTask(tasksDir as string, task.id, name)
          if (claimed) {
            messages = [identityBlock(name, role, 'team')]
            messages.push({ role: 'user', content: `New task claimed: #${task.id} — ${task.subject}\n${task.description}` })
            messages.push({ role: 'assistant', content: 'Starting work on the task.' })
            resumed = true
            break
          }
        }
      }

      if (!resumed) break
    }

  }

  await runAutonomous()
  process.stdout.write(`\x1b[36m[${name}]\x1b[0m autonomous done\n`)
  process.exit(0)
}

// ── Spawned subprocess: protocol teammate ─────────────────────────────────────

if (process.env.__TEAMMATE_NAME) {
  const name = process.env.__TEAMMATE_NAME
  const role = process.env.__TEAMMATE_ROLE ?? 'assistant'
  const prompt = process.env.__TEAMMATE_PROMPT ?? role
  const inboxDir = process.env.__TEAMMATE_INBOX!

  const mailbox = new Mailbox(inboxDir)

  const sendMessageTool: ToolDef = {
    name: 'send_message',
    description: 'Send a message to another agent.',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'string' },
        content: { type: 'string' },
      },
      required: ['to', 'content'],
    },
    run: ({ to, content }) => mailbox.deliver(name, to as string, content as string),
  }

  const readInboxTool: ToolDef = {
    name: 'read_inbox',
    description: 'Read and clear your inbox.',
    input_schema: { type: 'object', properties: {} },
    run: () => mailbox.drain(name).then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
  }

  const ackShutdownTool: ToolDef = {
    name: 'ack_shutdown',
    description: 'Acknowledge a shutdown request from the lead.',
    input_schema: {
      type: 'object',
      properties: { request_id: { type: 'string' } },
      required: ['request_id'],
    },
    run: ({ request_id }) => mailbox.deliver(name, 'lead', 'OK', 'shutdown_ack', request_id as string),
  }

  const submitPlanTool: ToolDef = {
    name: 'submit_plan',
    description: 'Submit a plan to the lead for approval before executing it.',
    input_schema: {
      type: 'object',
      properties: { plan: { type: 'string' } },
      required: ['plan'],
    },
    run: async ({ plan }) => {
      const requestId = crypto.randomUUID().slice(0, 8)
      await mailbox.deliver(name, 'lead', plan as string, 'plan_submit', requestId)
      return `Plan submitted (requestId: ${requestId}). Waiting for lead approval.`
    },
  }

  const TEAMMATE_TOOLS: ToolDef[] = [bashTool, readFileTool, sendMessageTool, readInboxTool, ackShutdownTool, submitPlanTool]
  const TEAMMATE_API_TOOLS = TEAMMATE_TOOLS.map(({ run: _, ...schema }) => schema)

  const SYSTEM = `You are '${name}', a ${role} agent.
Always submit_plan before starting significant work. Check your inbox for approval responses.
If you receive a shutdown_request, use ack_shutdown before stopping.`

  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]

  for (let i = 0; i < 50; i++) {
    const inbox = await mailbox.drain(name)
    for (const msg of inbox) {
      messages.push({ role: 'user', content: `[${msg.type}${msg.requestId ? ` req:${msg.requestId}` : ''}] from ${msg.from}: ${msg.content}` })
    }

    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TEAMMATE_API_TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') break

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const tool = TEAMMATE_TOOLS.find(t => t.name === block.name)
        const output = tool
          ? await tool.run(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })
  }

  process.stdout.write(`\x1b[36m[${name}]\x1b[0m done\n`)
  process.exit(0)
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function bootstrap() {
  const INBOX_DIR = join(WORKDIR, '.team', 'inbox')
  const TEAM_CONFIG = join(WORKDIR, '.team', 'config.json')

  const agenda = createAgenda()

  const registry = new SkillRegistry()
  await registry.scan(join(AGENT_DIR, '..', 'skills'))

  const store = new TaskStore(join(WORKDIR, '.tasks'))
  const auditLog = new AuditLog()
  const sandbox = new Sandbox(store, auditLog)
  const jobs = new JobQueue(WORKDIR, TSX_BIN, import.meta.url)
  const mailbox = new Mailbox(INBOX_DIR)

  const shutdownRequests = new Map<string, { target: string; status: RequestStatus }>()
  const approvalRequests = new Map<string, { from: string; plan: string; status: RequestStatus }>()

  // ── Crew (from 5.1, extended: autonomous + worktree isolation) ──

  class Crew {
    async hire(name: string, role: string, prompt: string): Promise<string> {
      await mkdir(INBOX_DIR, { recursive: true })
      let config: Record<string, { role: string; status: string }> = {}
      try { config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) } catch { /* first time */ }
      config[name] = { role, status: 'active' }
      await writeFile(TEAM_CONFIG, JSON.stringify(config, null, 2))

      const child = spawn(TSX_BIN, [fileURLToPath(import.meta.url)], {
        env: {
          ...process.env,
          __TEAMMATE_NAME: name,
          __TEAMMATE_ROLE: role,
          __TEAMMATE_PROMPT: prompt,
          __TEAMMATE_INBOX: INBOX_DIR,
        },
        stdio: 'ignore',
      })
      child.on('exit', () => process.stdout.write(`\x1b[36m[crew]\x1b[0m ${name} finished\n`))

      return `Hired ${name} (${role}). Subprocess started.`
    }

    async hireAutonomous(name: string, role: string, prompt: string): Promise<string> {
      await mkdir(INBOX_DIR, { recursive: true })
      let config: Record<string, { role: string; status: string }> = {}
      try { config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) } catch { /* first time */ }
      config[name] = { role, status: 'active' }
      await writeFile(TEAM_CONFIG, JSON.stringify(config, null, 2))

      spawn(TSX_BIN, [fileURLToPath(import.meta.url)], {
        env: {
          ...process.env,
          __TEAMMATE_NAME: name,
          __TEAMMATE_ROLE: role,
          __TEAMMATE_PROMPT: prompt,
          __TEAMMATE_INBOX: INBOX_DIR,
          __TASKS_DIR: join(WORKDIR, '.tasks'),
        },
        stdio: 'ignore',
      })

      return `Hired autonomous teammate '${name}' (${role})`
    }

    async list(): Promise<string> {
      try {
        const config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) as Record<string, { role: string; status: string }>
        return Object.entries(config).map(([n, t]) => `${n}: ${t.role} (${t.status})`).join('\n') || 'No teammates.'
      } catch {
        return 'No team configured.'
      }
    }
  }

  const crew = new Crew()

  // ── Protocol tools (from 5.2) ──────────────────────────────────────────

  const requestShutdownTool: ToolDef = {
    name: 'request_shutdown',
    description: 'Ask a teammate to shut down gracefully.',
    input_schema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
    run: async ({ name }) => {
      const requestId = crypto.randomUUID().slice(0, 8)
      shutdownRequests.set(requestId, { target: name as string, status: 'pending' })
      await mailbox.deliver('lead', name as string, 'Please acknowledge shutdown.', 'shutdown_request', requestId)
      return `Shutdown requested for ${name} (requestId: ${requestId})`
    },
  }

  const approvePlanTool: ToolDef = {
    name: 'approve_plan',
    description: 'Approve a teammate plan submission.',
    input_schema: {
      type: 'object',
      properties: {
        request_id: { type: 'string' },
        feedback: { type: 'string' },
      },
      required: ['request_id'],
    },
    run: async ({ request_id, feedback }) => {
      const req = approvalRequests.get(request_id as string)
      if (!req) return `Error: unknown requestId ${request_id}`
      req.status = 'approved'
      await mailbox.deliver('lead', req.from, `Plan approved. ${feedback ?? ''}`, 'plan_response', request_id as string)
      return `Plan ${request_id} approved`
    },
  }

  const rejectPlanTool: ToolDef = {
    name: 'reject_plan',
    description: 'Reject a teammate plan submission with feedback.',
    input_schema: {
      type: 'object',
      properties: {
        request_id: { type: 'string' },
        feedback: { type: 'string' },
      },
      required: ['request_id'],
    },
    run: async ({ request_id, feedback }) => {
      const req = approvalRequests.get(request_id as string)
      if (!req) return `Error: unknown requestId ${request_id}`
      req.status = 'rejected'
      await mailbox.deliver('lead', req.from, `Plan rejected. ${feedback ?? ''}`, 'plan_response', request_id as string)
      return `Plan ${request_id} rejected`
    },
  }

  const listRequestsTool: ToolDef = {
    name: 'list_requests',
    description: 'List all pending shutdown and plan approval requests.',
    input_schema: { type: 'object', properties: {} },
    run: () => {
      const shutdown = [...shutdownRequests.entries()].map(([id, r]) => `shutdown:${id} → ${r.target} (${r.status})`)
      const plans = [...approvalRequests.entries()].map(([id, r]) => `plan:${id} from ${r.from} (${r.status})`)
      return Promise.resolve([...shutdown, ...plans].join('\n') || 'No pending requests.')
    },
  }

  // ── Team tools (from 5.1) ─────────────────────────────────────────────

  const hireTeammateTool: ToolDef = {
    name: 'hire_teammate',
    description: 'Hire a new teammate agent that runs in a Worker thread.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        role: { type: 'string' },
        prompt: { type: 'string' },
      },
      required: ['name', 'role', 'prompt'],
    },
    run: ({ name, role, prompt }) => crew.hire(name as string, role as string, prompt as string),
  }

  const listTeammatesTool: ToolDef = {
    name: 'list_teammates',
    description: 'List all teammates and their status.',
    input_schema: { type: 'object', properties: {} },
    run: () => crew.list(),
  }

  const sendMessageTool: ToolDef = {
    name: 'send_message',
    description: 'Send a message to a teammate.',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'string' },
        content: { type: 'string' },
      },
      required: ['to', 'content'],
    },
    run: ({ to, content }) => mailbox.deliver('lead', to as string, content as string),
  }

  const readInboxTool: ToolDef = {
    name: 'read_inbox',
    description: 'Read and clear your inbox.',
    input_schema: { type: 'object', properties: {} },
    run: () => mailbox.drain('lead').then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
  }

  const broadcastTool: ToolDef = {
    name: 'broadcast',
    description: 'Send a message to all teammates.',
    input_schema: {
      type: 'object',
      properties: { content: { type: 'string' } },
      required: ['content'],
    },
    run: async ({ content }) => {
      try {
        const config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) as Record<string, unknown>
        for (const name of Object.keys(config)) {
          await mailbox.deliver('lead', name, content as string, 'broadcast')
        }
        return `Broadcast sent to ${Object.keys(config).length} teammates`
      } catch { return 'No team configured.' }
    },
  }

  // ── Autonomous tools (from 5.3) ───────────────────────────────────────

  const hireAutonomousTool: ToolDef = {
    name: 'hire_autonomous',
    description: 'Hire an autonomous agent that self-manages its workload by claiming unassigned tasks.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        role: { type: 'string' },
        prompt: { type: 'string' },
      },
      required: ['name', 'role', 'prompt'],
    },
    run: ({ name, role, prompt }) => crew.hireAutonomous(name as string, role as string, prompt as string),
  }

  const taskListAvailableTool: ToolDef = {
    name: 'task_list_available',
    description: 'List tasks that are unowned and not blocked (ready for autonomous agents to pick up).',
    input_schema: { type: 'object', properties: {} },
    run: () => findAvailableTasks(join(WORKDIR, '.tasks')).then(tasks =>
      tasks.map(t => `#${t.id}: ${t.subject} (${t.status})`).join('\n') || 'No available tasks.'
    ),
  }

  // ── Worktree tools (new in 5.4) ───────────────────────────────────────

  const worktreeCreateTool: ToolDef = {
    name: 'worktree_create',
    description: 'Create a git worktree (isolated branch), optionally linked to a task.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        task_id: { type: 'integer' },
        base_ref: { type: 'string' },
      },
      required: ['name'],
    },
    run: ({ name, task_id, base_ref }) => sandbox.create(name as string, task_id as number | undefined, base_ref as string | undefined),
  }

  const worktreeRunTool: ToolDef = {
    name: 'worktree_run',
    description: 'Run a command inside a worktree directory.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        command: { type: 'string' },
      },
      required: ['name', 'command'],
    },
    run: ({ name, command }) => sandbox.run(name as string, command as string),
  }

  const worktreeDropTool: ToolDef = {
    name: 'worktree_drop',
    description: 'Remove a worktree. Set close_task:true to also complete the linked task.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        force: { type: 'boolean' },
        close_task: { type: 'boolean' },
      },
      required: ['name'],
    },
    run: ({ name, force, close_task }) => sandbox.drop(name as string, force as boolean | undefined, close_task as boolean | undefined),
  }

  const worktreeKeepTool: ToolDef = {
    name: 'worktree_keep',
    description: 'Mark a worktree as kept (preserved, not active).',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
      required: ['name'],
    },
    run: ({ name }) => sandbox.keep(name as string),
  }

  const worktreeListTool: ToolDef = {
    name: 'worktree_list',
    description: 'List all active worktrees.',
    input_schema: { type: 'object', properties: {} },
    run: () => sandbox.list(),
  }

  const worktreeEventsTool: ToolDef = {
    name: 'worktree_events',
    description: 'Show recent lifecycle events from the audit log.',
    input_schema: {
      type: 'object',
      properties: {
        limit: { type: 'integer' },
      },
    },
    run: ({ limit }) => auditLog.recent(limit as number | undefined),
  }

  const TOOLS: ToolDef[] = [
    ...BASE_TOOLS,
    createTodoTool(agenda),
    taskTool,
    createLoadSkillTool(registry),
    ...createTaskStoreTools(store),
    createCompactTool(),
    ...createBackgroundTools(jobs),
    hireTeammateTool, listTeammatesTool, sendMessageTool, readInboxTool, broadcastTool,
    requestShutdownTool, approvePlanTool, rejectPlanTool, listRequestsTool,
    hireAutonomousTool, taskListAvailableTool,
    worktreeCreateTool, worktreeRunTool, worktreeDropTool, worktreeKeepTool, worktreeListTool, worktreeEventsTool,
  ]
  const API_TOOLS = TOOLS.map(({ run: _, ...schema }) => schema)

  const SYSTEM = `You are the lead agent at ${WORKDIR} with two powerful capabilities:
1. Autonomous team: hire_autonomous spawns workers that self-claim tasks; hire_teammate for protocol-based teammates.
2. Git worktrees: worktree_create gives each task an isolated branch; worktree_run executes inside it; worktree_drop cleans up.
Check your inbox each turn. Approve/reject plan submissions. Use request_shutdown to stop teammates gracefully.
Use task_create / task_list / task_update to manage persistent tasks; link tasks to worktrees via task_update with worktree field.
Use background_run for long-running commands. Use compact if context is very long.

Available skills:
${registry.describe()}`

  // ── Agent Loop ──────────────────────────────────────────────────────────────

  async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
    let staleTurns = 0

    while (true) {
      microCompact(messages)
      if (roughTokens(messages) > THRESHOLD) {
        const compressed = await autoCompact(messages)
        messages.splice(0, messages.length, ...compressed)
      }

      const ready = jobs.flush()
      if (ready.length) {
        const summary = ready.map(r => `[job:${r.jobId}] ${r.status}: ${r.result.slice(0, 500)}`).join('\n')
        process.stdout.write(`\x1b[36m[background results]\x1b[0m\n${summary}\n`)
        messages.push({ role: 'user', content: `<background-results>\n${summary}\n</background-results>` })
        messages.push({ role: 'assistant', content: 'Noted background results.' })
      }

      const inbox = await mailbox.drain('lead')
      for (const msg of inbox) {
        process.stdout.write(`\x1b[36m[inbox]\x1b[0m [${msg.type}] from ${msg.from}: ${msg.content.slice(0, 100)}\n`)
        if (msg.type === 'plan_submit' && msg.requestId) {
          approvalRequests.set(msg.requestId, { from: msg.from, plan: msg.content, status: 'pending' })
        }
        if (msg.type === 'shutdown_ack' && msg.requestId) {
          const req = shutdownRequests.get(msg.requestId)
          if (req) req.status = 'approved'
        }
        messages.push({ role: 'user', content: `[${msg.type}${msg.requestId ? ` req:${msg.requestId}` : ''}] from ${msg.from}: ${msg.content}` })
        messages.push({ role: 'assistant', content: 'Acknowledged.' })
      }

      const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: API_TOOLS, max_tokens: 8000 })
      messages.push({ role: 'assistant', content: response.content })
      if (response.stop_reason !== 'tool_use') return

      const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
      let usedAgenda = false
      let triggerCompact = false

      const settled = await Promise.allSettled(
        toolBlocks.map(block => {
          const tool = TOOLS.find(t => t.name === block.name)
          return tool ? tool.run(block.input as Record<string, unknown>) : Promise.resolve(`Unknown tool: ${block.name}`)
        })
      )

      const results: Anthropic.ToolResultBlockParam[] = settled.map((outcome, i) => {
        const block = toolBlocks[i]
        if (block.name === 'compact') triggerCompact = true
        const output = outcome.status === 'fulfilled' ? outcome.value : `Error: ${(outcome.reason as Error).message}`
        if (block.name === 'todo') {
          process.stdout.write(`\x1b[36m[agenda]\x1b[0m\n${output}\n`)
          usedAgenda = true
        } else {
          process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        }
        return { type: 'tool_result' as const, tool_use_id: block.id, content: output }
      })

      staleTurns = usedAgenda ? 0 : staleTurns + 1
      if (staleTurns >= 3 && results.length > 0) {
        const last = results[results.length - 1]
        last.content = (last.content as string) + '\n\n<reminder>Update your todos.</reminder>'
        staleTurns = 0
      }
      messages.push({ role: 'user', content: results })

      if (triggerCompact) {
        const compressed = await autoCompact(messages)
        messages.splice(0, messages.length, ...compressed)
      }
    }
  }

  // ── stdin loop ──────────────────────────────────────────────────────────────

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
  process.exit(0)
}

bootstrap()
