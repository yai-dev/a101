/*
 * Lesson 5.2 — Message Protocol
 *
 * Structured message types for inter-agent communication: shutdown requests,
 * plan submission/approval, broadcasts. Teammates submit plans before acting.
 * New: MsgType union, requestId correlation, approve_plan / reject_plan / request_shutdown tools.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

import Anthropic from '@anthropic-ai/sdk'

import { client, MODEL } from '../shared/llm.js'
import { bashTool, readFileTool, BASE_TOOLS } from '../shared/tools.js'
import type { ToolDef } from '../shared/types.js'
import { createAgenda, createTodoTool } from '../shared/agenda.js'
import { taskTool } from '../shared/sub-agent.js'
import { SkillRegistry, createLoadSkillTool } from '../shared/skills.js'
import { TaskStore, type TaskStatus, createTaskStoreTools } from '../shared/task-store.js'
import { microCompact, roughTokens, autoCompact, THRESHOLD, createCompactTool } from '../shared/compaction.js'
import { handleJobSubprocess, JobQueue, createBackgroundTools } from '../shared/job-queue.js'
import { Mailbox, type RequestStatus } from '../shared/mailbox.js'

const WORKDIR = process.cwd()
const AGENT_DIR = dirname(fileURLToPath(import.meta.url))
const TSX_BIN = join(AGENT_DIR, '..', 'node_modules', '.bin', 'tsx')

// ── Spawned subprocess: background job ────────────────────────────────────────

await handleJobSubprocess()

// ── Spawned subprocess: teammate agent (protocol-aware) ───────────────────────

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
  const jobs = new JobQueue(WORKDIR, TSX_BIN, import.meta.url)
  const mailbox = new Mailbox(INBOX_DIR)

  const shutdownRequests = new Map<string, { target: string; status: RequestStatus }>()
  const approvalRequests = new Map<string, { from: string; plan: string; status: RequestStatus }>()

  // ── Crew (same as 5.1, protocol-aware subprocess) ───────────────────────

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

  // ── Protocol tools (new in 5.2) ─────────────────────────────────────────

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

  // ── Team tools (from 5.1) ───────────────────────────────────────────────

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
  ]
  const API_TOOLS = TOOLS.map(({ run: _, ...schema }) => schema)

  const SYSTEM = `You are the lead agent at ${WORKDIR}. Coordinate a team with structured protocols.
Check your inbox each turn. Approve or reject plan submissions from teammates using their requestId.
Use request_shutdown to gracefully stop teammates.
Use task_create / task_list / task_update to manage project tasks.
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

bootstrap()
