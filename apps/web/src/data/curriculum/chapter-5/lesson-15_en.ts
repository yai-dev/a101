import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Autonomous Agents',
  subtitle: 'Agents find and claim their own work',
  keyInsight: 'Teammates scan the board and claim tasks themselves — no need for the lead to assign each one',
  description: 'Teammates run in two phases: WORK (executing a claimed task) and IDLE (polling for available tasks). An atomic file rename prevents two agents from claiming the same task.',
  problem: 'In 5.1 and 5.2, the lead must assign every task. With many tasks and many agents, this becomes a bottleneck — the lead spends all its time dispatching instead of doing high-level coordination. You need agents that self-assign work from a shared board.',
  sections: [
    {
      title: 'Claiming without conflicts',
      list: [
        'findAvailableTasks(): finds tasks where owner === "" and blockedBy is empty.',
        'acquireTask(): renames task_N.json to task_N.lock atomically — if rename fails, another agent already claimed it.',
        'After claiming: write the agent\'s name into owner, rename back to task_N.json.',
      ],
    },
    {
      title: 'Re-inject identity after compaction',
      code: {
        lang: 'typescript',
        snippet: `function identityBlock(name: string, role: string, team: string): Anthropic.MessageParam {
  return {
    role: 'user',
    content: \`<identity>You are '\${name}', role: \${role}, team: \${team}. Continue your work.</identity>\`,
  }
}
// Called after autoCompact replaces history`,
      },
    },
    {
      callout: {
        type: 'warning',
        text: 'Compaction can erase an agent\'s sense of identity. identityBlock() re-injects name and role immediately after summarization so the agent doesn\'t lose its context within the team.',
      },
    },
  ],
  whatChanged: {
    from: '5.2 Team Protocol',
    rows: [
      { component: 'Task assignment', before: 'lead assigns explicitly', after: 'agents self-assign via board polling' },
      { component: 'Conflict resolution', before: 'none', after: 'atomic file rename (claim lock)' },
      { component: 'Agent phases', before: 'single mode', after: 'WORK / IDLE cycle' },
      { component: 'Identity', before: 'none', after: 'identityBlock() after compaction' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 15',
    prompts: [
      'Create 5 tasks and let 3 agents self-assign and execute them',
      'Watch two agents try to claim the same task — one succeeds',
      'Add more tasks while agents are running and see them claimed automatically',
    ],
  },
  implementationSteps: [
    {
      title: 'Finding and claiming work atomically',
      body: 'Any agent can scan the task board for unclaimed, unblocked tasks. The claim is an atomic filesystem rename: if two agents race, only one succeeds. The loser sees the rename fail, backs off, and picks a different task.',
      code: {
        lang: 'typescript',
        snippet: `async function findAvailableTasks(tasksDir: string): Promise<Task[]> {
  if (!existsSync(tasksDir)) return []
  const entries = await readdir(tasksDir)
  const tasks: Task[] = []
  for (const entry of entries) {
    if (!entry.endsWith('.json')) continue
    try {
      const task = JSON.parse(await readFile(join(tasksDir, entry), 'utf-8')) as Task
      if (task.status === TASK_STATUS.Pending && !task.owner && task.blockedBy.length === 0) {
        tasks.push(task)  // available = pending + unclaimed + unblocked
      }
    } catch { /* skip — .lock files or corrupt JSON */ }
  }
  return tasks.sort((a, b) => a.id - b.id)  // lowest id gets priority
}

async function acquireTask(tasksDir: string, taskId: number, owner: string): Promise<boolean> {
  const path = join(tasksDir, \`task_\${taskId}.json\`)
  const temp = join(tasksDir, \`task_\${taskId}.lock\`)
  try {
    await rename(path, temp)  // atomic: if two agents race, only one rename succeeds
    const task = JSON.parse(await readFile(temp, 'utf-8')) as Task
    if (task.owner) { await rename(temp, path); return false }  // already claimed — restore and back off
    task.owner = owner
    task.status = TASK_STATUS.Active
    await writeFile(temp, JSON.stringify(task, null, 2))
    await rename(temp, path)  // rename back makes the updated task visible to other agents
    return true
  } catch { return false }  // rename failed — another agent got there first
}`,
      },
    },
    {
      title: 'The WORK / IDLE state machine',
      body: 'An agent alternates between two phases. In WORK it executes a claimed task. In IDLE it polls the board for new work at a fixed interval. Returning to WORK requires a successful claim. If no task appears before the idle timeout, the agent self-terminates.',
      code: {
        lang: 'typescript',
        snippet: `async function runAutonomous(): Promise<void> {
  let messages: Anthropic.MessageParam[] = [{ role: 'user', content: prompt }]

  while (true) {
    // ── WORK PHASE ──────────────────────────────────────────────────────────
    let wentIdle = false
    for (let i = 0; i < 50; i++) {
      // ... normal tool loop, breaks when idle tool is called ...
      if (wentIdle) break
    }

    // ── IDLE PHASE ──────────────────────────────────────────────────────────
    let resumed = false
    const deadline = Date.now() + IDLE_TIMEOUT
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, POLL_INTERVAL))
      const available = await findAvailableTasks(tasksDir)
      if (available.length) {
        const task = available[0]
        const claimed = await acquireTask(tasksDir, task.id, name)
        if (claimed) {
          messages = [identityBlock(name, role, 'team')]
          messages.push({ role: 'user', content: \`New task claimed: #\${task.id} — \${task.subject}\` })
          resumed = true
          break
        }
      }
    }
    if (!resumed) break  // idle timeout — self-terminate
  }
}`,
      },
    },
    {
      title: 'Re-anchoring identity after compaction',
      body: 'When autoCompact replaces the full message history with a summary, the agent loses its internal sense of who it is. Injecting an identity block immediately after compaction gives the model its name and role back so it continues working correctly.',
      code: {
        lang: 'typescript',
        snippet: `function identityBlock(name: string, role: string, team: string): Anthropic.MessageParam {
  return {
    role: 'user',
    content: \`<identity>You are '\${name}', role: \${role}, team: \${team}. Continue your work.</identity>\`,
  }
}

// After restarting from idle, re-inject identity:
messages = [identityBlock(name, role, 'team')]
messages.push({ role: 'user', content: \`New task claimed: #\${task.id} — \${task.subject}\\n\${task.description}\` })`,
      },
    },
    {
      title: 'Bounded idle time and graceful exit',
      body: 'An agent that polls forever wastes resources when all work is done. Setting an idle deadline and breaking the outer loop when it expires gives agents a natural exit: they self-terminate rather than waiting for an external kill signal.',
      code: {
        lang: 'typescript',
        snippet: `const POLL_INTERVAL = 5_000    // ms between idle polls
const IDLE_TIMEOUT  = 60_000   // ms before autonomous agent self-terminates

// In IDLE phase:
const deadline = Date.now() + IDLE_TIMEOUT
while (Date.now() < deadline) {
  await new Promise(r => setTimeout(r, POLL_INTERVAL))
  // ... check for new tasks ...
}

if (!resumed) break  // timeout reached — exit the while(true) outer loop
// worker thread ends, process.exit() not needed`,
      },
    },
  ],
}
