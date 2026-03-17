/*
 * shared/job-queue.ts
 *
 * Background job execution via spawned subprocesses.
 * Each job runs in a separate tsx process; results are polled via temp files.
 * Introduced in lesson 4.1.
 */

import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { EventEmitter } from 'node:events'

import { execa } from 'execa'

import type { ToolDef } from './types.js'

export interface Job {
  id: string
  status: 'running' | 'completed' | 'error'
  command: string
  result?: string
}

export interface JobResult {
  jobId: string
  status: string
  command: string
  result: string
}

/**
 * Called at the top of lesson files that use background jobs.
 * When the file is spawned as a subprocess (__JOB_ID env is set),
 * runs the command, writes the result, and exits.
 */
export async function handleJobSubprocess(): Promise<void> {
  if (!process.env.__JOB_ID) return
  const id = process.env.__JOB_ID
  const command = process.env.__JOB_CMD!
  const outFile = process.env.__JOB_OUT!
  try {
    const { stdout, stderr } = await execa(command, { shell: true, timeout: 300_000 })
    writeFileSync(outFile, JSON.stringify({
      jobId: id, status: 'completed', command,
      result: ((stdout + stderr).trim() || '(no output)').slice(0, 10_000),
    }))
  } catch (err) {
    writeFileSync(outFile, JSON.stringify({
      jobId: id, status: 'error', command,
      result: (err as Error).message,
    }))
  }
  process.exit(0)
}

/**
 * Queue that runs commands in spawned subprocesses.
 * @param workdir - Working directory for locating temp files
 * @param tsxBin - Path to the tsx binary
 * @param scriptUrl - The calling file's import.meta.url (spawned as the subprocess entry)
 */
export class JobQueue extends EventEmitter {
  private jobs = new Map<string, Job>()
  private pending: JobResult[] = []

  constructor(
    private workdir: string,
    private tsxBin: string,
    private scriptUrl: string,
  ) {
    super()
  }

  enqueue(command: string): string {
    const id = crypto.randomUUID().slice(0, 8)
    const outFile = join(this.workdir, `.bg-job-${id}.json`)
    this.jobs.set(id, { id, status: 'running', command })

    const child = spawn(this.tsxBin, [fileURLToPath(this.scriptUrl)], {
      env: { ...process.env, __JOB_ID: id, __JOB_CMD: command, __JOB_OUT: outFile },
      stdio: 'ignore',
    })

    child.on('error', err => {
      const job = this.jobs.get(id)!
      job.status = 'error'
      job.result = err.message
      const result: JobResult = { jobId: id, status: 'error', command, result: err.message }
      this.pending.push(result)
      this.emit('result', result)
    })

    const poll = setInterval(() => {
      if (existsSync(outFile)) {
        clearInterval(poll)
        const result = JSON.parse(readFileSync(outFile, 'utf-8')) as JobResult
        unlinkSync(outFile)
        const job = this.jobs.get(result.jobId)!
        job.status = result.status as 'completed' | 'error'
        job.result = result.result
        this.pending.push(result)
        this.emit('result', result)
      }
    }, 500)

    return `Job ${id} started in background: ${command.slice(0, 80)}`
  }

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

export function createBackgroundTools(jobs: JobQueue): ToolDef[] {
  const backgroundRunTool: ToolDef = {
    name: 'background_run',
    description: 'Start a long-running command in a background thread. Returns a job ID immediately.',
    input_schema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
      },
      required: ['command'],
    },
    run: ({ command }) => Promise.resolve(jobs.enqueue(command as string)),
  }

  const jobStatusTool: ToolDef = {
    name: 'job_status',
    description: 'Check the status and result of a background job by ID.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
      },
      required: ['id'],
    },
    run: ({ id }) => Promise.resolve(jobs.status(id as string)),
  }

  return [backgroundRunTool, jobStatusTool]
}
