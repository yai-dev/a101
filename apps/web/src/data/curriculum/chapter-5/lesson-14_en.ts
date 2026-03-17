import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Team Protocol',
  subtitle: 'Typed messages with request/response pairing',
  keyInsight: 'Typed messages plus requestId turn the mailbox into a structured protocol layer — one pattern for shutdown, approval, and any future negotiation.',
  description: 'Extend the mailbox with message types and correlation IDs. Both sides know the exchange kind (plan_submit vs shutdown_request) and which response pairs with which request. The same request-response pattern scales to all two-party negotiations.',
  problem: 'Fire-and-forget messages work for one-way notifications, but coordination often needs request-response: "submit a plan and wait for approval," "request shutdown and confirm." Without typed messages and correlation IDs, the receiver cannot route correctly, and the sender cannot match replies to pending requests.',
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
      body: 'Why types? A string alone cannot distinguish "here is my plan" from "I am shutting down." The receiver needs to route: plan_submit → approvalRequests map, shutdown_ack → resolve shutdown promise. Why requestId? Multiple requests can be in flight; echoing it back in the response lets the sender correlate without guessing.',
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
      body: 'Shutdown cannot be fire-and-forget: the lead must know when the teammate has acknowledged and exited. The handshake (shutdown_request → shutdown_ack, same requestId) is the canonical request-response pattern. Once you have it, plan approval and any future negotiation reuse the same mechanics.',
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
      body: 'Unreviewed action risks irreversible changes. The plan_submit / plan_response flow inserts a gate: the teammate blocks until the lead approves or rejects. The lead sees the plan in its inbox, decides, and replies with the same requestId. The teammate unblocks and proceeds only on approval.',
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
      body: 'The lead maintains protocol state in Maps keyed by requestId. Each inbox drain routes by type: plan_submit → approvalRequests, shutdown_ack → resolve shutdown. The LLM does not manage these Maps directly; list_requests exposes pending state so the agent can decide when to approve or wait. State lives in the process; messages are the transport.',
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
