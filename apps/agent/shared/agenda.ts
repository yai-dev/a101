/*
 * shared/agenda.ts
 *
 * In-memory todo list used by the agent to track its own progress.
 * Introduced in lesson 2.1 and reused in all subsequent lessons.
 */

import type { ToolDef } from './types.js'

export const STATUS = { Pending: 'pending', Active: 'in_progress', Done: 'completed' } as const
export type AgendaStatus = (typeof STATUS)[keyof typeof STATUS]
export interface AgendaItem { id: string; text: string; status: AgendaStatus }

export function createAgenda() {
  let items: AgendaItem[] = []

  function sync(next: AgendaItem[]): string {
    if (next.length > 20) throw new Error('Max 20 items')
    if (next.filter(i => i.status === STATUS.Active).length > 1)
      throw new Error('Only one item can be active at a time')
    for (const item of next) {
      if (!item.id || !item.text || !Object.values(STATUS).includes(item.status))
        throw new Error(`Invalid item: ${JSON.stringify(item)}`)
    }
    items = next
    return format()
  }

  function format(): string {
    if (!items.length) return 'No items.'
    const ICON: Record<AgendaStatus, string> = { pending: '[ ]', in_progress: '[>]', completed: '[x]' }
    const lines = items.map(i => `${ICON[i.status]} #${i.id}: ${i.text}`)
    const done = items.filter(i => i.status === STATUS.Done).length
    return [...lines, `\n(${done}/${items.length} done)`].join('\n')
  }

  return { sync, format }
}

export function createTodoTool(agenda: ReturnType<typeof createAgenda>): ToolDef {
  return {
    name: 'todo',
    description: 'Replace your entire todo list with a new set of items. Call this at the start of every task.',
    input_schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          description: 'Full list of todo items',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              text: { type: 'string' },
              status: { type: 'string', description: 'pending | in_progress | completed' },
            },
            required: ['id', 'text', 'status'],
          },
        },
      },
      required: ['items'],
    },
    run: ({ items }) => {
      try {
        return Promise.resolve(agenda.sync(items as AgendaItem[]))
      } catch (e) {
        return Promise.resolve(`Error: ${(e as Error).message}`)
      }
    },
  }
}
