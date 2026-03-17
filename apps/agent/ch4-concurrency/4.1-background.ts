/*
 * Lesson 4.1 — Background Task Execution
 *
 * background_run returns immediately with a job ID; the command runs in a Worker thread.
 * New: JobQueue extends EventEmitter; jobs.flush() injects completed results before each LLM call.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { EventEmitter } from 'node:events'
import { execa } from 'execa'

// ── Worker thread entry ───────────────────────────────────────────────────────

// When this file is loaded as a Worker, run the command and post the result back
if (!isMainThread) {
  const { id, command } = workerData as { id: string; command: string }
  execa(command, { shell: true, timeout: 300_000 })
    .then(({ stdout, stderr }) => {
      parentPort!.postMessage({
        jobId: id,
        status: 'completed',
        command,
        result: ((stdout + stderr).trim() || '(no output)').slice(0, 10_000),
      })
    })
    .catch(err => {
      parentPort!.postMessage({
        jobId: id,
        status: 'error',
        command,
        result: (err as Error).message,
      })
    })
}

// ── JobQueue ──────────────────────────────────────────────────────────────────

interface Job { id: string; status: 'running' | 'completed' | 'error'; command: string; result?: string }
interface JobResult { jobId: string; status: string; command: string; result: string }

// JobQueue uses EventEmitter — the idiomatic Node.js pattern for async notifications.
// Results are buffered internally so agentLoop can flush them at a convenient point.
class JobQueue extends EventEmitter {
  private jobs = new Map<string, Job>()
  private pending: JobResult[] = []

  enqueue(command: string): string {
    const id = crypto.randomUUID().slice(0, 8)
    this.jobs.set(id, { id, status: 'running', command })

    // Each job runs in a Worker thread; result arrives via postMessage
    const worker = new Worker(new URL(import.meta.url), { workerData: { id, command } })
    worker.on('message', (result: JobResult) => {
      const job = this.jobs.get(result.jobId)!
      job.status = result.status as 'completed' | 'error'
      job.result = result.result
      this.pending.push(result)
      this.emit('result', result)
    })
    worker.on('error', err => {
      const job = this.jobs.get(id)!
      job.status = 'error'
      job.result = err.message
      const result: JobResult = { jobId: id, status: 'error', command, result: err.message }
      this.pending.push(result)
      this.emit('result', result)
    })

    return `Job ${id} started in background: ${command.slice(0, 80)}`
  }

  // Consume all buffered results — called before each LLM invocation
  flush(): JobResult[] {
    const ready = [...this.pending]
    this.pending = []
    return ready
  }

  status(id: string): string {
    const job = this.jobs.get(id)
    if (!job) return `Error: unknown job ${id}`
    return JSON.stringify({ id: job.id, status: job.status, command: job.command, result: job.result?.slice(0, 200) })
  }
}

// ── Main thread only below this point ─────────────────────────────────────────

if (isMainThread) {
  const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
  const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
  const WORKDIR = process.cwd()
  const jobs = new JobQueue()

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
    bash:             ({ command })                  => runBash(command as string),
    read_file:        ({ path, limit })              => runRead(path as string, limit as number | undefined),
    write_file:       ({ path, content })            => runWrite(path as string, content as string),
    edit_file:        ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
    background_run:   ({ command })                  => Promise.resolve(jobs.enqueue(command as string)),
    job_status:       ({ id })                       => Promise.resolve(jobs.status(id as string)),
  }

  const TOOLS: Anthropic.Tool[] = [
    { name: 'bash', description: 'Run a shell command synchronously.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
    { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
    { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
    { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
    {
      name: 'background_run',
      description: 'Start a long-running command in a background thread. Returns a job ID immediately.',
      input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] },
    },
    {
      name: 'job_status',
      description: 'Check the status and result of a background job by ID.',
      input_schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    },
  ]

  const SYSTEM = `You are a coding agent at ${WORKDIR}.
Use background_run for long-running commands (tests, builds, installs) so you can continue other work.
Completed background jobs are automatically reported to you before each response.`

  async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
    while (true) {
      // Flush completed background jobs and inject them into the conversation
      const ready = jobs.flush()
      if (ready.length) {
        const summary = ready.map(r => `[job:${r.jobId}] ${r.status}: ${r.result.slice(0, 500)}`).join('\n')
        process.stdout.write(`\x1b[36m[background results]\x1b[0m\n${summary}\n`)
        messages.push({ role: 'user', content: `<background-results>\n${summary}\n</background-results>` })
        messages.push({ role: 'assistant', content: 'Noted background results.' })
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
  process.stdout.write('4.1 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }
    process.stdout.write('\n4.1 >> ')
  }
  process.exit(0)
}
