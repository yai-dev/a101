import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '基于 JSON 文件的任务系统',
  subtitle: '持久化任务，支持依赖关系',
  keyInsight: '带顺序和依赖的文件任务图——多 Agent 协作的协调骨干',
  description: '每个任务存为 .tasks/ 下的 JSON 文件，跨重启持久化，支持依赖阻塞——完成一个任务会自动解除下游任务的阻塞状态。',
  problem: '多个 Agent 需要协作而不互相踩脚。2.1 的 todo 工具在内存里——重启后计划消失。长时间运行或多 Agent 协作，需要能持久化、可交接、且能表达依赖的任务系统。基于文件的任务图让每个 Agent 共享同一视图：哪些已完成、哪些被阻塞、哪些可认领。',
  sections: [
    {
      title: '依赖字段',
      list: [
        'blockedBy：此任务在所有列出的任务 ID 完成前不能开始。',
        'blocks：这些任务 ID 依赖于此任务（双向链接，用于级联）。',
        '完成时：任务自动从每个依赖的 blockedBy 中移除——无需外部调度器。',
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
      body: '为何用 JSON 文件而非 SQLite？无数据库依赖；每个任务自包含。多 Agent 可并发读取；按文件写入支持粗粒度锁（如 rename-to-lock），无需中心协调器。持久化：重启 Agent，计划仍在。交接：任意 Agent 可接手他人未完成的工作。',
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
      body: '完成触发解锁过程：读取每个任务文件，从 blockedBy 中移除已完成 ID，写回。blocks/blockedBy 双向链接确保我们知道要更新哪些任务。无需外部调度器——存储层自行传播变更。为何不用队列？依赖是 DAG，简单文件遍历即可处理。',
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
      body: 'Agent 需要创建、读取、列表、更新。四个工具覆盖完整生命周期。每个工具无状态——模型传入 ID 和参数，存储层负责持久化。接口保持简单，协调逻辑集中在一处。',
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
      body: 'blockedBy 和 blocks 是同一条边的两侧。使用 add_blocks 时同时更新：任务的 blocks 数组和每个依赖的 blockedBy。为何要两侧？这样解锁级联可以从已完成任务直接走到其依赖，无需扫描整个看板。O(依赖数) 而非 O(全部任务)。',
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
