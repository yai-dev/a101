#!/usr/bin/env node
/**
 * Run an agent lesson by index or slug.
 * Usage: pnpm lesson 12 | pnpm lesson lesson-12
 */

import { spawn } from 'node:child_process'

const LESSONS = {
  0: null, // Getting Started - no runnable
  1: 'ch1-core/1.1-core-loop.ts',
  2: 'ch1-core/1.2-tools.ts',
  3: 'ch1-core/1.3-steering.ts',
  4: 'ch1-core/1.4-followup.ts',
  5: 'ch2-orchestration/2.1-todo.ts',
  6: 'ch2-orchestration/2.2-sub-agent.ts',
  7: 'ch2-orchestration/2.3-skills.ts',
  8: 'ch2-orchestration/2.4-json-tasks.ts',
  9: 'ch3-context/3.1-compaction.ts',
  10: null, // Context engineering - conceptual
  11: 'ch4-concurrency/4.1-background.ts',
  12: 'ch4-concurrency/4.2-parallel-tools.ts',
  13: 'ch5-collaboration/5.1-team.ts',
  14: 'ch5-collaboration/5.2-protocol.ts',
  15: 'ch5-collaboration/5.3-autonomous.ts',
  16: 'ch5-collaboration/5.4-worktree.ts',
  17: null, // Coming soon
  18: null,
  19: null,
}

const slugToIndex = (slug) => {
  const m = String(slug).match(/^lesson-(\d+)$/i)
  return m ? parseInt(m[1], 10) : null
}

const arg = process.argv[2]
if (!arg) {
  console.error('Usage: pnpm lesson <number|slug>')
  console.error('Example: pnpm lesson 12  or  pnpm lesson lesson-12')
  process.exit(1)
}

const index = /^\d+$/.test(arg) ? parseInt(arg, 10) : slugToIndex(arg)
if (index == null || index < 0 || index > 19) {
  console.error(`Invalid lesson: ${arg}`)
  process.exit(1)
}

const file = LESSONS[index]
if (!file) {
  console.error(`Lesson ${index} has no runnable agent script.`)
  process.exit(1)
}

const child = spawn('pnpm', ['--filter', 'agent', 'exec', 'tsx', file], {
  stdio: 'inherit',
  cwd: process.cwd(),
})
child.on('exit', (code) => process.exit(code ?? 0))
