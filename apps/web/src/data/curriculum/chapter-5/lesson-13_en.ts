import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Agent Team System',
  subtitle: 'Multiple agents, one shared filesystem',
  keyInsight: 'The filesystem is the message bus — no broker, no shared memory. Agents coordinate by appending to each other\'s inbox files.',
  description: 'A multi-agent system where each agent runs in its own process. Communication is file-based: JSONL inboxes, append-on-send, drain-on-read. The architecture scales because nothing is in-memory shared.',
  problem: 'Agents must coordinate to divide work, yet they run in separate processes with no shared memory. How do they talk to each other? In-memory queues require a single runtime; websockets need a broker. The answer lies in a simpler primitive: durable, process-agnostic mailboxes.',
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
        text: 'The filesystem is the message bus. No broker, no shared runtime — just append and drain. Agents can start and stop independently; messages persist across restarts.',
      },
    },
  ],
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
      body: 'Why files over websockets or in-memory queues? Agents run in separate processes — often spawned, often short-lived. A file-based inbox survives process restarts, requires no broker, and works across any language or runtime. JSONL (one JSON object per line) gives structured messages without parsing a giant blob; append-only writes are atomic on POSIX.',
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
      body: 'Each teammate runs in its own process — isolation by design. Crew.hire() spawns a child that re-executes the same script with env vars (__TEAMMATE_NAME, __TEAMMATE_ROLE, etc.) to bootstrap the teammate loop. The team config file is the shared registry: the lead discovers who exists by reading it, not by in-process references.',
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
      body: 'The lead coordinates via tools, not direct calls. send_message, read_inbox, and broadcast abstract the mailbox — the LLM reasons about "tell X to do Y" without knowing about JSONL or file paths. This keeps the agent loop generic; only the tool implementations are team-aware.',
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
      body: 'Why poll (drain each turn) instead of event-driven? The agent loop is inherently turn-based — it calls the LLM, gets tools, runs them, repeats. There is no event loop to interrupt. Draining at loop start batches all pending messages into the next reasoning step; the lead never misses a report because it always reads before deciding.',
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
