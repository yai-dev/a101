import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '自主 Agent',
  subtitle: 'Agent 自己找任务、自己认领',
  keyInsight: '队员自己扫描任务板并认领任务——无需 lead 逐一分配',
  description: '队员 Agent 在 WORK（执行已认领任务）和 IDLE（轮询可用任务）两个阶段之间切换。原子重命名确保同一任务不会被两个 Agent 同时认领。',
  problem: '在 5.1 和 5.2 中，lead 必须分配每一个任务。任务和 Agent 数量多时，这会成为瓶颈——lead 把所有时间都花在调度上，而不是高层协调。你需要能从共享看板上自我分配工作的 Agent。',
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
  whatChanged: {
    from: '5.2 团队协议',
    rows: [
      { component: '任务分配', before: 'lead 显式分配', after: 'Agent 通过看板轮询自我分配' },
      { component: '冲突解决', before: '无', after: '原子文件重命名（认领锁）' },
      { component: 'Agent 阶段', before: '单一模式', after: 'WORK / IDLE 循环' },
      { component: '身份', before: '无', after: '压缩后调用 identityBlock()' },
    ],
  },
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
      body: '任何 Agent 都可以扫描任务看板寻找未认领、未阻塞的任务。认领是一次原子文件重命名：两个 Agent 竞争时，只有一个成功。失败方看到重命名失败，退让，选择另一个任务。',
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
      body: 'Agent 在两个阶段间切换。WORK 阶段执行已认领的任务；IDLE 阶段以固定间隔轮询看板寻找新任务。返回 WORK 需要成功认领。如果在空闲超时前没有出现新任务，Agent 自行终止。',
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
      body: '当 autoCompact 用摘要替换完整消息历史时，Agent 失去了对自己身份的内在感知。压缩后立即注入身份块，把名称和角色还给模型，让它继续正常工作。',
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
      body: '永远轮询的 Agent 在所有任务完成后浪费资源。设置空闲截止时间并在到达时退出外层循环，让 Agent 自然退出：自行终止，而不是等待外部终止信号。',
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
