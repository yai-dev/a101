import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Background Task Execution',
  subtitle: 'Start a slow command and keep working',
  keyInsight: 'Run slow operations in the background — the agent keeps thinking ahead',
  description: 'background_run returns a job ID immediately. The command runs in a spawned subprocess. Completed results are injected into the conversation before the next LLM call.',
  problem: 'The agent blocks while waiting for slow operations. A build or test run can take minutes — the loop sits idle, the model cannot reason, and the user waits. The scenario: you need to start a long-running command and keep the agent working on other tasks until the result is ready.',
  sections: [
    {
      title: 'How results come back',
      list: [
        'The subprocess writes its result to a temp JSON file when the command finishes.',
        'JobQueue stores the result in a pending array.',
        'flush() is called before each LLM invocation: completed jobs are injected as context.',
      ],
      body: 'Why subprocess instead of a worker thread? Subprocesses run in isolation — a crash or timeout in the command does not kill the main agent. The same script file is re-spawned with env vars; it exits after writing the result. No shared memory, no threading complexity.',
    },
    {
      title: 'Flush before LLM call',
      code: {
        lang: 'typescript',
        snippet: `const ready = jobs.flush()
if (ready.length) {
  const summary = ready.map(r => \`[job:\${r.jobId}] \${r.status}: \${r.result.slice(0, 500)}\`).join('\\n')
  messages.push({ role: 'user',      content: \`<background-results>\\n\${summary}\\n</background-results>\` })
  messages.push({ role: 'assistant', content: 'Noted background results.' })
}`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: 'The agent can start several background jobs in one turn, then work on other things. Results will appear as context whenever the jobs finish.',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 11',
    prompts: [
      'Run the test suite in the background while you analyze the source code',
      'Start a build and document the codebase while it compiles',
      'Launch three background jobs and report when all complete',
    ],
  },
  implementationSteps: [
    {
      title: 'The subprocess entry point',
      body: 'Design choice: one file, two modes. The main agent spawns itself with __JOB_ID set; the child hits handleJobSubprocess(), runs the command, writes the result, and exits. No separate worker script — the agent is its own worker. Same runtime, same dependencies, same environment.',
      code: {
        lang: 'typescript',
        snippet: `// Subprocess entry point — the same file is re-spawned as a child process
export async function handleJobSubprocess(): Promise<void> {
  if (!process.env.__JOB_ID) return  // not a subprocess — continue to main agent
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
      jobId: id, status: 'error', command, result: (err as Error).message,
    }))
  }
  process.exit(0)  // subprocess done — never reaches bootstrap()
}`,
      },
    },
    {
      title: 'The job queue',
      body: 'The queue decouples subprocess execution from the main loop. enqueue spawns and returns immediately. Polling the output file (every 500ms) avoids blocking — the child writes when done, the main loop picks up results when flush() runs. No shared memory; the temp file is the communication channel.',
      code: {
        lang: 'typescript',
        snippet: `class JobQueue extends EventEmitter {
  private jobs = new Map<string, Job>()
  private pending: JobResult[] = []  // completed results waiting to be flushed

  enqueue(command: string): string {
    const id = crypto.randomUUID().slice(0, 8)
    const outFile = join(this.workdir, \`.bg-job-\${id}.json\`)
    this.jobs.set(id, { id, status: 'running', command })

    // Spawn a child process — the same file re-runs, hits handleJobSubprocess(), and exits
    const child = spawn(this.tsxBin, [fileURLToPath(this.scriptUrl)], {
      env: { ...process.env, __JOB_ID: id, __JOB_CMD: command, __JOB_OUT: outFile },
      stdio: 'ignore',
    })

    // Poll the output file every 500ms until the subprocess writes its result
    const poll = setInterval(() => {
      if (existsSync(outFile)) {
        clearInterval(poll)
        const result = JSON.parse(readFileSync(outFile, 'utf-8')) as JobResult
        unlinkSync(outFile)  // clean up temp file
        const job = this.jobs.get(result.jobId)!
        job.status = result.status as 'completed' | 'error'
        job.result = result.result
        this.pending.push(result)  // buffer until flush() is called
        this.emit('result', result)
      }
    }, 500)

    return \`Job \${id} started in background: \${command.slice(0, 80)}\`
  }
}`,
      },
    },
    {
      title: 'Flushing results into the conversation',
      body: 'Why flush before each LLM call? So the model sees completed jobs as context in its next turn — not after a delay. The agent can start a job, do other work, then on the next iteration get the result. Results are injected as user messages; the model acknowledges and continues.',
      code: {
        lang: 'typescript',
        snippet: `// Consume all buffered results — called before each LLM invocation
flush(): JobResult[] {
  const ready = [...this.pending]
  this.pending = []
  return ready
}

// In the agent loop — flush at the top of every iteration
const ready = jobs.flush()
if (ready.length) {
  const summary = ready.map(r => \`[job:\${r.jobId}] \${r.status}: \${r.result.slice(0, 500)}\`).join('\\n')
  messages.push({ role: 'user', content: \`<background-results>\\n\${summary}\\n</background-results>\` })
  messages.push({ role: 'assistant', content: 'Noted background results.' })
}`,
      },
    },
    {
      title: 'The agent tools',
      body: 'Two tools give the LLM control: background_run fires and returns immediately (the agent can start multiple jobs in one turn); job_status lets it poll when it needs to know if a specific job is done. The model decides when to wait and when to move on.',
      code: {
        lang: 'typescript',
        snippet: `const backgroundRunTool: ToolDef = {
  name: 'background_run',
  description: 'Start a long-running command in a background process. Returns a job ID immediately.',
  input_schema: {
    type: 'object',
    properties: { command: { type: 'string' } },
    required: ['command'],
  },
  run: ({ command }) => Promise.resolve(jobs.enqueue(command as string)),
}

const jobStatusTool: ToolDef = {
  name: 'job_status',
  description: 'Check the status and result of a background job by ID.',
  input_schema: {
    type: 'object',
    properties: { id: { type: 'string' } },
    required: ['id'],
  },
  run: ({ id }) => Promise.resolve(jobs.status(id as string)),
}`,
      },
    },
  ],
}
