import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Agent 团队系统',
  subtitle: '多 Agent，共享文件系统',
  keyInsight: '当单个 Agent 无法完成时，通过异步邮箱委托给持久化队友',
  description: '命名 Agent 各自运行在子进程中，通过 JSONL 收件箱文件通信。每个 Agent 有自己的对话历史，共享的只有文件系统。',
  problem: '一个 Agent 一次只能做一件事。对于有并行工作流的大型项目，你需要多个 Agent 同时工作。但 Agent 不能共享内存——它们如何协调？',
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
        text: 'Agent 之间不共享内存。"告诉"一个 Agent 某事意味着向其收件箱文件写入内容。如果文件缺失或为空，该 Agent 没有任何消息。',
      },
    },
  ],
  whatChanged: {
    from: '1.2 工具系统（基准）',
    rows: [
      { component: 'Agent 数量', before: '1', after: 'lead + N 队员（子进程）' },
      { component: '通信', before: '无', after: '基于文件的 JSONL 邮箱' },
      { component: '协调', before: '无', after: 'lead 通过 deliver() 分配任务' },
    ],
  },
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
      body: '每个 Agent 有一个 JSONL 收件箱文件。追加一行 JSON 即发送消息；读取并清空文件即消费消息。文件系统就是消息总线——进程间无共享内存，无共享对象。',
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
      body: 'Crew.hire() 为每个队员生成一个子进程，并将其记录到团队配置文件中。每个子进程以环境变量（__TEAMMATE_NAME、__TEAMMATE_ROLE、__TEAMMATE_PROMPT、__TEAMMATE_INBOX）重新运行同一文件，触发队友 Agent 循环。',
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
      body: 'Lead 需要发送单条消息、读取回复和向所有人广播。三个工具覆盖这些场景，让 HANDLERS 专注于协调逻辑，而非实现细节。',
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
      body: '在每次循环迭代开始时消费收件箱，意味着 lead 在调用 LLM 前始终掌握队员的最新汇报。lead 忙于自己工具时到达的消息，会作为上下文出现在下一个推理步骤中。',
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
