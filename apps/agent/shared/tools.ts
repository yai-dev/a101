/*
 * shared/tools.ts
 *
 * Four reusable base tools imported by every lesson.
 * bash uses execa with shell:true (safer than child_process.exec — structured argument handling).
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'

import { execa } from 'execa'

import type { ToolDef } from './types.js'

const WORKDIR = process.cwd()

// Prevent the agent from reading or writing outside the workspace
function safePath(p: string): string {
  const abs = resolve(WORKDIR, p)
  if (!abs.startsWith(WORKDIR)) throw new Error(`Path escapes workspace: ${p}`)
  return abs
}

// Run a shell command in a specific directory. Used by bashTool and by
// Sandbox.run (5.4) to execute commands inside git worktrees.
export async function runBashIn(command: string, cwd: string): Promise<string> {
  const blocked = ['rm -rf /', 'sudo', '> /dev/']
  if (blocked.some(b => command.includes(b))) return 'Error: command blocked'
  try {
    const { stdout, stderr } = await execa(command, { shell: true, cwd, timeout: 120_000 })
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
  } catch (e) {
    return `Error: ${(e as Error).message}`
  }
}

export const bashTool: ToolDef = {
  name: 'bash',
  description: 'Run a shell command. Returns combined stdout + stderr.',
  input_schema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Shell command to run' },
    },
    required: ['command'],
  },
  run: ({ command }) => runBashIn(command as string, WORKDIR),
}

export const readFileTool: ToolDef = {
  name: 'read_file',
  description: 'Read a file. Optionally limit to the first N lines.',
  input_schema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path relative to workspace' },
      limit: { type: 'integer', description: 'Max lines to return' },
    },
    required: ['path'],
  },
  run: async ({ path, limit }) => {
    try {
      const lines = (await readFile(safePath(path as string), 'utf-8')).split('\n')
      const n = limit as number | undefined
      const truncated = n && n < lines.length
        ? [...lines.slice(0, n), `... (${lines.length - n} more lines)`]
        : lines
      return truncated.join('\n').slice(0, 50_000)
    } catch (e) {
      return `Error: ${(e as Error).message}`
    }
  },
}

export const writeFileTool: ToolDef = {
  name: 'write_file',
  description: 'Write content to a file, creating parent directories as needed.',
  input_schema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path relative to workspace' },
      content: { type: 'string', description: 'Content to write' },
    },
    required: ['path', 'content'],
  },
  run: async ({ path, content }) => {
    try {
      const abs = safePath(path as string)
      await mkdir(dirname(abs), { recursive: true })
      await writeFile(abs, content as string)
      return `Wrote ${(content as string).length} bytes to ${path}`
    } catch (e) {
      return `Error: ${(e as Error).message}`
    }
  },
}

export const editFileTool: ToolDef = {
  name: 'edit_file',
  description: 'Replace an exact string in a file. Fails if old_text is not found.',
  input_schema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path relative to workspace' },
      old_text: { type: 'string', description: 'Exact text to find' },
      new_text: { type: 'string', description: 'Text to replace it with' },
    },
    required: ['path', 'old_text', 'new_text'],
  },
  run: async ({ path, old_text, new_text }) => {
    try {
      const abs = safePath(path as string)
      const src = await readFile(abs, 'utf-8')
      if (!src.includes(old_text as string)) return `Error: text not found in ${path}`
      await writeFile(abs, src.replace(old_text as string, new_text as string))
      return `Edited ${path}`
    } catch (e) {
      return `Error: ${(e as Error).message}`
    }
  },
}

export const BASE_TOOLS: ToolDef[] = [bashTool, readFileTool, writeFileTool, editFileTool]

export const BASE_API_TOOLS = BASE_TOOLS.map(({ run: _, ...schema }) => schema)
