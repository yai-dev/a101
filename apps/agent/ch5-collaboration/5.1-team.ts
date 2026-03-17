/*
 * Lesson 5.1 — Agent Team System
 *
 * Named agents that persist between tasks, communicating via file-based JSONL inboxes.
 * New: Mailbox (file I/O per agent), Crew (Worker thread per teammate), lead drains
 *      its own inbox each turn.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { execa } from 'execa'
import { existsSync } from 'node:fs'

// ── Message types ─────────────────────────────────────────────────────────────

interface AgentMsg {
  from: string
  to: string
  type: string
  content: string
  ts: number
}

// ── Mailbox ───────────────────────────────────────────────────────────────────

// Each agent has a JSONL inbox: .team/inbox/{name}.jsonl
// Write = append one JSON line. Read = read all lines then clear the file (drain).
class Mailbox {
  constructor(private inboxDir: string) {}

  private inboxPath(name: string): string {
    return join(this.inboxDir, `${name}.jsonl`)
  }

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
      await writeFile(path, '')  // clear after reading
      return raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line) as AgentMsg)
    } catch { return [] }
  }
}

// ── Worker thread entry ───────────────────────────────────────────────────────

if (!isMainThread) {
  const { name, role, prompt, inboxDir, workdir } = workerData as {
    name: string; role: string; prompt: string; inboxDir: string; workdir: string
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

  async function runRead(path: string, limit?: number): Promise<string> {
    try {
      const abs = resolve(workdir, path)
      const lines = (await readFile(abs, 'utf-8')).split('\n')
      const truncated = limit && limit < lines.length
        ? [...lines.slice(0, limit), `... (${lines.length - limit} more lines)`]
        : lines
      return truncated.join('\n').slice(0, 50_000)
    } catch (e) { return `Error: ${(e as Error).message}` }
  }

  const TEAMMATE_HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
    bash:          ({ command })        => runBash(command as string),
    read_file:     ({ path, limit })    => runRead(path as string, limit as number | undefined),
    send_message:  ({ to, content })    => mailbox.deliver(name, to as string, content as string),
    read_inbox:    ()                   => mailbox.drain(name).then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
  }

  const TEAMMATE_TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
    { name: 'send_message', description: 'Send a message to another agent.', input_schema: { type: 'object', properties: { to: { type: 'string' }, content: { type: 'string' } }, required: ['to', 'content'] } },
    { name: 'read_inbox', description: 'Read and clear your inbox.', input_schema: { type: 'object', properties: {} } },
  ]

  const SYSTEM = `You are '${name}', a ${role} agent. ${prompt}
Check your inbox regularly with read_inbox. Reply with send_message when needed.`

  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]

  for (let i = 0; i < 50; i++) {
    const inbox = await mailbox.drain(name)
    for (const msg of inbox) {
      messages.push({ role: 'user', content: `Message from ${msg.from}: ${msg.content}` })
    }

    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TEAMMATE_TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })

    if (response.stop_reason !== 'tool_use') break

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const handler = TEAMMATE_HANDLERS[block.name]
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

// ── Main thread ───────────────────────────────────────────────────────────────

if (isMainThread) {
  const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
  const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
  const WORKDIR = process.cwd()
  const INBOX_DIR = join(WORKDIR, '.team', 'inbox')
  const TEAM_CONFIG = join(WORKDIR, '.team', 'config.json')

  const mailbox = new Mailbox(INBOX_DIR)

  // ── Crew ──────────────────────────────────────────────────────────────────

  class Crew {
    async hire(name: string, role: string, prompt: string): Promise<string> {
      await mkdir(dirname(TEAM_CONFIG), { recursive: true })
      let config: Record<string, { role: string; status: string }> = {}
      try { config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) } catch { /* first time */ }
      config[name] = { role, status: 'active' }
      await writeFile(TEAM_CONFIG, JSON.stringify(config, null, 2))

      const worker = new Worker(new URL(import.meta.url), {
        workerData: { name, role, prompt, inboxDir: INBOX_DIR, workdir: WORKDIR },
      })
      worker.on('message', msg => {
        process.stdout.write(`\x1b[36m[crew]\x1b[0m ${name} finished\n`)
      })
      return `Hired ${name} (${role}). Worker started.`
    }

    async list(): Promise<string> {
      try {
        const config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) as Record<string, { role: string; status: string }>
        return Object.entries(config).map(([n, t]) => `${n}: ${t.role} (${t.status})`).join('\n') || 'No teammates.'
      } catch { return 'No team configured.' }
    }
  }

  const crew = new Crew()

  // ── Lead tools ────────────────────────────────────────────────────────────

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
    bash:              ({ command })                  => runBash(command as string),
    read_file:         ({ path, limit })              => runRead(path as string, limit as number | undefined),
    write_file:        ({ path, content })            => runWrite(path as string, content as string),
    edit_file:         ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
    hire_teammate:     ({ name, role, prompt })       => crew.hire(name as string, role as string, prompt as string),
    list_teammates:    ()                             => crew.list(),
    send_message:      ({ to, content })              => mailbox.deliver('lead', to as string, content as string),
    read_inbox:        ()                             => mailbox.drain('lead').then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
    broadcast:         async ({ content }) => {
      try {
        const config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) as Record<string, unknown>
        for (const name of Object.keys(config)) {
          await mailbox.deliver('lead', name, content as string, 'broadcast')
        }
        return `Broadcast sent to ${Object.keys(config).length} teammates`
      } catch { return 'No team configured.' }
    },
  }

  const TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
    { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
    { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
    { name: 'hire_teammate', description: 'Hire a new teammate agent.', input_schema: { type: 'object', properties: { name: { type: 'string' }, role: { type: 'string' }, prompt: { type: 'string' } }, required: ['name', 'role', 'prompt'] } },
    { name: 'list_teammates', description: 'List all teammates and their status.', input_schema: { type: 'object', properties: {} } },
    { name: 'send_message', description: 'Send a message to a teammate.', input_schema: { type: 'object', properties: { to: { type: 'string' }, content: { type: 'string' } }, required: ['to', 'content'] } },
    { name: 'read_inbox', description: 'Read and clear your inbox.', input_schema: { type: 'object', properties: {} } },
    { name: 'broadcast', description: 'Send a message to all teammates.', input_schema: { type: 'object', properties: { content: { type: 'string' } }, required: ['content'] } },
  ]

  const SYSTEM = `You are the lead agent at ${WORKDIR}. You coordinate a team of specialist agents.
Use hire_teammate to bring in specialists, send_message to communicate, read_inbox to check replies.
Check your inbox at the start of each turn.`

  async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
    while (true) {
      // Drain lead's inbox and inject any pending messages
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
  process.stdout.write('5.1 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }
    process.stdout.write('\n5.1 >> ')
  }
  process.exit(0)
}
