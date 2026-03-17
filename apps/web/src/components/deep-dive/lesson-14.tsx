'use client'
import { motion } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const PAL = {
  nodeFill: '#0f172a',
  nodeStroke: '#334155',
  activeNodeFill: '#134e4a',
  activeNodeStroke: '#2dd4bf',
  edgeStroke: '#334155',
  activeEdgeStroke: '#0d9488',
  nodeText: '#94a3b8',
  activeNodeText: '#f1f5f9',
}

const STEPS = {
  en: [
    { title: 'Agent sends request with unique ID', desc: 'submit_plan / request_shutdown — crypto.randomUUID().slice(0,8) for requestId.' },
    { title: 'Request written as JSON file', desc: 'mailbox.deliver() appends to inbox with type + requestId. File-based storage.' },
    { title: 'Receiver reads request, processes', desc: 'mailbox.drain() returns messages. approvalRequests / shutdownRequests Maps.' },
    { title: 'Response written with matching ID', desc: 'approve_plan / reject_plan — deliver with same requestId for correlation.' },
    { title: 'Sender polls for response file', desc: 'Teammate drains inbox each turn. plan_response / shutdown_ack with requestId.' },
    { title: 'Timeout and retry logic', desc: 'RequestStatus: pending → approved/rejected. list_requests for pending items.' },
  ],
  zh: [
    { title: '代理发送带唯一 ID 的请求', desc: 'submit_plan / request_shutdown — crypto.randomUUID().slice(0,8) 生成 requestId。' },
    { title: '请求写入 JSON 文件', desc: 'mailbox.deliver() 追加到收件箱，带 type + requestId。基于文件的存储。' },
    { title: '接收方读取并处理请求', desc: 'mailbox.drain() 返回消息。approvalRequests / shutdownRequests Maps。' },
    { title: '响应写入匹配的 ID', desc: 'approve_plan / reject_plan — 用相同 requestId 投递以关联。' },
    { title: '发送方轮询响应文件', desc: '队友每轮清空收件箱。plan_response / shutdown_ack 带 requestId。' },
    { title: '超时与重试逻辑', desc: 'RequestStatus: pending → approved/rejected。list_requests 查看待处理项。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['sender', 'requestId'],
  ['writeRequest', 'jsonFile'],
  ['receiver', 'drain'],
  ['writeResponse', 'matchId'],
  ['sender', 'poll'],
  ['timeout'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['send->write'],
  ['write->receive'],
  ['process->response'],
  ['response->poll'],
  ['poll->timeout'],
]

export default function Lesson14DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]

  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (k: string) => ae.includes(k) ? 'url(#dd14-aa)' : 'url(#dd14-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          5.2-protocol.ts — Request-response protocol execution trace
        </p>
        <svg viewBox="0 0 520 410" className="w-full" style={{ maxHeight: 410 }}>
          <defs>
            <marker id="dd14-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd14-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* === Edges (drawn first) === */}

          {/* 1. sender → writeRequest */}
          <motion.path d="M210,48 L180,54" fill="none" strokeWidth={ew('send->write')}
            animate={{ stroke: es('send->write') }} markerEnd={em('send->write')} />

          {/* 2. writeRequest → jsonFile */}
          <motion.path d="M260,86 L260,100" fill="none" strokeWidth={1.5}
            animate={{ stroke: an.includes('jsonFile') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={an.includes('jsonFile') ? 'url(#dd14-aa)' : 'url(#dd14-a)'} />

          {/* 3. jsonFile → drain (right to receiver area) */}
          <motion.path d="M340,114 L310,100" fill="none" strokeWidth={ew('write->receive')}
            animate={{ stroke: es('write->receive') }} markerEnd={em('write->receive')} />

          {/* 4. drain → writeResponse */}
          <motion.path d="M400,144 L400,168" fill="none" strokeWidth={ew('process->response')}
            animate={{ stroke: es('process->response') }} markerEnd={em('process->response')} />

          {/* 5. writeResponse → matchId */}
          <motion.path d="M400,204 L400,224" fill="none" strokeWidth={1.5}
            animate={{ stroke: an.includes('matchId') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={an.includes('matchId') ? 'url(#dd14-aa)' : 'url(#dd14-a)'} />

          {/* 6. matchId → poll (diagonal, dashed) */}
          <motion.path d="M310,238 L210,280" fill="none" strokeWidth={ew('response->poll')} strokeDasharray="4 2"
            animate={{ stroke: es('response->poll') }} markerEnd={em('response->poll')} />

          {/* 7. poll → timeout */}
          <motion.path d="M120,316 L120,332" fill="none" strokeWidth={ew('poll->timeout')}
            animate={{ stroke: es('poll->timeout') }} markerEnd={em('poll->timeout')} />

          {/* === Nodes === */}

          {/* sender */}
          <motion.rect x={30} y={30} width={180} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('sender'), stroke: ns('sender') }} transition={{ duration: 0.4 }} />
          <motion.text x={120} y={52} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('sender') }}>Sender (Teammate)</motion.text>

          {/* requestId */}
          <motion.rect x={30} y={82} width={180} height={28} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('requestId'), stroke: ns('requestId') }} transition={{ duration: 0.4 }} />
          <motion.text x={120} y={100} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('requestId') }}>requestId: abc123</motion.text>

          {/* writeRequest (center) */}
          <motion.rect x={180} y={54} width={160} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('writeRequest'), stroke: ns('writeRequest') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={74} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('writeRequest') }}>submit_plan()</motion.text>

          {/* jsonFile (center) */}
          <motion.rect x={180} y={100} width={160} height={28} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('jsonFile'), stroke: ns('jsonFile') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={118} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('jsonFile') }}>inbox/lead.jsonl</motion.text>

          {/* receiver */}
          <motion.rect x={310} y={30} width={180} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('receiver'), stroke: ns('receiver') }} transition={{ duration: 0.4 }} />
          <motion.text x={400} y={52} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('receiver') }}>Receiver (Lead)</motion.text>

          {/* drain */}
          <motion.rect x={310} y={100} width={180} height={44} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('drain'), stroke: ns('drain') }} transition={{ duration: 0.4 }} />
          <motion.text x={400} y={122} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('drain') }}>mailbox.drain()</motion.text>
          <text x={400} y={136} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            approvalRequests.set()
          </text>

          {/* writeResponse */}
          <motion.rect x={310} y={168} width={180} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('writeResponse'), stroke: ns('writeResponse') }} transition={{ duration: 0.4 }} />
          <motion.text x={400} y={190} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('writeResponse') }}>approve_plan(req_id)</motion.text>

          {/* matchId */}
          <motion.rect x={310} y={224} width={180} height={28} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('matchId'), stroke: ns('matchId') }} transition={{ duration: 0.4 }} />
          <motion.text x={400} y={242} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('matchId') }}>plan_response + req_id</motion.text>

          {/* poll */}
          <motion.rect x={30} y={280} width={180} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('poll'), stroke: ns('poll') }} transition={{ duration: 0.4 }} />
          <motion.text x={120} y={302} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('poll') }}>Teammate drains inbox</motion.text>

          {/* timeout */}
          <motion.rect x={30} y={332} width={180} height={44} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('timeout'), stroke: ns('timeout') }} transition={{ duration: 0.4 }} />
          <motion.text x={120} y={354} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('timeout') }}>RequestStatus: pending</motion.text>
          <text x={120} y={368} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            list_requests / retry
          </text>
        </svg>
      </div>
      <StepControls
        currentStep={currentStep}
        totalSteps={totalSteps}
        onPrev={prev}
        onNext={next}
        onReset={reset}
        isPlaying={isPlaying}
        onToggleAutoPlay={toggleAutoPlay}
        stepTitle={steps[currentStep].title}
        stepDescription={steps[currentStep].desc}
      />
    </div>
  )
}
