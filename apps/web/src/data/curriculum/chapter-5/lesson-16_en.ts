import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Worktree & Task Isolation',
  subtitle: 'One git branch per task',
  keyInsight: 'Each agent works in its own directory — tasks manage goals, worktrees manage directories, bound by ID',
  description: 'Each task gets its own git worktree — an isolated directory on a separate branch. Sandbox manages worktree lifecycle; AuditLog records every event so you can trace what happened.',
  problem: 'Multiple agents working in the same directory will overwrite each other\'s changes, corrupt shared state, or produce non-deterministic results. Without isolation, parallel agent work is unsafe.',
  sections: [
    {
      title: 'Sandbox operations',
      list: [
        'create(taskId): runs git worktree add, registers the entry in index.json, logs the event.',
        'drop(name): runs git worktree remove --force, cleans up the entry, logs worktree.dropped.',
        'Each entry stores taskId — so you can trace "which task did this work?"',
      ],
    },
    {
      title: 'AuditLog entry',
      code: {
        lang: 'typescript',
        snippet: `// Append-only JSONL: one line per lifecycle event
{ event: 'worktree.created', ts: '2025-...', task: { id }, worktree: { name, branch } }
{ event: 'worktree.dropped', ts: '2025-...', worktree: { name } }`,
      },
    },
    {
      callout: {
        type: 'info',
        text: 'This is the final building block. Persistent tasks (2.4) + autonomous claiming (5.3) + isolated branches (5.4) = a complete pipeline where agents work in parallel without stepping on each other.',
      },
    },
  ],
  whatChanged: {
    from: '5.3 Autonomous Agents',
    rows: [
      { component: 'Workspace', before: 'shared directory', after: 'git worktree per task' },
      { component: 'Conflict risk', before: 'high (shared files)', after: 'zero (separate branches)' },
      { component: 'Audit trail', before: 'none', after: 'append-only AuditLog JSONL' },
      { component: 'Cleanup', before: 'manual', after: 'Sandbox.drop() on completion' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 16',
    prompts: [
      'Create two tasks and allocate a worktree for each',
      'Run both tasks in parallel and verify no file conflicts',
      'Check the audit log after both tasks complete',
    ],
  },
  implementationSteps: [
    {
      title: 'An append-only audit log',
      body: 'Every worktree lifecycle event — created, removed, failed — is written as a JSON line to a shared events file. The log is append-only by design: it records what happened without overwriting the past. Agents can query recent events to understand system state.',
      code: {
        lang: 'typescript',
        snippet: `class AuditLog {
  async record(event: string, task?: Partial<Task>, worktree?: Partial<WtEntry>, error?: string): Promise<void> {
    await mkdir(WORKTREES_DIR, { recursive: true })
    const entry = { event, ts: new Date().toISOString(), task, worktree, error }
    await appendFile(EVENTS_FILE, JSON.stringify(entry) + '\\n')
  }

  async recent(limit = 20): Promise<string> {
    if (!existsSync(EVENTS_FILE)) return '(no events)'
    try {
      const lines = (await readFile(EVENTS_FILE, 'utf-8')).trim().split('\\n').filter(Boolean)
      return lines.slice(-limit).join('\\n') || '(no events)'
    } catch { return '(no events)' }
  }
}`,
      },
    },
    {
      title: 'A git worktree per task',
      body: 'Git worktrees let multiple checkouts of the same repository coexist in different directories, each on its own branch. Creating one per task means parallel agents never touch the same files — isolation is enforced by the filesystem, not by cooperation.',
      code: {
        lang: 'typescript',
        snippet: `async create(name: string, taskId?: number, baseRef = 'HEAD'): Promise<string> {
  if (!/^[\\w-]+$/.test(name)) return 'Error: name must contain only letters, numbers, hyphens, underscores'
  const wtPath = join(WORKTREES_DIR, name)
  const branch = \`wt/\${name}\`  // branch name is derived from worktree name — keeps things traceable

  await execa('git', ['worktree', 'add', '-b', branch, wtPath, baseRef], { cwd: WORKDIR })
  // creates an isolated directory on a new branch — changes here don't affect other worktrees

  const entry: WtEntry = { name, path: wtPath, branch, status: 'active', taskId, createdAt: Date.now() }
  const index = await this.readIndex()
  index[name] = entry
  await this.writeIndex(index)  // persist entry so worktree_list and audit can reference it

  await this.log.record('worktree.created', taskId ? { id: taskId } : undefined, entry)
  return \`Worktree '\${name}' created at \${wtPath} (branch: \${branch})\${taskId ? \`, linked to task #\${taskId}\` : ''}\`
}`,
      },
    },
    {
      title: 'Worktree-to-task linkage',
      body: 'Traceability runs one way: worktree \u2192 task. The WtEntry stores an optional taskId, recorded when Sandbox.create() is called. Given any worktree you can find its task; listing active worktrees shows which tasks have isolated branches. The Task interface itself has no worktree field \u2014 it stays generic. Cleanup also flows from worktree to task: Sandbox.drop() can optionally mark the linked task as completed.',
      code: {
        lang: 'typescript',
        snippet: `interface WtEntry {
  name: string; path: string; branch: string
  status: 'active' | 'kept' | 'removed'
  taskId?: number    // one-way link: worktree \u2192 task
  createdAt: number
}

// Sandbox.create records the linkage in index.json:
const entry: WtEntry = { name, path: wtPath, branch, status: 'active', taskId, createdAt: Date.now() }
index[name] = entry
await this.writeIndex(index)

// worktree_list surfaces it:
entries.map(e => \`[\${e.status}] \${e.name} \u2192 \${e.branch}\${e.taskId ? \` (task #\${e.taskId})\` : ''}\`)`,
      },
    },
    {
      title: 'Worktree tools for the agent',
      body: 'The agent needs to create, use, and remove worktrees without touching git directly. A small set of tools wraps the Sandbox operations and ensures every action is recorded in the audit log, giving full observability over the agent\'s filesystem lifecycle.',
      code: {
        lang: 'typescript',
        snippet: `worktree_create:   ({ name, task_id, base_ref }) => sandbox.create(name as string, task_id as number | undefined, base_ref as string | undefined),
worktree_run:      ({ name, command })           => sandbox.run(name as string, command as string),
worktree_drop:     ({ name, force, close_task }) => sandbox.drop(name as string, force as boolean | undefined, close_task as boolean | undefined),
worktree_keep:     ({ name })                    => sandbox.keep(name as string),
worktree_list:     ()                            => sandbox.list(),
worktree_events:   ({ limit })                   => auditLog.recent(limit as number | undefined),`,
      },
    },
  ],
}
