import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '后台任务执行',
  subtitle: '启动慢命令，继续干别的',
  keyInsight: '在后台运行慢操作——Agent 继续向前思考',
  description: 'background_run 立即返回任务 ID，命令在子进程中执行。结果在下次 LLM 调用前自动注入对话。',
  problem: 'Agent 在等待慢操作时被阻塞。一次构建或测试可能耗时数分钟——循环空转、模型无法推理、用户干等。场景是：你需要启动一个长时运行的命令，同时让 Agent 继续处理其他任务，直到结果就绪。',
  sections: [
    {
      title: '结果如何返回',
      list: [
        '子进程在命令完成时将结果写入临时 JSON 文件。',
        'JobQueue 将结果存储在 pending 数组中。',
        'flush() 在每次 LLM 调用前被调用：已完成的任务作为上下文注入。',
      ],
      body: '为何用子进程而非 worker 线程？子进程隔离运行——命令崩溃或超时不会拖垮主 Agent。同一脚本文件通过环境变量重新启动，写入结果后退出。无共享内存，无线程复杂度。',
    },
    {
      title: 'LLM 调用前 flush',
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
        text: 'Agent 可以在一轮中启动多个后台任务，然后继续处理其他事情。结果会在任务完成时作为上下文出现。',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 11',
    prompts: [
      '在后台运行测试套件，同时分析源代码',
      '启动构建，在编译时为代码库编写文档',
      '启动三个后台任务并在全部完成时汇报',
    ],
  },
  implementationSteps: [
    {
      title: '子进程入口点',
      body: '设计选择：一个文件，两种模式。主 Agent 通过设置 __JOB_ID 启动自身；子进程命中 handleJobSubprocess()，执行命令、写入结果、退出。无需单独的 worker 脚本——Agent 即自己的 worker。同一运行时、同一依赖、同一环境。',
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
      title: '任务队列',
      body: '队列将子进程执行与主循环解耦。enqueue 启动后立即返回。轮询输出文件（每 500ms）避免阻塞——子进程完成后写入，主循环在 flush() 时取回结果。无共享内存；临时文件即通信通道。',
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
      title: '将结果注入对话',
      body: '为何在每次 LLM 调用前 flush？这样模型在下一轮就能把已完成任务当作上下文——而非延迟收到。Agent 可以启动任务、做别的事，下一轮迭代时拿到结果。结果以用户消息形式注入；模型确认后继续。',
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
      title: 'Agent 工具',
      body: '两个工具赋予 LLM 控制权：background_run 触发后立即返回（Agent 可在一轮中启动多个任务）；job_status 让它在需要时查询特定任务是否完成。何时等待、何时继续，由模型决定。',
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
