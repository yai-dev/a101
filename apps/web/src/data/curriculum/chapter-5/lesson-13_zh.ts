import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Agent 团队系统',
  subtitle: '多 Agent，共享文件系统',
  keyInsight: '文件系统即消息总线——无需中间件，无需共享内存。Agent 通过向彼此的收件箱文件追加消息来协调。',
  description: '多 Agent 系统，每个 Agent 独立进程运行。通信基于文件：JSONL 收件箱、发送即追加、读取即清空。架构可扩展，因为没有任何内存共享。',
  problem: 'Agent 必须协作分工，却运行在彼此隔离的进程中，没有共享内存。它们如何通信？内存队列需要单一运行时；WebSocket 需要中间件。答案在于更底层的原语：持久化、进程无关的邮箱。',
  sections: [
    {
      title: '邮箱机制',
      list: [
        '每个 Agent 的收件箱是 .team/inbox/{name}.jsonl——每条消息一行 JSON。',
        'deliver(from, to, content) 向接收者的文件追加一行。',
        'drain(name) 读取所有行然后清空文件——每条消息只被消费一次。',
      ],
    },
    {
      title: 'Lead 每轮清空自己的收件箱',
      code: {
        lang: 'typescript',
        snippet: `const inbox = await mailbox.drain('lead')
for (const msg of inbox) {
  messages.push({ role: 'user', content: \`Message from \${msg.from}: \${msg.content}\` })
  messages.push({ role: 'assistant', content: 'Acknowledged.' })
}`,
      },
    },
    {
      callout: {
        type: 'info',
        text: '文件系统即消息总线。无 broker、无共享运行时——只追加、只消费。Agent 可独立启停；消息在重启后依然存在。',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 13',
    prompts: [
      '构建登录模块——用 coder agent 实现，reviewer 检查',
      '给一个队员分配研究任务，给另一个分配写作任务',
      '让 lead 协调三个队员各负责独立模块',
    ],
  },
  implementationSteps: [
    {
      title: '基于文件的 Agent 邮箱',
      body: '为何用文件而非 WebSocket 或内存队列？Agent 运行在独立进程中——常被 spawn、常短生命周期。基于文件的收件箱在进程重启后仍存在，无需 broker，跨语言、跨运行时通用。JSONL（每行一个 JSON）提供结构化消息且无需解析整块数据；追加写入在 POSIX 上是原子的。',
      code: {
        lang: 'typescript',
        snippet: `class Mailbox {
  constructor(private inboxDir: string) {}

  private inboxPath(name: string): string {
    return join(this.inboxDir, \`\${name}.jsonl\`)
  }

  async deliver(from: string, to: string, content: string, type = 'message'): Promise<string> {
    const msg: AgentMsg = { from, to, type, content, ts: Date.now() }
    await mkdir(this.inboxDir, { recursive: true })
    await appendFile(this.inboxPath(to), JSON.stringify(msg) + '\\n')  // JSONL: one message per line
    return \`Message delivered to \${to}\`
  }

  async drain(name: string): Promise<AgentMsg[]> {
    const path = this.inboxPath(name)
    if (!existsSync(path)) return []  // no inbox file = no messages
    try {
      const raw = await readFile(path, 'utf-8')
      await writeFile(path, '')  // clear after reading — each message consumed exactly once
      return raw.trim().split('\\n').filter(Boolean).map(line => JSON.parse(line) as AgentMsg)
    } catch { return [] }
  }
}`,
      },
    },
    {
      title: '生成队友子进程',
      body: '每个队员在独立进程中运行——隔离是设计目标。Crew.hire() 启动子进程，子进程以环境变量（__TEAMMATE_NAME、__TEAMMATE_ROLE 等）重新执行同一脚本，从而启动队友循环。团队配置文件是共享注册表：lead 通过读取它发现成员，而非进程内引用。',
      code: {
        lang: 'typescript',
        snippet: `class Crew {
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
    child.on('exit', () => process.stdout.write(\`\\x1b[36m[crew]\\x1b[0m \${name} finished\\n\`))
    return \`Hired \${name} (\${role}). Subprocess started.\`
  }
}`,
      },
    },
    {
      title: 'Lead 的通信工具集',
      body: 'Lead 通过工具协调，而非直接调用。send_message、read_inbox、broadcast 封装了邮箱——LLM 只需理解「让 X 做 Y」，不必知道 JSONL 或文件路径。这样 agent 循环保持通用；只有工具实现是团队感知的。',
      code: {
        lang: 'typescript',
        snippet: `hire_teammate:  ({ name, role, prompt })       => crew.hire(name as string, role as string, prompt as string),
send_message:   ({ to, content })              => mailbox.deliver('lead', to as string, content as string),
read_inbox:     ()                             => mailbox.drain('lead').then(msgs => msgs.length ? JSON.stringify(msgs, null, 2) : '(empty inbox)'),
broadcast:      async ({ content }) => {
  const config = JSON.parse(await readFile(TEAM_CONFIG, 'utf-8')) as Record<string, unknown>
  for (const name of Object.keys(config)) {
    await mailbox.deliver('lead', name, content as string, 'broadcast')
  }
  return \`Broadcast sent to \${Object.keys(config).length} teammates\`
},`,
      },
    },
    {
      title: '每次决策前读取收件箱',
      body: '为何轮询（每轮 drain）而非事件驱动？Agent 循环本质上是回合制——调用 LLM、获取工具、执行、重复。没有可中断的事件循环。在循环开始时 drain 会把所有待处理消息批量纳入下一推理步骤；lead 不会漏掉汇报，因为它总是在决策前读取。',
      code: {
        lang: 'typescript',
        snippet: `async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    // Drain lead's inbox and inject any pending messages
    const inbox = await mailbox.drain('lead')
    for (const msg of inbox) {
      process.stdout.write(\`\\x1b[36m[inbox]\\x1b[0m from \${msg.from}: \${msg.content.slice(0, 100)}\\n\`)
      messages.push({ role: 'user', content: \`Message from \${msg.from}: \${msg.content}\` })
      messages.push({ role: 'assistant', content: 'Acknowledged.' })
    }

    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: API_TOOLS, max_tokens: 8000 })
    // ...
  }
}`,
      },
    },
  ],
}
