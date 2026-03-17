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
    { title: 'bootstrap() → stdin', desc: 'L66-72: Read stdin, push to history[]. First user message.' },
    { title: 'Enter agentLoop()', desc: 'L73: Call agentLoop(history). L42: while(true) begins.' },
    { title: 'client.messages.create()', desc: 'L43-49: API request with messages + tools.' },
    { title: 'messages.push assistant', desc: 'L50: Save response to messages[].' },
    { title: 'Check stop_reason', desc: 'L52: Branch — tool_use vs end_turn.' },
    { title: 'for block → runBash()', desc: 'L55-60: Iterate content, runBash(), collect results.' },
    { title: 'messages.push user', desc: 'L61: Push tool results. Loop back to L43.' },
    { title: 'stop_reason !== tool_use', desc: 'L52: return exits the loop. Done.' },
  ],
  zh: [
    { title: 'bootstrap() → stdin', desc: 'L66-72: 读取 stdin，推入 history[]。首条用户消息。' },
    { title: '进入 agentLoop()', desc: 'L73: 调用 agentLoop(history)。L42: while(true) 开始。' },
    { title: 'client.messages.create()', desc: 'L43-49: 携带 messages + tools 的 API 请求。' },
    { title: 'messages.push assistant', desc: 'L50: 将响应保存到 messages[]。' },
    { title: '检查 stop_reason', desc: 'L52: 分支 — tool_use 或 end_turn。' },
    { title: 'for block → runBash()', desc: 'L55-60: 遍历 content，runBash()，收集结果。' },
    { title: 'messages.push user', desc: 'L61: 推送工具结果。回到 L43 循环。' },
    { title: 'stop_reason !== tool_use', desc: 'L52: return 退出循环。完成。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['bootstrap'],
  ['bootstrap', 'while'],
  ['while', 'apiCall'],
  ['while', 'pushAssistant'],
  ['while', 'diamond'],
  ['while', 'forBlock'],
  ['while', 'pushUser'],
  ['diamond', 'return'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['boot->api'],
  ['boot->api'],
  ['api->push'],
  ['push->diamond'],
  ['diamond->for'],
  ['for->user', 'user->loop'],
  ['diamond->return'],
]

export default function Lesson01DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 8, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]

  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (key: string) => ae.includes(key) ? 'url(#dd01-aa)' : 'url(#dd01-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          1.1-core-loop.ts — agentLoop() execution trace
        </p>
        <svg viewBox="0 0 480 460" className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            <marker id="dd01-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd01-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* ── Edges (behind nodes) ── */}

          <motion.path d="M240,50 L240,88" fill="none" markerEnd={em('boot->api')}
            animate={{ stroke: es('boot->api'), strokeWidth: ew('boot->api') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,128 L240,144" fill="none" markerEnd={em('api->push')}
            animate={{ stroke: es('api->push'), strokeWidth: ew('api->push') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,180 L240,182" fill="none" markerEnd={em('push->diamond')}
            animate={{ stroke: es('push->diamond'), strokeWidth: ew('push->diamond') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,234 L240,250" fill="none" markerEnd={em('diamond->for')}
            animate={{ stroke: es('diamond->for'), strokeWidth: ew('diamond->for') }}
            transition={{ duration: 0.4 }} />
          <text x={254} y={243} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>tool_use</text>

          <motion.path d="M240,294 L240,310" fill="none" markerEnd={em('for->user')}
            animate={{ stroke: es('for->user'), strokeWidth: ew('for->user') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M274,208 L290,208" fill="none" markerEnd={em('diamond->return')}
            animate={{ stroke: es('diamond->return'), strokeWidth: ew('diamond->return') }}
            transition={{ duration: 0.4 }} />
          <text x={295} y={200} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>end_turn</text>

          <motion.path d="M120,328 L52,328 L52,108 L100,108" fill="none" strokeDasharray="4 2"
            markerEnd={em('user->loop')}
            animate={{ stroke: es('user->loop'), strokeWidth: ew('user->loop') }}
            transition={{ duration: 0.4 }} />
          {currentStep >= 6 && (
            <text x={62} y={220} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.activeEdgeStroke}>loop</text>
          )}

          {/* ── Nodes ── */}

          <motion.rect x={120} y={10} width={240} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('bootstrap'), stroke: ns('bootstrap') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={34} textAnchor="middle" fontSize={11} fontWeight={600} fontFamily="var(--font-mono)"
            animate={{ fill: nt('bootstrap') }} transition={{ duration: 0.4 }}>bootstrap() L66</motion.text>
          <text x={240} y={62} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            read stdin → history.push
          </text>

          <motion.rect x={40} y={60} width={400} height={370} rx={8} fill="none" strokeWidth={1.5}
            strokeDasharray="6 4"
            animate={{ stroke: an.includes('while') ? PAL.activeEdgeStroke : '#334155' }}
            transition={{ duration: 0.4 }} />
          <text x={55} y={78} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            while (true) L42
          </text>

          <motion.rect x={100} y={88} width={280} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('apiCall'), stroke: ns('apiCall') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={112} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('apiCall') }} transition={{ duration: 0.4 }}>client.messages.create() L43</motion.text>

          <motion.rect x={120} y={144} width={240} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('pushAssistant'), stroke: ns('pushAssistant') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={166} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('pushAssistant') }} transition={{ duration: 0.4 }}>messages.push(assistant) L50</motion.text>

          <motion.path d="M240,182 L274,208 L240,234 L206,208 Z" strokeWidth={1.5}
            animate={{ fill: nf('diamond'), stroke: ns('diamond') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={212} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('diamond') }} transition={{ duration: 0.4 }}>stop_reason?</motion.text>

          <motion.rect x={100} y={250} width={280} height={44} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('forBlock'), stroke: ns('forBlock') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={276} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('forBlock') }} transition={{ duration: 0.4 }}>for block → runBash() L55-60</motion.text>

          <motion.rect x={120} y={310} width={240} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('pushUser'), stroke: ns('pushUser') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={332} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('pushUser') }} transition={{ duration: 0.4 }}>messages.push(user) L61</motion.text>

          <motion.rect x={290} y={190} width={140} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('return'), stroke: ns('return') }} transition={{ duration: 0.4 }} />
          <motion.text x={360} y={212} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('return') }} transition={{ duration: 0.4 }}>return L52</motion.text>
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
