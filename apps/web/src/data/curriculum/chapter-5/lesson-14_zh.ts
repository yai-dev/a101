import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '团队协议',
  subtitle: '有类型、有请求-响应配对的消息',
  keyInsight: '一个请求-响应模式驱动所有团队协商',
  description: '给消息加上类型和 requestId，让收发双方都清楚当前是什么类型的交互，以及哪条响应对应哪条请求。',
  problem: '在 5.1 中，每条消息只是一个字符串。接收方 Agent 必须猜测它是任务、状态更新还是审批请求。没有类型化消息和关联 ID，多 Agent 对话会变得模糊且不可靠。',
  sections: [
    {
      title: '本课的消息类型',
      list: [
        'message / broadcast：普通通信。',
        'shutdown_request / shutdown_ack：优雅停止握手（lead → 队员 → lead）。',
        'plan_submit / plan_response：队员在行动前提交计划，lead 审批或拒绝。',
      ],
    },
    {
      title: '请求-响应模式',
      code: {
        lang: 'typescript',
        snippet: `// 发送方生成 requestId 并提交计划：
const requestId = crypto.randomUUID().slice(0, 8)  // 短 ID 关联请求 ↔ 响应
await mailbox.deliver(name, 'lead', plan, 'plan_submit', requestId)

// Lead 将请求存入 Map 追踪：
approvalRequests.set(requestId, { from: msg.from, plan: msg.content, status: 'pending' })

// Lead 用相同的 requestId 响应：
await mailbox.deliver('lead', req.from, decision, 'plan_response', requestId)
// 回传 requestId 是发送方识别哪条待处理计划被回复的方式`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: '关机握手和计划审批流程使用相同的请求-响应模式。理解其中一个就意味着理解了另一个。',
      },
    },
  ],
  whatChanged: {
    from: '5.1 Agent 团队',
    rows: [
      { component: '消息格式', before: '纯字符串', after: '类型化 + requestId 字段' },
      { component: '关机', before: '无', after: 'shutdown_request / shutdown_ack 握手' },
      { component: '计划审批', before: '无', after: 'plan_submit / plan_response 流程' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 14',
    prompts: [
      '分配一个需要计划审批才能实施的任务',
      '让所有队员完成后优雅地关闭',
      '在调试输出中观察 requestId 关联',
    ],
  },
  implementationSteps: [
    {
      title: '带关联 ID 的类型化消息',
      body: '纯字符串含义模糊：这是任务、状态报告还是审批？添加 type 字段使意图明确。requestId 字段将响应与请求绑定，让发送方能解决正确的待处理 Promise。',
      code: {
        lang: 'typescript',
        snippet: `type MsgType =
  | 'message'
  | 'broadcast'
  | 'shutdown_request'
  | 'shutdown_ack'
  | 'plan_submit'
  | 'plan_response'

interface AgentMsg {
  from: string
  to: string
  type: MsgType
  content: string
  requestId?: string
  ts: number
}

type RequestStatus = 'pending' | 'approved' | 'rejected'`,
      },
    },
    {
      title: '关机握手',
      body: '干净地停止 Worker 线程需要确认——否则 lead 无法知道何时可以安全退出。使用类型化消息和匹配 requestId 的请求-响应握手，是可扩展到所有双方协商的通用模式。',
      code: {
        lang: 'typescript',
        snippet: `// Lead sends:
request_shutdown: async ({ name }) => {
  const requestId = crypto.randomUUID().slice(0, 8)
  shutdownRequests.set(requestId, { target: name as string, status: 'pending' })
  await mailbox.deliver('lead', name as string, 'Please acknowledge shutdown.', 'shutdown_request', requestId)
  return \`Shutdown requested for \${name} (requestId: \${requestId})\`
},

// Teammate's HANDLERS:
ack_shutdown: ({ request_id }) => mailbox.deliver(name, 'lead', 'OK', 'shutdown_ack', request_id as string),`,
      },
    },
    {
      title: '行动前的计划审批',
      body: '让队员在未经审查的情况下行动，有不可逆变更的风险。plan_submit / plan_response 流程给 lead 提供了一个否决点：队员等待批准后再继续，lead 像处理其他消息一样在收件箱中看到计划。',
      code: {
        lang: 'typescript',
        snippet: `// Teammate submits plan:
submit_plan: async ({ plan }) => {
  const requestId = crypto.randomUUID().slice(0, 8)
  await mailbox.deliver(name, 'lead', plan as string, 'plan_submit', requestId)
  return \`Plan submitted (requestId: \${requestId}). Waiting for lead approval.\`
},

// Lead approves/rejects:
approve_plan: async ({ request_id, feedback }) => {
  const req = approvalRequests.get(request_id as string)
  if (!req) return \`Error: unknown requestId \${request_id}\`
  req.status = 'approved'
  await mailbox.deliver('lead', req.from, \`Plan approved. \${feedback ?? ''}\`, 'plan_response', request_id as string)
  return \`Plan \${request_id} approved\`
},`,
      },
    },
    {
      title: '追踪协议状态',
      body: 'lead 的 Agent 循环每轮清空收件箱并按消息类型路由：plan_submit 消息存入 approvalRequests 映射（以 requestId 为键）；shutdown_ack 消息解决对应的待处理关机请求。list_requests 工具让 Agent 一目了然地查看所有待处理请求。',
      code: {
        lang: 'typescript',
        snippet: `// Each turn, the lead drains its inbox and routes by message type:
const inbox = await mailbox.drain('lead')
for (const msg of inbox) {
  if (msg.type === 'plan_submit' && msg.requestId) {
    approvalRequests.set(msg.requestId, { from: msg.from, plan: msg.content, status: 'pending' })
  }
  if (msg.type === 'shutdown_ack' && msg.requestId) {
    const req = shutdownRequests.get(msg.requestId)
    if (req) req.status = 'approved'
  }
}

// list_requests tool: query all pending protocol requests
const listRequestsTool: ToolDef = {
  name: 'list_requests',
  description: 'List all pending shutdown and plan approval requests.',
  input_schema: { type: 'object', properties: {} },
  run: () => {
    const shutdown = [...shutdownRequests.entries()].map(([id, r]) => \`shutdown:\${id} → \${r.target} (\${r.status})\`)
    const plans = [...approvalRequests.entries()].map(([id, r]) => \`plan:\${id} from \${r.from} (\${r.status})\`)
    return Promise.resolve([...shutdown, ...plans].join('\\n') || 'No pending requests.')
  },
}`,
      },
    },
  ],
}
