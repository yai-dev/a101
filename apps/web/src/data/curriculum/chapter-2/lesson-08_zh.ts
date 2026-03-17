import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '基于 JSON 文件的任务系统',
  subtitle: '持久化任务，支持依赖关系',
  keyInsight: '带顺序和依赖的文件任务图——多 Agent 协作的协调骨干',
  description: '每个任务存为 .tasks/ 下的 JSON 文件，跨重启持久化，支持依赖阻塞——完成一个任务会自动解除下游任务的阻塞状态。',
  problem: '2.1 中的 todo 工具存在于 RAM 中——重启 Agent 计划就消失了。对于长时间运行的工作或多个 Agent 协作，你需要能持久化到磁盘、可以交接、并且能跟踪任务依赖关系的任务系统。',
  sections: [
    {
      title: '依赖字段',
      list: [
        'blockedBy：在所有列出的任务 ID 完成之前，此任务不能开始。',
        'blocks：这些任务 ID 依赖于此任务。',
        '当任务被标记为 completed 时，它会自动从每个依赖任务的 blockedBy 列表中删除自己。',
      ],
    },
    {
      title: '完成时自动解锁',
      code: {
        lang: 'typescript',
        snippet: `async update(id: number, status?: TaskStatus) {
  if (status === 'completed') await this.unblock(id)
  // unblock：遍历所有任务文件，从它们的 blockedBy 数组中删除 id
}`,
      },
    },
    {
      callout: {
        type: 'info',
        text: '这个任务系统是 5.3 中自主 Agent 用于自我分配工作的共享状态。owner: "" 且 blockedBy 为空的任务文件意味着"任何 Agent 都可以认领"。',
      },
    },
  ],
  whatChanged: {
    from: '2.1 任务清单',
    rows: [
      { component: '持久化', before: '仅内存', after: '.tasks/ 下的 JSON 文件' },
      { component: '依赖关系', before: '无', after: 'blockedBy / blocks 字段' },
      { component: '自动解锁', before: '无', after: '完成任务自动解除下游阻塞' },
      { component: '多 Agent', before: '仅单个 Agent', after: '任务可在 Agent 间共享' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 8',
    prompts: [
      '创建一个 4 步流水线：初始化数据库、创建 API、编写测试、部署',
      '将初始化任务标记为完成，观察哪些任务被解锁',
      '列出所有待处理任务及其依赖关系',
    ],
  },
  implementationSteps: [
    {
      title: '基于文件的任务看板',
      body: '将每个任务存为 JSON 文件使看板持久化——重启 Agent 后计划依然存在。每个文件独立，多个 Agent 可以同时读取看板而无需协调。',
      code: {
        lang: 'typescript',
        snippet: `interface Task {
  id: number
  subject: string
  description: string
  status: TaskStatus
  blockedBy: number[]  // task cannot start until these task IDs are completed
  blocks: number[]     // completing this task removes it from these tasks' blockedBy lists
  owner: string        // empty string = unclaimed; set to agent name when claimed
}

class TaskStore {
  constructor(private dir: string) {}

  async create(subject: string, description = ''): Promise<string> {
    let id = 1  // default for very first task
    try {
      const entries = await readdir(this.dir)
      const ids = entries.map(f => parseInt(f.replace('task_', '').replace('.json', ''))).filter(n => !isNaN(n))
      if (ids.length) id = Math.max(...ids) + 1  // increment from highest existing id
    } catch { /* dir doesn't exist yet */ }
    const task: Task = { id, subject, description, status: TASK_STATUS.Pending, blockedBy: [], blocks: [], owner: '' }
    return this.write(task)
  }
}`,
      },
    },
    {
      title: '级联完成',
      body: '一个任务完成时，应自动解除等待它的任务的阻塞。解锁过程读取每个任务文件，从其 blockedBy 列表中移除已完成的 ID，然后写回——无需外部调度器。',
      code: {
        lang: 'typescript',
        snippet: `private async unblock(completedId: number): Promise<void> {
  const entries = await readdir(this.dir)
  for (const entry of entries) {
    if (!entry.endsWith('.json')) continue
    try {
      const task = JSON.parse(await readFile(join(this.dir, entry), 'utf-8')) as Task
      if (task.blockedBy.includes(completedId)) {
        task.blockedBy = task.blockedBy.filter(id => id !== completedId)  // remove from dependency list
        await writeFile(join(this.dir, entry), JSON.stringify(task, null, 2))  // persist immediately
      }
    } catch { /* skip — task file may be locked or deleted */ }
  }
}

async update(id: number, status?: TaskStatus, ...): Promise<string> {
  const task = await this.read(id)
  if (status === TASK_STATUS.Done) await this.unblock(id)  // cascade before writing self
  // ...
}`,
      },
    },
    {
      title: '四个任务管理工具',
      body: 'Agent 需要创建任务、关联依赖、查看状态和标记完成。注册四个简单工具覆盖完整生命周期，为模型提供干净的无状态接口。',
      code: {
        lang: 'typescript',
        snippet: `task_create:   ({ subject, description })     => store.create(subject as string, description as string | undefined),
task_get:      ({ id })                       => store.get(id as number),
task_list:     ()                             => store.list(),
task_update:   ({ id, status, owner, add_blocked_by, add_blocks }) =>
  store.update(id as number, status as TaskStatus | undefined, owner as string | undefined, add_blocked_by as number[] | undefined, add_blocks as number[] | undefined),`,
      },
    },
    {
      title: '双向依赖链接',
      body: '依赖关系有两个方向：被阻塞的任务知道在等谁，阻塞方的任务知道谁在等它。创建时保持两侧同步，意味着解锁级联始终有正确的列表可以遍历。',
      code: {
        lang: 'typescript',
        snippet: `// When add_blocks is provided, bidirectional linking is set automatically
if (addBlocks?.length) {
  task.blocks = [...new Set([...task.blocks, ...addBlocks])]
  for (const depId of addBlocks) {
    try {
      const dep = await this.read(depId)
      dep.blockedBy = [...new Set([...dep.blockedBy, id])]
      await this.write(dep)
    } catch { /* ignore missing dependents */ }
  }
}`,
      },
    },
  ],
}
