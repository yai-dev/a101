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
    { title: 'Multiple agents with mailboxes', desc: 'Each agent has an inbox directory (.team/inbox/{name}.jsonl). Lead + teammates.' },
    { title: 'Agent A writes to B\'s mailbox', desc: 'send_message(to: B, content) → mailbox.deliver() appends JSON line to B\'s inbox.' },
    { title: 'Agent B\'s loop checks mailbox', desc: 'mailbox.drain(B) — file system polling each turn. Read all lines, clear file.' },
    { title: 'Message read and processed', desc: 'Inbox messages pushed to conversation. LLM processes, may call tools.' },
    { title: 'Response written back to A', desc: 'B calls send_message(to: A, content) → deliver to A\'s inbox.' },
    { title: 'A drains inbox, receives reply', desc: 'Lead drains inbox at start of each turn. Message flow complete.' },
  ],
  zh: [
    { title: '多代理与邮箱', desc: '每个代理有收件箱目录 (.team/inbox/{name}.jsonl)。Lead + 队友。' },
    { title: 'Agent A 写入 B 的邮箱', desc: 'send_message(to: B, content) → mailbox.deliver() 追加 JSON 行到 B 的收件箱。' },
    { title: 'Agent B 循环检查邮箱', desc: 'mailbox.drain(B) — 每轮文件系统轮询。读取所有行，清空文件。' },
    { title: '消息读取并处理', desc: '收件箱消息推入对话。LLM 处理，可能调用工具。' },
    { title: '回复写回 A', desc: 'B 调用 send_message(to: A, content) → 投递到 A 的收件箱。' },
    { title: 'A 清空收件箱，收到回复', desc: 'Lead 每轮开始时清空收件箱。消息流完成。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['lead', 'agentB', 'inboxA', 'inboxB'],
  ['lead', 'writeToB', 'inboxB'],
  ['agentB', 'pollB', 'inboxB'],
  ['agentB', 'process', 'inboxB'],
  ['agentB', 'writeToA', 'inboxA'],
  ['lead', 'drainA', 'inboxA'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['a->b'],
  ['b->poll'],
  ['poll->process'],
  ['process->write'],
  ['write->a'],
]

export default function Lesson13DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (k: string) => ae.includes(k) ? 'url(#dd13-aa)' : 'url(#dd13-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          5.1-team.ts — Mailbox communication execution trace
        </p>
        <svg viewBox="0 0 520 420" className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            <marker id="dd13-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd13-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* === Edges (drawn first) === */}

          {/* 1. lead → writeToB */}
          <motion.path d="M150,58 L150,110" fill="none" strokeWidth={ew('a->b')}
            animate={{ stroke: es('a->b') }} markerEnd={em('a->b')} />

          {/* 2. writeToB → inboxB (dashed connector) */}
          <motion.path d="M370,126 L370,340" fill="none" strokeWidth={1.5} strokeDasharray="4 2"
            animate={{ stroke: an.includes('inboxB') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={an.includes('inboxB') ? 'url(#dd13-aa)' : 'url(#dd13-a)'} />

          {/* 3. agentB → pollB */}
          <motion.path d="M430,76 L370,180" fill="none" strokeWidth={ew('b->poll')}
            animate={{ stroke: es('b->poll') }} markerEnd={em('b->poll')} />

          {/* 4. pollB → process */}
          <motion.path d="M260,212 L260,240" fill="none" strokeWidth={ew('poll->process')}
            animate={{ stroke: es('poll->process') }} markerEnd={em('poll->process')} />

          {/* 5. process → writeToA */}
          <motion.path d="M260,272 L260,300" fill="none" strokeWidth={ew('process->write')}
            animate={{ stroke: es('process->write') }} markerEnd={em('process->write')} />

          {/* 6. writeToA → inboxA (dashed) */}
          <motion.path d="M150,316 L90,340" fill="none" strokeWidth={ew('write->a')} strokeDasharray="4 2"
            animate={{ stroke: es('write->a') }} markerEnd={em('write->a')} />

          {/* 7. inboxA → drainA (dashed connector) */}
          <motion.path d="M90,372 L150,370" fill="none" strokeWidth={1.5} strokeDasharray="4 2"
            animate={{ stroke: an.includes('inboxA') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={an.includes('inboxA') ? 'url(#dd13-aa)' : 'url(#dd13-a)'} />

          {/* === Nodes === */}

          {/* Agent A (Lead) */}
          <motion.rect x={30} y={40} width={120} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('lead'), stroke: ns('lead') }} transition={{ duration: 0.4 }} />
          <motion.text x={90} y={62} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('lead') }}>Agent A (Lead)</motion.text>

          {/* Agent B */}
          <motion.rect x={370} y={40} width={120} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('agentB'), stroke: ns('agentB') }} transition={{ duration: 0.4 }} />
          <motion.text x={430} y={62} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('agentB') }}>Agent B</motion.text>

          {/* writeToB */}
          <motion.rect x={150} y={110} width={220} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('writeToB'), stroke: ns('writeToB') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={130} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('writeToB') }}>send_message(to: B)</motion.text>

          {/* pollB */}
          <motion.rect x={150} y={180} width={220} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('pollB'), stroke: ns('pollB') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={200} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('pollB') }}>mailbox.drain(B)</motion.text>

          {/* process */}
          <motion.rect x={150} y={240} width={220} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('process'), stroke: ns('process') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={260} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('process') }}>Read &amp; process messages</motion.text>

          {/* writeToA */}
          <motion.rect x={150} y={300} width={220} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('writeToA'), stroke: ns('writeToA') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={320} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('writeToA') }}>send_message(to: A)</motion.text>

          {/* drainA */}
          <motion.rect x={150} y={370} width={220} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('drainA'), stroke: ns('drainA') }} transition={{ duration: 0.4 }} />
          <motion.text x={260} y={390} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('drainA') }}>mailbox.drain(lead)</motion.text>

          {/* Inbox A */}
          <motion.rect x={30} y={340} width={120} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('inboxA'), stroke: ns('inboxA') }} transition={{ duration: 0.4 }} />
          <motion.text x={90} y={360} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('inboxA') }}>inbox/A.jsonl</motion.text>

          {/* Inbox B */}
          <motion.rect x={370} y={340} width={120} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('inboxB'), stroke: ns('inboxB') }} transition={{ duration: 0.4 }} />
          <motion.text x={430} y={360} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('inboxB') }}>inbox/B.jsonl</motion.text>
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
