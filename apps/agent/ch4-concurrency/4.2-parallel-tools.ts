/*
 * Lesson 4.2 — Parallel Tool Execution
 *
 * Same as 4.1 but tool calls in one turn run in parallel via Promise.allSettled.
 * Partial failures don't abort other tools — each result is returned to the LLM.
 * New: replace sequential for-await with Promise.allSettled in the tool dispatch loop.
 */

import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import Anthropic from '@anthropic-ai/sdk'

import { client, MODEL } from '../shared/llm.js'
import { BASE_TOOLS } from '../shared/tools.js'
import type { ToolDef } from '../shared/types.js'
import { createAgenda, createTodoTool } from '../shared/agenda.js'
import { taskTool } from '../shared/sub-agent.js'
import { SkillRegistry, createLoadSkillTool } from '../shared/skills.js'
import { TaskStore, createTaskStoreTools } from '../shared/task-store.js'
import { microCompact, roughTokens, autoCompact, THRESHOLD, createCompactTool } from '../shared/compaction.js'
import { handleJobSubprocess, JobQueue, createBackgroundTools } from '../shared/job-queue.js'

const WORKDIR = process.cwd()
const AGENT_DIR = dirname(fileURLToPath(import.meta.url))
const TSX_BIN = join(AGENT_DIR, '..', 'node_modules', '.bin', 'tsx')

// ── Spawned subprocess entry ──────────────────────────────────────────────────

await handleJobSubprocess()

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function bootstrap() {
  const agenda = createAgenda()

  const registry = new SkillRegistry()
  await registry.scan(join(AGENT_DIR, '..', 'skills'))

  const store = new TaskStore(join(WORKDIR, '.tasks'))
  const jobs = new JobQueue(WORKDIR, TSX_BIN, import.meta.url)

  const TOOLS: ToolDef[] = [
    ...BASE_TOOLS,
    createTodoTool(agenda),
    taskTool,
    createLoadSkillTool(registry),
    ...createTaskStoreTools(store),
    createCompactTool(),
    ...createBackgroundTools(jobs),
  ]
  const API_TOOLS = TOOLS.map(({ run: _, ...schema }) => schema)

  const SYSTEM = `You are a lead coding agent at ${WORKDIR}.
Use the todo tool to track your progress. Use the task tool to delegate sub-tasks to subagents.
Use task_create / task_list / task_update to manage persistent project tasks.
Use background_run for long-running commands (tests, builds) so you can continue other work.
Completed background jobs are automatically reported before each response.
When you need to read multiple files or run several independent commands, call them in one turn so they run in parallel.
Use compact if context is getting very long.

Available skills:
${registry.describe()}`

  // ── Agent Loop (parallel tool dispatch) ─────────────────────────────────────

  async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
    let staleTurns = 0

    while (true) {
      microCompact(messages)

      if (roughTokens(messages) > THRESHOLD) {
        const compressed = await autoCompact(messages)
        messages.splice(0, messages.length, ...compressed)
      }

      const ready = jobs.flush()
      if (ready.length) {
        const summary = ready.map(r => `[job:${r.jobId}] ${r.status}: ${r.result.slice(0, 500)}`).join('\n')
        process.stdout.write(`\x1b[36m[background results]\x1b[0m\n${summary}\n`)
        messages.push({ role: 'user', content: `<background-results>\n${summary}\n</background-results>` })
        messages.push({ role: 'assistant', content: 'Noted background results.' })
      }

      const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: API_TOOLS, max_tokens: 8000 })
      messages.push({ role: 'assistant', content: response.content })
      if (response.stop_reason !== 'tool_use') return

      const toolBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
      let usedAgenda = false
      let triggerCompact = false

      const settled = await Promise.allSettled(
        toolBlocks.map(block => {
          const tool = TOOLS.find(t => t.name === block.name)
          return tool ? tool.run(block.input as Record<string, unknown>) : Promise.resolve(`Unknown tool: ${block.name}`)
        })
      )

      const results: Anthropic.ToolResultBlockParam[] = settled.map((outcome, i) => {
        const block = toolBlocks[i]
        if (block.name === 'compact') triggerCompact = true
        const output = outcome.status === 'fulfilled' ? outcome.value : `Error: ${(outcome.reason as Error).message}`
        if (block.name === 'todo') {
          process.stdout.write(`\x1b[36m[agenda]\x1b[0m\n${output}\n`)
          usedAgenda = true
        } else {
          process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        }
        return { type: 'tool_result' as const, tool_use_id: block.id, content: output }
      })

      staleTurns = usedAgenda ? 0 : staleTurns + 1
      if (staleTurns >= 3 && results.length > 0) {
        const last = results[results.length - 1]
        last.content = (last.content as string) + '\n\n<reminder>Update your todos.</reminder>'
        staleTurns = 0
      }
      messages.push({ role: 'user', content: results })

      if (triggerCompact) {
        const compressed = await autoCompact(messages)
        messages.splice(0, messages.length, ...compressed)
      }
    }
  }

  // ── stdin loop ──────────────────────────────────────────────────────────────

  const history: Anthropic.MessageParam[] = []
  process.stdout.write('4.2 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }
    process.stdout.write('\n4.2 >> ')
  }
  process.exit(0)
}

bootstrap()
