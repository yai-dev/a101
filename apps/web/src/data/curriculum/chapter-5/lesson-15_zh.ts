import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '自主 Agent',
  subtitle: 'Agent 自己找任务、自己认领',
  keyInsight: 'WORK 与 IDLE 是明确分离的阶段——Agent 只在有任务时消耗 LLM 调用。任务间隙轮询、休眠，若无新任务则退出。',
  description: '双阶段状态机：WORK（执行已认领任务）与 IDLE（轮询看板寻找新任务）。原子文件重命名防止重复认领。有界空闲超时触发优雅自终止。',
  problem: 'Agent 在紧密循环中运行——不断调用 LLM、不断执行工具——没有任务时也在消耗资源。需要状态感知的调度：认领任务时 WORK，等待时 IDLE。Agent 轮询新任务而非空转；空闲过久则自行终止。',
  sections: [
    {
      title: '无冲突认领',
      list: [
        'findAvailableTasks()：找到 owner === "" 且 blockedBy 为空的任务。',
        'acquireTask()：原子地将 task_N.json 重命名为 task_N.lock——如果重命名失败，说明另一个 Agent 已经认领了它。',
        '认领后：将 Agent 名字写入 owner，重命名回 task_N.json。',
      ],
    },
    {
      title: '压缩后重新注入身份',
      code: {
        lang: 'typescript',
        snippet: `function identityBlock(name: string, role: string, team: string): Anthropic.MessageParam {
  return {
    role: 'user',
    content: \`<identity>You are '\${name}', role: \${role}, team: \${team}. Continue your work.</identity>\`,
  }
}
// 在 autoCompact 替换历史记录后调用`,
      },
    },
    {
      callout: {
        type: 'warning',
        text: '压缩可能会抹去 Agent 的身份感。identityBlock() 在摘要化后立即重新注入名字和角色，防止 Agent 在团队中失去上下文。',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 15',
    prompts: [
      '创建 5 个任务，让 3 个 Agent 自我分配并执行',
      '观察两个 Agent 尝试认领同一任务——只有一个成功',
      '在 Agent 运行时添加更多任务，观察它们被自动认领',
    ],
  },
  implementationSteps: [
    {
      title: '原子化地找到并认领任务',
      body: '为何用原子重命名？读后写会让两个 Agent 都「看到」任务可用并同时认领。POSIX 上 rename 是原子的：只有一个进程成功。失败方得到 ENOENT 或重命名失败，退让并尝试其他任务。无需锁、无需协调协议——文件系统即互斥锁。',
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
      title: 'WORK / IDLE 状态机',
      body: '核心设计：将「执行任务」与「等待任务」分离。WORK 阶段运行常规工具循环。完成后调用 idle 工具，转入 IDLE。在 IDLE 中休眠、轮询看板，只有成功认领后才回到 WORK。截止前无新任务？退出。避免忙等和无限资源占用。',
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
      title: '压缩后重新锚定身份',
      body: '压缩用摘要换取上下文长度——但摘要可能遗漏「你是 agent X，角色 Y」。模型会忘记身份。在压缩后或从 IDLE 恢复时立即重新注入身份块（name、role、team），恢复锚点。Agent 在历史截断后仍作为同一逻辑实体继续工作。',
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
      title: '有界空闲时间与优雅退出',
      body: '为何要超时？看板为空时永远轮询的 Agent 会占用 CPU 和内存。有界空闲窗口（如 60 秒）给新任务出现的时间；若没有，Agent 干净退出。无需外部 kill——Agent 在无事可做时自行决定停止。',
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

if (!resumed) break  // timeout reached — exit the while(true) outer loop`,
      },
    },
  ],
}
