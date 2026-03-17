/*
 * Lesson 2.2 — Sub-Agent Delegation
 *
 * The parent agent can delegate work to a child agent with a fresh context.
 * New: spawnSubAgent() runs a full agent loop in isolation; only its final summary returns.
 */

import Anthropic from '@anthropic-ai/sdk'

import { client, MODEL } from '../shared/llm.js'
import { BASE_TOOLS } from '../shared/tools.js'
import type { ToolDef } from '../shared/types.js'
import { createAgenda, createTodoTool } from '../shared/agenda.js'
import { taskTool } from '../shared/sub-agent.js'

const WORKDIR = process.cwd()

// ── Setup ─────────────────────────────────────────────────────────────────────

const agenda = createAgenda()

const TOOLS: ToolDef[] = [...BASE_TOOLS, createTodoTool(agenda), taskTool]
const API_TOOLS = TOOLS.map(({ run: _, ...schema }) => schema)

const SYSTEM = `You are a lead coding agent at ${WORKDIR}.
Use the todo tool to track your progress at the start of each task.
Use the task tool to delegate focused sub-tasks to subagents.
Use bash, read_file, write_file, edit_file for your own work.`

// ── Agent Loop ────────────────────────────────────────────────────────────────

async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  let staleTurns = 0

  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: API_TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })
    if (response.stop_reason !== 'tool_use') return

    const results: Anthropic.ToolResultBlockParam[] = []
    let usedAgenda = false

    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const tool = TOOLS.find(t => t.name === block.name)
        const output = tool
          ? await tool.run(block.input as Record<string, unknown>)
          : `Unknown tool: ${block.name}`
        if (block.name === 'todo') {
          process.stdout.write(`\x1b[36m[agenda]\x1b[0m\n${output}\n`)
          usedAgenda = true
        } else {
          process.stdout.write(`\x1b[33m[${block.name}]\x1b[0m ${output.slice(0, 200)}\n`)
        }
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }

    staleTurns = usedAgenda ? 0 : staleTurns + 1
    if (staleTurns >= 3 && results.length > 0) {
      const last = results[results.length - 1]
      last.content = (last.content as string) + '\n\n<reminder>Update your todos.</reminder>'
      staleTurns = 0
    }
    messages.push({ role: 'user', content: results })
  }
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function bootstrap() {
  const history: Anthropic.MessageParam[] = []
  process.stdout.write('2.2 >> ')
  for await (const chunk of process.stdin) {
    const query = (chunk as Buffer).toString().trim()
    if (!query || query === 'q') break
    history.push({ role: 'user', content: query })
    await agentLoop(history)
    const last = history.at(-1)!.content
    if (Array.isArray(last)) {
      for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\n') }
    }
    process.stdout.write('\n2.2 >> ')
  }
}

bootstrap()
