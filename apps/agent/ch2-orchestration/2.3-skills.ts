/*
 * Lesson 2.3 — Skills System
 *
 * Two-layer knowledge injection: skill names in the system prompt (cheap),
 * full SKILL.md body injected on demand (only when needed).
 * New: SkillRegistry.scan() / .describe() / .load(); load_skill tool.
 */

import Anthropic from '@anthropic-ai/sdk'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { readdir } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execa } from 'execa'

const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'
const WORKDIR = process.cwd()
const AGENT_DIR = dirname(fileURLToPath(import.meta.url))

// ── Skill Registry ────────────────────────────────────────────────────────────

// SKILL.md format:
// ---
// name: pdf
// description: Process PDF files
// ---
// (skill body)

interface SkillMeta { name: string; description: string; tags?: string }

class SkillRegistry {
  private skills = new Map<string, { meta: SkillMeta; body: string }>()

  async scan(skillsDir: string): Promise<void> {
    let entries: string[]
    try {
      entries = await readdir(skillsDir)
    } catch {
      return
    }
    for (const entry of entries) {
      const skillFile = join(skillsDir, entry, 'SKILL.md')
      try {
        const raw = await readFile(skillFile, 'utf-8')
        const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
        if (!match) continue
        const [, frontmatter, body] = match
        const meta: Partial<SkillMeta> = {}
        for (const line of frontmatter.split('\n')) {
          const [key, ...rest] = line.split(':')
          if (key && rest.length) meta[key.trim() as keyof SkillMeta] = rest.join(':').trim()
        }
        if (meta.name && meta.description) {
          this.skills.set(meta.name, { meta: meta as SkillMeta, body: body.trim() })
        }
      } catch {
        // skip unreadable files
      }
    }
  }

  // Layer 1: only names + descriptions — goes in system prompt (~100 tokens per skill)
  describe(): string {
    if (!this.skills.size) return '(no skills available)'
    return [...this.skills.entries()]
      .map(([name, { meta }]) => `  - ${name}: ${meta.description}`)
      .join('\n')
  }

  // Layer 2: full body — injected on demand via tool result
  load(name: string): string {
    const skill = this.skills.get(name)
    if (!skill) {
      return `Error: Unknown skill '${name}'. Available: ${[...this.skills.keys()].join(', ') || 'none'}`
    }
    return `<skill name="${name}">\n${skill.body}\n</skill>`
  }
}

const registry = new SkillRegistry()
await registry.scan(join(AGENT_DIR, '..', 'skills'))

// ── Tools ─────────────────────────────────────────────────────────────────────

function safePath(p: string): string {
  const abs = resolve(WORKDIR, p)
  if (!abs.startsWith(WORKDIR)) throw new Error(`Path escapes workspace: ${p}`)
  return abs
}

async function runBash(command: string): Promise<string> {
  try {
    const { stdout, stderr } = await execa(command, { shell: true, cwd: WORKDIR, timeout: 120_000 })
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)
  } catch (e) { return `Error: ${(e as Error).message}` }
}

async function runRead(path: string, limit?: number): Promise<string> {
  try {
    const lines = (await readFile(safePath(path), 'utf-8')).split('\n')
    const truncated = limit && limit < lines.length
      ? [...lines.slice(0, limit), `... (${lines.length - limit} more lines)`]
      : lines
    return truncated.join('\n').slice(0, 50_000)
  } catch (e) { return `Error: ${(e as Error).message}` }
}

async function runWrite(path: string, content: string): Promise<string> {
  try {
    const abs = safePath(path)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, content)
    return `Wrote ${content.length} bytes to ${path}`
  } catch (e) { return `Error: ${(e as Error).message}` }
}

async function runEdit(path: string, oldText: string, newText: string): Promise<string> {
  try {
    const abs = safePath(path)
    const src = await readFile(abs, 'utf-8')
    if (!src.includes(oldText)) return `Error: text not found in ${path}`
    await writeFile(abs, src.replace(oldText, newText))
    return `Edited ${path}`
  } catch (e) { return `Error: ${(e as Error).message}` }
}

const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:       ({ command })                  => runBash(command as string),
  read_file:  ({ path, limit })              => runRead(path as string, limit as number | undefined),
  write_file: ({ path, content })            => runWrite(path as string, content as string),
  edit_file:  ({ path, old_text, new_text }) => runEdit(path as string, old_text as string, new_text as string),
  load_skill: ({ name })                     => Promise.resolve(registry.load(name as string)),
}

const TOOLS: Anthropic.Tool[] = [
  { name: 'bash', description: 'Run a shell command.', input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'read_file', description: 'Read a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, limit: { type: 'integer' } }, required: ['path'] } },
  { name: 'write_file', description: 'Write a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
  { name: 'edit_file', description: 'Replace exact text in a file.', input_schema: { type: 'object', properties: { path: { type: 'string' }, old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['path', 'old_text', 'new_text'] } },
  {
    name: 'load_skill',
    description: 'Load the full instructions for a named skill.',
    input_schema: { type: 'object', properties: { name: { type: 'string', description: 'Skill name' } }, required: ['name'] },
  },
]

// Layer 1 injection: system prompt carries only metadata, not the full skill content
const SYSTEM = `You are a coding agent at ${WORKDIR}.
Before starting tasks that require specialized knowledge, use load_skill to load relevant skills.

Available skills:
${registry.describe()}`

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const handler = HANDLERS[block.name]
        const output = handler
          ? await handler(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })
  }
}

const history: Anthropic.MessageParam[] = []
process.stdout.write('2.3 >> ')
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break
  history.push({ role: 'user', content: query })
  await agentLoop(history)
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
  }
  process.stdout.write('\n2.3 >> ')
}
