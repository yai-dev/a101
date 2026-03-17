import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'JSON File-based Task System',
  subtitle: 'Tasks that survive restarts and track dependencies',
  keyInsight: 'A file-based task graph with ordering and dependencies — the coordination backbone for multi-agent work',
  description: 'Each task is a JSON file in .tasks/. Tasks persist across restarts and can block each other — completing a task automatically unblocks its dependents.',
  problem: 'The todo tool in 2.1 lives in RAM — restart the agent and the plan is gone. For long-running work or multiple agents collaborating, you need tasks that persist to disk, can be handed off, and track which tasks depend on which.',
  sections: [
    {
      title: 'Dependency fields',
      list: [
        'blockedBy: this task cannot start until all listed task IDs are completed.',
        'blocks: these task IDs depend on this task.',
        'When a task is marked completed, it removes itself from every dependent\'s blockedBy list automatically.',
      ],
    },
    {
      title: 'Auto-unblock on completion',
      code: {
        lang: 'typescript',
        snippet: `async update(id: number, status?: TaskStatus) {
  if (status === 'completed') await this.unblock(id)
  // unblock: walks all task files, removes id from their blockedBy arrays
}`,
      },
    },
    {
      callout: {
        type: 'info',
        text: 'This task system is the shared state that autonomous agents in 5.3 will use to self-assign work. A task file with owner: "" and empty blockedBy means "available for any agent to claim."',
      },
    },
  ],
  whatChanged: {
    from: '2.1 ToDo',
    rows: [
      { component: 'Persistence', before: 'in-memory only', after: 'JSON files in .tasks/' },
      { component: 'Dependencies', before: 'none', after: 'blockedBy / blocks fields' },
      { component: 'Auto-unblock', before: 'none', after: 'completing a task unblocks dependents' },
      { component: 'Multi-agent', before: 'single agent only', after: 'tasks can be shared between agents' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 8',
    prompts: [
      'Create a 4-task pipeline: setup DB, create API, write tests, deploy',
      'Mark the setup task as complete and see which tasks unblock',
      'List all pending tasks and their dependencies',
    ],
  },
  implementationSteps: [
    {
      title: 'A file-based task board',
      body: 'Storing each task as a JSON file makes the board persistent — restart the agent and the plan survives. Each file is independent, so multiple agents can read the board simultaneously without coordination.',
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
      title: 'Cascading completion',
      body: 'When a task completes, it should automatically unblock anything that was waiting for it. The unblock pass reads every task file, removes the completed ID from their blockedBy lists, and writes them back — no external scheduler needed.',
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
      title: 'Four task management tools',
      body: 'The agent needs to create tasks, link dependencies, check status, and mark completion. Registering four simple tools covers the full lifecycle and gives the model a clean, stateless interface to the board.',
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
      title: 'Bidirectional dependency linking',
      body: 'A dependency has two sides: the blocked task knows who it is waiting for, and the blocking task knows who is waiting for it. Keeping both sides in sync during creation means the unblock cascade always has the right list to walk.',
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
