import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Agent Team System',
  subtitle: 'Multiple agents, one shared filesystem',
  keyInsight: 'When one agent can\'t finish, delegate to persistent teammates via async mailboxes',
  description: 'Named agents run in spawned subprocesses and communicate through JSONL inbox files. Each agent has its own conversation history; only the filesystem is shared.',
  problem: 'One agent can only do one thing at a time. For large projects with parallel workstreams, you need multiple agents working simultaneously. But agents can\'t share memory — how do they coordinate?',
  sections: [
    {
      title: 'Mailbox mechanics',
      list: [
        'Each agent\'s inbox is .team/inbox/{name}.jsonl — one JSON line per message.',
        'deliver(from, to, content) appends a line to the recipient\'s file.',
        'drain(name) reads all lines and then clears the file — each message is consumed exactly once.',
      ],
    },
    {
      title: 'Lead drains its inbox each turn',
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
        text: 'Agents don\'t share memory. "Telling" an agent something means writing to its inbox file. If the file is missing or empty, the agent has no messages.',
      },
    },
  ],
  whatChanged: {
    from: '1.2 Tools (baseline)',
    rows: [
      { component: 'Agents', before: '1', after: 'lead + N teammates in subprocesses' },
      { component: 'Communication', before: 'none', after: 'file-based JSONL mailboxes' },
      { component: 'Coordination', before: 'none', after: 'lead assigns tasks via deliver()' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 13',
    prompts: [
      'Build a login module — use the coder agent to implement, reviewer to check',
      'Assign a research task to one teammate and a writing task to another',
      'Have lead coordinate three teammates on separate modules',
    ],
  },
  implementationSteps: [
    {
      title: 'File-based agent mailboxes',
      body: 'Each agent has a JSONL inbox file. Appending a JSON line delivers a message; reading and clearing the file consumes it. The filesystem is the message bus — no in-memory state, no shared objects between processes.',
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
      title: 'Spawning teammate subprocesses',
      body: 'Crew.hire() spawns a child process for each teammate and records them in a team config file. Each subprocess re-runs the same file with env vars (__TEAMMATE_NAME, __TEAMMATE_ROLE, __TEAMMATE_PROMPT, __TEAMMATE_INBOX) that trigger the teammate agent loop.',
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
      title: 'The lead\'s communication tools',
      body: 'The lead needs to send individual messages, read replies, and broadcast to all. Three tools cover these cases and keep the lead\'s HANDLERS focused on coordination rather than implementation details.',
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
      title: 'Reading the inbox before each decision',
      body: 'Draining the inbox at the start of every loop iteration means the lead always has the latest teammate reports before it calls the LLM. Messages that arrived while the lead was busy with its own tools appear as context in the next reasoning step.',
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
