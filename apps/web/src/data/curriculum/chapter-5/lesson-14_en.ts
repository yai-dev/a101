import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Team Protocol',
  subtitle: 'Typed messages with request/response pairing',
  keyInsight: 'One request-response pattern drives all team negotiation',
  description: 'Add message types and requestId to the mailbox so both sides know what kind of exchange they\'re in and which response matches which request.',
  problem: 'In 5.1, every message is just a string. The receiving agent has to guess whether it\'s a task, a status update, or a request for approval. Without typed messages and correlation IDs, multi-agent conversations become ambiguous and unreliable.',
  sections: [
    {
      title: 'Message types in this lesson',
      list: [
        'message / broadcast: plain communication.',
        'shutdown_request / shutdown_ack: graceful stop handshake (lead → teammate → lead).',
        'plan_submit / plan_response: teammate submits a plan before acting; lead approves or rejects.',
      ],
    },
    {
      title: 'The request/response pattern',
      code: {
        lang: 'typescript',
        snippet: `// Sender generates a requestId and stores it in a Map for tracking:
const requestId = crypto.randomUUID().slice(0, 8)  // short ID ties request ↔ response
await mailbox.deliver(name, 'lead', plan, 'plan_submit', requestId)

// Lead stores the request for tracking:
approvalRequests.set(requestId, { from: msg.from, plan: msg.content, status: 'pending' })

// Lead responds with the same requestId:
await mailbox.deliver('lead', req.from, decision, 'plan_response', requestId)
// echoing requestId back is how the sender knows which pending plan was answered`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: 'Both the shutdown handshake and the plan approval flow use the same request/response pattern. Understanding one means understanding both.',
      },
    },
  ],
  whatChanged: {
    from: '5.1 Agent Teams',
    rows: [
      { component: 'Message format', before: 'plain string', after: 'typed + requestId field' },
      { component: 'Shutdown', before: 'none', after: 'shutdown_request / shutdown_ack handshake' },
      { component: 'Plan approval', before: 'none', after: 'plan_submit / plan_response flow' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 14',
    prompts: [
      'Assign a task that requires plan approval before implementation',
      'Gracefully shut down all teammates after they finish',
      'Watch the requestId correlation in the debug output',
    ],
  },
  implementationSteps: [
    {
      title: 'Typed messages with correlation IDs',
      body: 'A plain string is ambiguous: is this a task, a status report, or an approval? Adding a type field makes intent explicit. A requestId field ties a response to its request so the sender can resolve the right pending Promise.',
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
      title: 'The shutdown handshake',
      body: 'Cleanly stopping a worker thread requires confirmation — otherwise the lead cannot know when it is safe to exit. The request/response handshake using typed messages and a matching requestId is the same pattern that scales to all two-party negotiations.',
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
      title: 'Plan approval before action',
      body: 'Letting a teammate act without review risks irreversible changes. The plan_submit / plan_response flow gives the lead a veto point: the teammate waits for approval before proceeding, and the lead sees the plan in its inbox like any other message.',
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
      title: 'Tracking protocol state',
      body: 'The lead\'s agent loop drains the inbox each turn and routes typed messages: plan_submit messages are stored in an approvalRequests map keyed by requestId; shutdown_ack messages resolve their pending shutdown request. The list_requests tool lets the agent inspect all pending requests at a glance.',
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
