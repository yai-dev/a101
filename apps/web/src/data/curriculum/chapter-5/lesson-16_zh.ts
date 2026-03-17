import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '工作树与任务隔离',
  subtitle: '每个任务一个独立分支',
  keyInsight: '每个 Agent 在自己的目录中工作——任务管理目标，工作树管理目录，通过 ID 绑定',
  description: '每个任务都有自己的 git 工作树——独立目录、独立分支。Sandbox 管理工作树生命周期，AuditLog 记录每一个事件，方便事后追溯。',
  problem: '多个 Agent 在同一目录中工作会互相覆盖更改、损坏共享状态或产生不确定的结果。没有隔离，并行 Agent 工作是不安全的。',
  sections: [
    {
      title: 'Sandbox 操作',
      list: [
        'create(taskId)：运行 git worktree add，在 index.json 中注册条目，记录事件。',
        'drop(name)：运行 git worktree remove --force，清理条目，记录 worktree.dropped 事件。',
        '每个条目存储 taskId——可以追溯"哪个任务做了这个工作"。',
      ],
    },
    {
      title: 'AuditLog 条目',
      code: {
        lang: 'typescript',
        snippet: `// 只追加的 JSONL：每个生命周期事件一行
{ event: 'worktree.created', ts: '2025-...', task: { id }, worktree: { name, branch } }
{ event: 'worktree.dropped', ts: '2025-...', worktree: { name } }`,
      },
    },
    {
      callout: {
        type: 'info',
        text: '这是最后一个构建块。持久化任务（2.4）+ 自主认领（5.3）+ 隔离分支（5.4）= 一个完整的流水线，让 Agent 可以并行工作而互不干扰。',
      },
    },
  ],
  whatChanged: {
    from: '5.3 自主 Agent',
    rows: [
      { component: '工作空间', before: '共享目录', after: '每个任务一个 git 工作树' },
      { component: '冲突风险', before: '高（共享文件）', after: '零（独立分支）' },
      { component: '审计记录', before: '无', after: '只追加的 AuditLog JSONL' },
      { component: '清理', before: '手动', after: '完成时调用 Sandbox.drop()' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 16',
    prompts: [
      '创建两个任务并为每个分配工作树',
      '并行运行两个任务，验证没有文件冲突',
      '两个任务完成后检查审计日志',
    ],
  },
  implementationSteps: [
    {
      title: '仅追加的审计日志',
      body: '每个 worktree 生命周期事件——创建、删除、失败——都以 JSON 行写入共享事件文件。日志设计为仅追加：记录发生了什么，而不覆盖过去。Agent 可以查询最近事件了解系统状态。',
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
      title: '每个任务独占一个 git worktree',
      body: 'Git worktrees 让同一仓库的多个检出在不同目录中共存，各自在独立分支上。为每个任务创建一个 worktree，并行 Agent 永远不会触及相同的文件——隔离由文件系统强制执行，而不是靠协作。',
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
      title: 'worktree → 任务的单向关联',
      body: '可追溯性是单向的：worktree → task。WtEntry 存储一个可选的 taskId，在 Sandbox.create() 调用时记录。给定任何 worktree 都能找到其任务；列出活跃 worktree 可以看到哪些任务有隔离分支。Task 接口本身没有 worktree 字段——它保持通用。清理也从 worktree 流向 task：Sandbox.drop() 可选地将关联任务标记为已完成。',
      code: {
        lang: 'typescript',
        snippet: `interface WtEntry {
  name: string; path: string; branch: string
  status: 'active' | 'kept' | 'removed'
  taskId?: number    // one-way link: worktree → task
  createdAt: number
}

// Sandbox.create records the linkage in index.json:
const entry: WtEntry = { name, path: wtPath, branch, status: 'active', taskId, createdAt: Date.now() }
index[name] = entry
await this.writeIndex(index)

// worktree_list surfaces it:
entries.map(e => \`[\${e.status}] \${e.name} → \${e.branch}\${e.taskId ? \` (task #\${e.taskId})\` : ''}\`)`,
      },
    },
    {
      title: '给 Agent 的 worktree 工具集',
      body: 'Agent 需要创建、使用和删除 worktree，而不直接操作 git。一小组工具包装 Sandbox 操作，确保每次操作都记录在审计日志中，提供对 Agent 文件系统生命周期的完整可观测性。',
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
