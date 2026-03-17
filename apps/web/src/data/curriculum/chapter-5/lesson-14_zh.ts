import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '团队协议',
  subtitle: '有类型、有请求-响应配对的消息',
  keyInsight: '类型化消息加上 requestId，把邮箱升级为结构化协议层——关机、审批及未来所有协商共用同一模式。',
  description: '扩展邮箱：增加消息类型和关联 ID。收发双方都清楚交互种类（plan_submit 还是 shutdown_request）以及响应对应的请求。同一请求-响应模式可复用到所有双方协商。',
  problem: '单向通知用 fire-and-forget 即可，但协调往往需要请求-响应：「提交计划并等待审批」「请求关机并确认」。没有类型化消息和关联 ID，接收方无法正确路由，发送方也无法将回复与待处理请求一一对应。',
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
      body: '为何要类型？纯字符串无法区分「这是我的计划」和「我要关机」。接收方需要路由：plan_submit → approvalRequests 映射，shutdown_ack → 解析关机 Promise。为何要 requestId？多个请求可能同时进行；响应中回传 requestId 让发送方能准确关联，无需猜测。',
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
      body: '关机不能 fire-and-forget：lead 必须确认队员已响应并退出。握手（shutdown_request → shutdown_ack，同一 requestId）是标准的请求-响应模式。一旦建立，计划审批及未来所有协商都复用同一机制。',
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
      body: '未经审查的行动有不可逆风险。plan_submit / plan_response 流程插入一道关卡：队员阻塞直到 lead 批准或拒绝。lead 在收件箱中看到计划、决策，并用同一 requestId 回复。队员仅在获批后解除阻塞并继续。',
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
      body: 'lead 在按 requestId 索引的 Map 中维护协议状态。每次 inbox drain 按类型路由：plan_submit → approvalRequests，shutdown_ack → 解析关机。LLM 不直接管理这些 Map；list_requests 暴露待处理状态，让 agent 决定何时批准或等待。状态在进程内，消息是传输层。',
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
