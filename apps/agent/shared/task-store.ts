/*
 * shared/task-store.ts
 *
 * Persistent task storage as individual JSON files in .tasks/.
 * Supports dependency graph (blockedBy/blocks) — completing a task
 * automatically unblocks its dependents.
 * Introduced in lesson 2.4.
 */

import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'

import type { ToolDef } from './types.js'

export const TASK_STATUS = { Pending: 'pending', Active: 'in_progress', Done: 'completed' } as const
export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS]

export interface Task {
  id: number
  subject: string
  description: string
  status: TaskStatus
  blockedBy: number[]
  blocks: number[]
  owner: string
}

export class TaskStore {
  constructor(private dir: string) {}

  private filePath(id: number): string {
    return join(this.dir, `task_${id}.json`)
  }

  private async read(id: number): Promise<Task> {
    const raw = await readFile(this.filePath(id), 'utf-8')
    return JSON.parse(raw) as Task
  }

  private async write(task: Task): Promise<string> {
    await mkdir(this.dir, { recursive: true })
    await writeFile(this.filePath(task.id), JSON.stringify(task, null, 2))
    return JSON.stringify(task, null, 2)
  }

  async create(subject: string, description = ''): Promise<string> {
    let id = 1
    try {
      const entries = await readdir(this.dir)
      const ids = entries
        .map(f => parseInt(f.replace('task_', '').replace('.json', '')))
        .filter(n => !isNaN(n))
      if (ids.length) id = Math.max(...ids) + 1
    } catch { /* dir doesn't exist yet */ }
    const task: Task = { id, subject, description, status: TASK_STATUS.Pending, blockedBy: [], blocks: [], owner: '' }
    return this.write(task)
  }

  async get(id: number): Promise<string> {
    try {
      return JSON.stringify(await this.read(id), null, 2)
    } catch (e) {
      return `Error: ${(e as Error).message}`
    }
  }

  async update(id: number, status?: TaskStatus, owner?: string, addBlockedBy?: number[], addBlocks?: number[]): Promise<string> {
    try {
      const task = await this.read(id)
      if (status) {
        task.status = status
        if (status === TASK_STATUS.Done) await this.unblock(id)
      }
      if (owner !== undefined) task.owner = owner
      if (addBlockedBy?.length) {
        task.blockedBy = [...new Set([...task.blockedBy, ...addBlockedBy])]
      }
      if (addBlocks?.length) {
        task.blocks = [...new Set([...task.blocks, ...addBlocks])]
        for (const depId of addBlocks) {
          try {
            const dep = await this.read(depId)
            dep.blockedBy = [...new Set([...dep.blockedBy, id])]
            await this.write(dep)
          } catch { /* ignore missing dependents */ }
        }
      }
      return this.write(task)
    } catch (e) {
      return `Error: ${(e as Error).message}`
    }
  }

  private async unblock(completedId: number): Promise<void> {
    try {
      const entries = await readdir(this.dir)
      for (const entry of entries) {
        if (!entry.endsWith('.json')) continue
        try {
          const task = JSON.parse(await readFile(join(this.dir, entry), 'utf-8')) as Task
          if (task.blockedBy.includes(completedId)) {
            task.blockedBy = task.blockedBy.filter(id => id !== completedId)
            await writeFile(join(this.dir, entry), JSON.stringify(task, null, 2))
          }
        } catch { /* skip */ }
      }
    } catch { /* dir doesn't exist */ }
  }

  async list(): Promise<string> {
    try {
      const entries = await readdir(this.dir)
      const tasks: Task[] = []
      for (const entry of entries) {
        if (!entry.endsWith('.json')) continue
        try {
          tasks.push(JSON.parse(await readFile(join(this.dir, entry), 'utf-8')) as Task)
        } catch { /* skip */ }
      }
      tasks.sort((a, b) => a.id - b.id)
      if (!tasks.length) return 'No tasks.'
      const ICON: Record<TaskStatus, string> = { pending: '[ ]', in_progress: '[>]', completed: '[x]' }
      return tasks.map(t => {
        const blocked = t.blockedBy.length ? ` (blocked by: ${t.blockedBy.join(', ')})` : ''
        return `${ICON[t.status]} #${t.id}: ${t.subject}${blocked}`
      }).join('\n')
    } catch {
      return 'No tasks.'
    }
  }
}

export function createTaskStoreTools(store: TaskStore): ToolDef[] {
  const taskCreateTool: ToolDef = {
    name: 'task_create',
    description: 'Create a new persistent task.',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        description: { type: 'string' },
      },
      required: ['subject'],
    },
    run: ({ subject, description }) => store.create(subject as string, description as string | undefined),
  }

  const taskGetTool: ToolDef = {
    name: 'task_get',
    description: 'Get a task by ID.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
      },
      required: ['id'],
    },
    run: ({ id }) => store.get(id as number),
  }

  const taskListTool: ToolDef = {
    name: 'task_list',
    description: 'List all persistent tasks with their status.',
    input_schema: {
      type: 'object',
      properties: {},
    },
    run: () => store.list(),
  }

  const taskUpdateTool: ToolDef = {
    name: 'task_update',
    description: 'Update a task status, owner, or dependencies.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        status: { type: 'string', description: 'pending | in_progress | completed' },
        owner: { type: 'string' },
        add_blocked_by: { type: 'array', description: 'Task IDs this task is blocked by' },
        add_blocks: { type: 'array', description: 'Task IDs this task blocks' },
      },
      required: ['id'],
    },
    run: ({ id, status, owner, add_blocked_by, add_blocks }) =>
      store.update(
        id as number,
        status as TaskStatus | undefined,
        owner as string | undefined,
        add_blocked_by as number[] | undefined,
        add_blocks as number[] | undefined,
      ),
  }

  return [taskCreateTool, taskGetTool, taskListTool, taskUpdateTool]
}
