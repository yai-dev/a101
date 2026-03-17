/*
 * Lesson 5.2 — Team Protocol
 *
 * Structured message types with requestId correlation for coordinated actions.
 * New: shutdown handshake (lead → teammate → lead) and plan approval flow
 *      (teammate → lead → teammate), both using the same request/response pattern.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { execa } from 'execa'
import { existsSync } from 'node:fs'

// ── Message Protocol ──────────────────────────────────────────────────────────

type MsgType =
  | 'message'
  | 'broadcast'
  | 'shutdown_request'
  | 'shutdown_ack'
  | 'plan_submit'
  | 'plan_response'

interface AgentMsg {
  from: string
  to: string
  type: MsgType
  content: string
  requestId?: string
  ts: number
}

type RequestStatus = 'pending' | 'approved' | 'rejected'

// ── Mailbox (same as 5.1) ────────────────────────────────────────────────────

class Mailbox {
  constructor(private inboxDir: string) {}

  private inboxPath(name: string): string {
    return join(this.inboxDir, `${name}.jsonl`)
  }

  async deliver(from: string, to: string, content: string, type: MsgType = 'message', requestId?: string): Promise<string> {
    const msg: AgentMsg = { from, to, type, content, requestId, ts: Date.now() }
    await mkdir(this.inboxDir, { recursive: true })
    await appendFile(this.inboxPath(to), JSON.stringify(msg) + '\n')
    return `[${type}] delivered to ${to}${requestId ? ` (req: ${requestId})` : ''}`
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

// ── Worker thread (teammate) ──────────────────────────────────────────────────

if (!isMainThread) {
  const { name, role, prompt, inboxDir, workdir } = workerData as {
    name: string; role: string; prompt: string; inboxDir: string; workdir: string
  }

  const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
  const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
  const mailbox = new Mailbox(inboxDir)

  // Pending plan submissions waiting for lead approval
  const pendingPlans = new Map<string, { plan: string; resolve: (approved: boolean, feedback?: string) => void }>()

  async function runBash(command: string): Promise<string> {
    try {
      const { stdout, stderr } = await execa(command, { shell: true, cwd: workdir, timeout: 120_000 })
      return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
    bash:         ({ command })        => runBash(command as string),
    send_message: ({ to, content })    => mailbox.deliver(name, to as string, content as string),
    read_inbox:   ()                   => mailbox.drain(name).then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
    ack_shutdown: ({ request_id })     => mailbox.deliver(name, 'lead', 'OK', 'shutdown_ack', request_id as string),
    submit_plan:  async ({ plan }) => {
      const requestId = crypto.randomUUID().slice(0, 8)
      await mailbox.deliver(name, 'lead', plan as string, 'plan_submit', requestId)
      return `Plan submitted (requestId: ${requestId}). Waiting for lead approval.`
    },
  }

  const TEAMMATE_TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'send_message', description: 'Send a message to another agent.', input_schema: { type: 'object', properties: { to: { type: 'string' }, content: { type: 'string' } }, required: ['to', 'content'] } },
    { name: 'read_inbox', description: 'Read and clear your inbox.', input_schema: { type: 'object', properties: {} } },
    { name: 'ack_shutdown', description: 'Acknowledge a shutdown request from the lead.', input_schema: { type: 'object', properties: { request_id: { type: 'string' } }, required: ['request_id'] } },
    { name: 'submit_plan', description: 'Submit a plan to the lead for approval before executing it.', input_schema: { type: 'object', properties: { plan: { type: 'string' } }, required: ['plan'] } },
  ]

  const SYSTEM = `You are '${name}', a ${role} agent.
Always submit_plan before starting significant work. Check your inbox for approval responses.
If you receive a shutdown_request, use ack_shutdown before stopping.`

  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]

  for (let i = 0; i < 50; i++) {
    const inbox = await mailbox.drain(name)
    for (const msg of inbox) {
      messages.push({ role: 'user', content: `[${msg.type}${msg.requestId ? ` req:${msg.requestId}` : ''}] from ${msg.from}: ${msg.content}` })
    }

    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TEAMMATE_TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') break

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const handler = HANDLERS[block.name]
        const output = handler
          ? await handler(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })
  }

  parentPort!.postMessage({ type: 'done', name })
}

// ── Main thread (lead) ────────────────────────────────────────────────────────

if (isMainThread) {
  const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
  const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
  const WORKDIR = process.cwd()
  const INBOX_DIR = join(WORKDIR, '.team', 'inbox')
  const TEAM_CONFIG = join(WORKDIR, '.team', 'config.json')

  const mailbox = new Mailbox(INBOX_DIR)

  // Two request trackers with requestId correlation
  const shutdownRequests = new Map<string, { target: string; status: RequestStatus }>()
  const approvalRequests = new Map<string, { from: string; plan: string; status: RequestStatus }>()

  class Crew {
    async hire(name: string, role: string, prompt: string): Promise<string> {
      await mkdir(dirname(TEAM_CONFIG), { recursive: true })
      let config: Record<string, { role: string; status: string }> = {}
      try { config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) } catch { /* first time */ }
      config[name] = { role, status: 'active' }
      await writeFile(TEAM_CONFIG, JSON.stringify(config, null, 2))
      new Worker(new URL(import.meta.url), {
        workerData: { name, role, prompt, inboxDir: INBOX_DIR, workdir: WORKDIR },
      })
      return `Hired ${name} (${role})`
    }
  }

  const crew = new Crew()

  async function runBash(command: string): Promise<string> {
    try {
      const { stdout, stderr } = await execa(command, { shell: true, cwd: WORKDIR, timeout: 120_000 })
      return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
    bash:              ({ command })          => runBash(command as string),
    hire_teammate:     ({ name, role, prompt }) => crew.hire(name as string, role as string, prompt as string),
    send_message:      ({ to, content })      => mailbox.deliver('lead', to as string, content as string),
    read_inbox:        ()                     => mailbox.drain('lead').then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
    request_shutdown: async ({ name }) => {
      const requestId = crypto.randomUUID().slice(0, 8)
      shutdownRequests.set(requestId, { target: name as string, status: 'pending' })
      await mailbox.deliver('lead', name as string, 'Please acknowledge shutdown.', 'shutdown_request', requestId)
      return `Shutdown requested for ${name} (requestId: ${requestId})`
    },
    approve_plan: async ({ request_id, feedback }) => {
      const req = approvalRequests.get(request_id as string)
      if (!req) return `Error: unknown requestId ${request_id}`
      req.status = 'approved'
      await mailbox.deliver('lead', req.from, `Plan approved. ${feedback ?? ''}`, 'plan_response', request_id as string)
      return `Plan ${request_id} approved`
    },
    reject_plan: async ({ request_id, feedback }) => {
      const req = approvalRequests.get(request_id as string)
      if (!req) return `Error: unknown requestId ${request_id}`
      req.status = 'rejected'
      await mailbox.deliver('lead', req.from, `Plan rejected. ${feedback ?? ''}`, 'plan_response', request_id as string)
      return `Plan ${request_id} rejected`
    },
    list_requests: () => {
      const shutdown = [...shutdownRequests.entries()].map(([id, r]) => `shutdown:${id} → ${r.target} (${r.status})`)
      const plans = [...approvalRequests.entries()].map(([id, r]) => `plan:${id} from ${r.from} (${r.status})`)
      return Promise.resolve([...shutdown, ...plans].join('\n') || 'No pending requests.')
    },
  }

  const TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'hire_teammate', description: 'Hire a new teammate.', input_schema: { type: 'object', properties: { name: { type: 'string' }, role: { type: 'string' }, prompt: { type: 'string' } }, required: ['name', 'role', 'prompt'] } },
    { name: 'send_message', description: 'Send a message to a teammate.', input_schema: { type: 'object', properties: { to: { type: 'string' }, content: { type: 'string' } }, required: ['to', 'content'] } },
    { name: 'read_inbox', description: 'Read and clear your inbox.', input_schema: { type: 'object', properties: {} } },
    { name: 'request_shutdown', description: 'Ask a teammate to shut down gracefully.', input_schema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } },
    { name: 'approve_plan', description: 'Approve a teammate plan submission.', input_schema: { type: 'object', properties: { request_id: { type: 'string' }, feedback: { type: 'string' } }, required: ['request_id'] } },
    { name: 'reject_plan', description: 'Reject a teammate plan submission with feedback.', input_schema: { type: 'object', properties: { request_id: { type: 'string' }, feedback: { type: 'string' } }, required: ['request_id'] } },
    { name: 'list_requests', description: 'List all pending shutdown and plan approval requests.', input_schema: { type: 'object', properties: {} } },
  ]

  const SYSTEM = `You are the lead agent at ${WORKDIR}. Coordinate a team with structured protocols.
Check your inbox each turn. Approve or reject plan submissions from teammates using their requestId.
Use request_shutdown to gracefully stop teammates.`

  async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
    while (true) {
      const inbox = await mailbox.drain('lead')
      for (const msg of inbox) {
        process.stdout.write(`\x1b[36m[inbox]\x1b[0m [${msg.type}] from ${msg.from}: ${msg.content.slice(0, 100)}\n`)
        // Register incoming plan submissions so we can correlate approvals
        if (msg.type === 'plan_submit' && msg.requestId) {
          approvalRequests.set(msg.requestId, { from: msg.from, plan: msg.content, status: 'pending' })
        }
        // Register incoming shutdown acknowledgements
        if (msg.type === 'shutdown_ack' && msg.requestId) {
          const req = shutdownRequests.get(msg.requestId)
          if (req) req.status = 'approved'
        }
        messages.push({ role: 'user', content: `[${msg.type}${msg.requestId ? ` req:${msg.requestId}` : ''}] from ${msg.from}: ${msg.content}` })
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
  process.stdout.write('5.2 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }
    process.stdout.write('\n5.2 >> ')
  }
  process.exit(0)
}
