import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Worktree & Task Isolation',
  subtitle: 'One git branch per task',
  keyInsight: 'Tasks define what to do; worktrees define where. One worktree per task — the filesystem enforces isolation, not agent discipline.',
  description: 'Scenario: multiple agents, parallel tasks, one repo. Solution: git worktree per task. Each agent gets a dedicated directory on its own branch. Sandbox manages create/drop; AuditLog records lifecycle for traceability.',
  problem: 'Agents sharing one filesystem create conflicts: one edits src/utils.ts while another refactors it; merge hell, lost work, or non-deterministic builds. The scenario: parallel tasks, each needing its own working copy. The solution: one git worktree per task — isolated directories, isolated branches.',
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
        text: 'The pipeline: persistent tasks (2.4) define work; autonomous agents (5.3) claim it; worktrees (5.4) give each task its own sandbox. Agents never touch the same files — isolation is structural, not cooperative.',
      },
    },
  ],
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
      body: 'Why append-only? Immutability. You never correct or delete past events — you only add. The log becomes a replayable history: which worktree was created for which task, when it was dropped. Debugging and auditing rely on this; agents can query recent events to reason about system state.',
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
      body: 'Git worktrees are first-class: multiple checkouts, one repo, each on its own branch in its own directory. One per task means each agent has a private workspace. No coordination needed — the filesystem layout guarantees isolation. Changes in worktree A never affect worktree B until merged.',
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
      body: 'Traceability is one-way: worktree knows its task, task does not know its worktree. WtEntry stores taskId at create time. This keeps Task generic (no worktree field) while allowing "which task owns this directory?" queries. Cleanup flows from worktree: drop the worktree, optionally close the task. The worktree is the lifecycle owner.',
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
      body: 'The agent reasons about tasks, not git commands. worktree_create, worktree_run, worktree_drop, worktree_list, worktree_events wrap Sandbox and AuditLog. Every action is logged; the agent can inspect recent events to understand what happened. Tools abstract git; the agent stays in task space.',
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
