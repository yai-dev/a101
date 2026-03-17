import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '工作树与任务隔离',
  subtitle: '每个任务一个独立分支',
  keyInsight: '任务定义做什么，工作树定义在哪做。每个任务一个 worktree——隔离由文件系统保证，而非 Agent 自律。',
  description: '场景：多 Agent、并行任务、单一仓库。方案：每个任务一个 git worktree。每个 Agent 获得独立目录、独立分支。Sandbox 管理创建/删除；AuditLog 记录生命周期便于追溯。',
  problem: 'Agent 共享同一文件系统会产生冲突：一个在改 src/utils.ts，另一个在重构它；合并地狱、丢失修改或不确定的构建。场景：并行任务，每个需要自己的 working copy。方案：每个任务一个 git worktree——独立目录、独立分支。',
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
        text: '流水线：持久化任务（2.4）定义工作；自主 Agent（5.3）认领；worktree（5.4）为每个任务提供沙箱。Agent 永不触及彼此文件——隔离是结构性的，而非协作性的。',
      },
    },
  ],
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
      body: '为何仅追加？不可变性。从不修改或删除过去的记录——只追加。日志成为可回放的历史：哪个 worktree 为哪个任务创建、何时被删除。调试与审计依赖于此；Agent 可查询最近事件以理解系统状态。',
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
      body: 'Git worktree 是原生能力：多个检出、一个仓库、各自在独立分支、独立目录。每个任务一个则每个 Agent 拥有私有工作区。无需协调——文件系统布局保证隔离。worktree A 的修改在合并前不会影响 worktree B。',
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
      body: '可追溯性是单向的：worktree 知道其 task，task 不知道其 worktree。WtEntry 在创建时存储 taskId。这样 Task 保持通用（无 worktree 字段），同时支持「这个目录属于哪个任务？」的查询。清理从 worktree 发起：删除 worktree，可选地关闭 task。worktree 是生命周期的主人。',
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
      body: 'Agent 在任务层面推理，而非 git 命令。worktree_create、worktree_run、worktree_drop、worktree_list、worktree_events 封装 Sandbox 和 AuditLog。每次操作都记录；Agent 可查询最近事件以理解发生了什么。工具抽象 git；Agent 停留在任务空间。',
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
