#!/usr/bin/env node
/**
 * Automated smoke-test runner for all agent lessons.
 * Pipes a single prompt via stdin, waits for exit, enforces timeout,
 * and kills any residual child processes after each test.
 *
 * Usage:  node scripts/test-lessons.mjs [lessonNumber]
 *   No arg  → run all lessons sequentially
 *   With arg → run only that lesson (e.g. node scripts/test-lessons.mjs 5)
 */

import { spawn, execFileSync } from 'node:child_process'
import { resolve, basename } from 'node:path'
import { readFileSync } from 'node:fs'

const ROOT = resolve(import.meta.dirname, '..')
const AGENT_DIR = resolve(ROOT, 'apps/agent')

// Load .env from repo root so child processes inherit the vars
const envFile = readFileSync(resolve(ROOT, '.env'), 'utf-8')
for (const line of envFile.split('\n')) {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith('#')) continue
  const eqIdx = trimmed.indexOf('=')
  if (eqIdx === -1) continue
  const key = trimmed.slice(0, eqIdx)
  const val = trimmed.slice(eqIdx + 1)
  if (!process.env[key]) process.env[key] = val
}

const TIMEOUT_MS = 120_000 // 2 min per lesson

const TESTS = [
  { lesson: 1,  file: 'ch1-core/1.1-core-loop.ts',           input: 'run echo "hello world"' },
  { lesson: 2,  file: 'ch1-core/1.2-tools.ts',                input: 'create a file /tmp/test-1.2.txt with content hello' },
  { lesson: 3,  file: 'ch1-core/1.3-steering.ts',             input: 'list all .ts files here' },
  { lesson: 4,  file: 'ch1-core/1.4-followup.ts',             input: 'list files' },
  { lesson: 5,  file: 'ch2-orchestration/2.1-todo.ts',        input: 'create a 3-step plan then echo each step' },
  { lesson: 6,  file: 'ch2-orchestration/2.2-sub-agent.ts',   input: 'delegate to a subagent: run echo "subagent ok"' },
  { lesson: 7,  file: 'ch2-orchestration/2.3-skills.ts',      input: 'load any available skill and summarize it' },
  { lesson: 8,  file: 'ch2-orchestration/2.4-json-tasks.ts',  input: 'create a task called "demo", then list tasks' },
  { lesson: 9,  file: 'ch3-context/3.1-compaction.ts',        input: 'run 5 bash commands sequentially then summarize' },
  { lesson: 11, file: 'ch4-concurrency/4.1-background.ts',    input: 'run a background task: sleep 1 && echo bg-done, then check its status' },
  { lesson: 12, file: 'ch4-concurrency/4.2-parallel-tools.ts',input: 'run bash and read_file simultaneously' },
  { lesson: 13, file: 'ch5-collaboration/5.1-team.ts',        input: 'hire a teammate and ask them to run echo "teammate ok"' },
  { lesson: 14, file: 'ch5-collaboration/5.2-protocol.ts',    input: 'hire a teammate with a plan that needs your approval' },
  { lesson: 15, file: 'ch5-collaboration/5.3-autonomous.ts',  input: 'hire an autonomous worker and assign: echo "autonomous ok"' },
  { lesson: 16, file: 'ch5-collaboration/5.4-worktree.ts',    input: 'create worktree test-wt, run echo "in worktree" inside it, then drop it' },
]

function killResidualProcesses(file) {
  const name = basename(file)
  try {
    const pids = execFileSync('pgrep', ['-f', name], { encoding: 'utf-8' }).trim()
    if (pids) {
      for (const pid of pids.split('\n').filter(Boolean)) {
        try { process.kill(Number(pid), 'SIGKILL') } catch {}
      }
      console.log(`  ⚠ killed residual PIDs: ${pids.replace(/\n/g, ', ')}`)
    }
  } catch {
    // pgrep exits non-zero when no processes found — that's fine
  }
}

function runTest({ lesson, file, input }) {
  return new Promise((resolve) => {
    const label = `Lesson ${lesson} (${file})`
    console.log(`\n${'='.repeat(60)}`)
    console.log(`▶ ${label}`)
    console.log(`  input: "${input}"`)
    console.log('='.repeat(60))

    const start = Date.now()
    const child = spawn('npx', ['tsx', file], {
      cwd: AGENT_DIR,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, NODE_NO_WARNINGS: '1' },
    })

    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => {
      const s = d.toString()
      stdout += s
      process.stdout.write(s)
    })
    child.stderr.on('data', (d) => {
      const s = d.toString()
      stderr += s
      process.stderr.write(s)
    })

    // Send input after a brief delay to let the process start up
    setTimeout(() => {
      child.stdin.write(input + '\n')
      // Send 'q' or empty line after a delay to trigger exit for interactive lessons
      setTimeout(() => {
        try { child.stdin.write('q\n') } catch {}
        setTimeout(() => {
          try { child.stdin.end() } catch {}
        }, 1000)
      }, 3000)
    }, 500)

    const timer = setTimeout(() => {
      console.log(`  ⏱ TIMEOUT after ${TIMEOUT_MS / 1000}s — killing`)
      try { child.kill('SIGTERM') } catch {}
      setTimeout(() => {
        try { child.kill('SIGKILL') } catch {}
      }, 5000)
    }, TIMEOUT_MS)

    child.on('close', (code) => {
      clearTimeout(timer)
      const elapsed = ((Date.now() - start) / 1000).toFixed(1)
      const status = code === 0 ? '✅ PASS' : `❌ FAIL (exit ${code})`
      console.log(`\n  ${status} — ${elapsed}s`)

      killResidualProcesses(file)

      resolve({ lesson, file, code, elapsed, stdout, stderr })
    })
  })
}

function killAllResidualTsx() {
  try {
    const pids = execFileSync('pgrep', ['-f', 'tsx.*ch[1-5]'], { encoding: 'utf-8' }).trim()
    if (pids) {
      console.log(`\n⚠ Residual tsx processes found: ${pids}`)
      for (const pid of pids.split('\n').filter(Boolean)) {
        try { process.kill(Number(pid), 'SIGKILL') } catch {}
      }
      console.log('  → killed all residual processes')
    } else {
      console.log('\n✅ No residual processes detected')
    }
  } catch {
    console.log('\n✅ No residual processes detected')
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────

const onlyLesson = process.argv[2] ? parseInt(process.argv[2], 10) : null
const suite = onlyLesson != null
  ? TESTS.filter(t => t.lesson === onlyLesson)
  : TESTS

if (suite.length === 0) {
  console.error(`No test found for lesson ${onlyLesson}`)
  process.exit(1)
}

console.log(`\n🧪 Running ${suite.length} lesson test(s)...\n`)

const results = []
for (const test of suite) {
  results.push(await runTest(test))
}

// Summary
console.log('\n' + '═'.repeat(60))
console.log('SUMMARY')
console.log('═'.repeat(60))
for (const r of results) {
  const icon = r.code === 0 ? '✅' : '❌'
  console.log(`  ${icon} Lesson ${String(r.lesson).padStart(2)} — ${r.file} (${r.elapsed}s)`)
}
const passed = results.filter(r => r.code === 0).length
const failed = results.length - passed
console.log(`\n  ${passed} passed, ${failed} failed out of ${results.length}`)

killAllResidualTsx()

process.exit(failed > 0 ? 1 : 0)
