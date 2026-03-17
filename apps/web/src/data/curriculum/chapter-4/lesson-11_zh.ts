import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '后台任务执行',
  subtitle: '启动慢命令，继续干别的',
  keyInsight: '在后台运行慢操作——Agent 继续向前思考',
  description: 'background_run 立即返回任务 ID，命令在子进程中执行。结果在下次 LLM 调用前自动注入对话。',
  problem: 'bash 在继续循环之前等待命令完成。一次构建或测试可能需要几分钟。在那段时间里 Agent 被阻塞，什么都做不了。你需要一种能触发慢命令并在它运行时继续其他工作的方式。',
  sections: [
    {
      title: '结果如何返回',
      list: [
        '子进程在命令完成时将结果写入临时 JSON 文件。',
        'JobQueue 将结果存储在 pending 数组中。',
        'flush() 在每次 LLM 调用前被调用：已完成的任务作为上下文注入。',
      ],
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
  whatChanged: {
    from: '1.2 工具系统（基准）',
    rows: [
      { component: '工具数量', before: '4', after: '13（含全部前课工具 + background_run、job_status）' },
      { component: '执行模型', before: '阻塞（bash 等待）', after: '非阻塞子进程' },
      { component: '结果传递', before: '循环内即时', after: 'flush() 在下次 LLM 调用前' },
    ],
  },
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
      body: '同一个文件既作为主 Agent 运行，也作为子进程运行。顶部的 handleJobSubprocess() 检查 process.env.__JOB_ID——如果存在，就执行命令，将结果写入临时 JSON 文件，然后退出。文件的其余部分在子进程中不会执行。',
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
      body: '队列连接子进程和主 Agent 循环。每次 enqueue 调用通过 spawn() 生成一个子进程，传入环境变量（__JOB_ID、__JOB_CMD、__JOB_OUT），然后每 500ms 轮询输出文件。文件出现后，读取结果，缓冲到 pending[]，并清理临时文件。',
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
      body: 'flush() 原子性地清空 pending 缓冲区。Agent 循环在每次 LLM 调用前调用它——已完成的结果被包装为用户消息，使模型在下一个推理步骤中看到它们。',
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
      body: '两个工具让 LLM 控制后台任务。background_run 触发命令并立即返回任务 ID，Agent 可以继续做别的。job_status 通过 ID 查询任意任务的状态。',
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
