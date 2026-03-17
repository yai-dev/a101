import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Background Task Execution',
  subtitle: 'Start a slow command and keep working',
  keyInsight: 'Run slow operations in the background — the agent keeps thinking ahead',
  description: 'background_run returns a job ID immediately. The command runs in a spawned subprocess. Completed results are injected into the conversation before the next LLM call.',
  problem: 'bash waits for a command to finish before the loop continues. A build or test run can take several minutes. During that time the agent is blocked, doing nothing. You need a way to fire a slow command and continue other work while it runs.',
  sections: [
    {
      title: 'How results come back',
      list: [
        'The subprocess writes its result to a temp JSON file when the command finishes.',
        'JobQueue stores the result in a pending array.',
        'flush() is called before each LLM invocation: completed jobs are injected as context.',
      ],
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
  whatChanged: {
    from: '1.2 Tools (baseline)',
    rows: [
      { component: 'Tools', before: '4', after: '13 (all prior + background_run, job_status)' },
      { component: 'Execution model', before: 'blocking (bash waits)', after: 'non-blocking spawned subprocesses' },
      { component: 'Result delivery', before: 'immediate in-loop', after: 'flush() before next LLM call' },
    ],
  },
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
      body: 'The same file runs as both the main agent and as a subprocess. At the top, handleJobSubprocess() checks process.env.__JOB_ID — if set, it runs the command, writes the result to a temp JSON file, and exits. The rest of the file never executes in the subprocess.',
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
      body: 'The queue bridges spawned subprocesses and the main agent loop. Each enqueue call spawns a child process via spawn() with env vars (__JOB_ID, __JOB_CMD, __JOB_OUT), then polls the output file every 500ms. When the file appears, the result is read, buffered, and the temp file is cleaned up.',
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
      body: 'flush() atomically drains the pending buffer. The agent loop calls it before each LLM invocation — completed results are wrapped as user messages so the model sees them as context in its next reasoning step.',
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
      body: 'Two tools give the LLM control over background jobs. background_run fires a command and returns the job ID immediately so the agent can move on. job_status lets it check back on any job by ID.',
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
