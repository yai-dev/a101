import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'JSON File-based Task System',
  subtitle: 'Tasks that survive restarts and track dependencies',
  keyInsight: 'A file-based task graph with ordering and dependencies — the coordination backbone for multi-agent work',
  description: 'Each task is a JSON file in .tasks/. Tasks persist across restarts and can block each other — completing a task automatically unblocks its dependents.',
  problem: 'Multiple agents need to coordinate without stepping on each other. The todo tool (2.1) lives in RAM — restart and the plan vanishes. Long-running work or multi-agent collaboration requires tasks that persist to disk, survive handoffs, and encode dependencies. A file-based task graph gives each agent a shared view of what is done, what is blocked, and what is available to claim.',
  sections: [
    {
      title: 'Dependency fields',
      list: [
        'blockedBy: this task cannot start until all listed task IDs are completed.',
        'blocks: these task IDs depend on this task (bidirectional link for cascade).',
        'On completion: the task removes itself from every dependent\'s blockedBy — no external scheduler needed.',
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
      body: 'Why JSON files over SQLite? No database dependency; each task is a self-contained file. Multiple agents can read the board concurrently; per-file writes allow coarse-grained locking (e.g. rename-to-lock) without a central coordinator. Persistence: restart the agent, the plan survives. Handoff: any agent can pick up where another left off.',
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
      body: 'Completion triggers an unblock pass: read each task file, remove the completed ID from blockedBy, write back. The bidirectional blocks/blockedBy link ensures we know exactly which tasks to update. No external scheduler — the store itself propagates the change. Why not a queue? Because dependencies form a DAG; a simple file walk handles it.',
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
      body: 'The agent needs create, read, list, and update. Four tools cover the full lifecycle. Each tool is stateless — the model passes IDs and params; the store handles persistence. This keeps the agent interface simple and the coordination logic in one place.',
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
      body: 'blockedBy and blocks are two sides of the same edge. When add_blocks is used, we update both: the task\'s blocks array and each dependent\'s blockedBy. Why both? So the unblock cascade can walk from a completed task to its dependents without scanning the entire board. O(dependents) instead of O(all tasks).',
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
