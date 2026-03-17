'use client'
import { motion, AnimatePresence } from 'framer-motion'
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
    { title: 'createSteeringQueue()', desc: 'L27-40: readline listener starts in background.' },
    { title: 'Outer + inner loop', desc: 'L168: Outer while. L173: Inner while begins.' },
    { title: 'steering.drain()', desc: 'L165: Check queue. Empty first time.' },
    { title: 'API call → tool exec', desc: 'L179-193: API call, then tool execution (inner iter).' },
    { title: 'User types during tools', desc: 'L31: queue.push(line). Async fill.' },
    { title: 'drain() returns queued', desc: 'L197: After tool result, drain() returns message.' },
    { title: 'Inject into messages', desc: 'L174-177: pending → messages.push(). Inner continues.' },
    { title: 'end_turn + no pending', desc: 'L183: stop_reason end_turn. L201: break → done.' },
  ],
  zh: [
    { title: 'createSteeringQueue()', desc: 'L27-40: readline 监听器在后台启动。' },
    { title: '外层 + 内层循环', desc: 'L168: 外层 while。L173: 内层 while 开始。' },
    { title: 'steering.drain()', desc: 'L165: 检查队列。首次为空。' },
    { title: 'API 调用 → 工具执行', desc: 'L179-193: API 调用，然后工具执行（内层迭代）。' },
    { title: '工具运行时用户输入', desc: 'L31: queue.push(line)。异步填充。' },
    { title: 'drain() 返回排队消息', desc: 'L197: 工具结果后，drain() 返回消息。' },
    { title: '注入 messages', desc: 'L174-177: pending → messages.push()。内层继续。' },
    { title: 'end_turn + 无待处理', desc: 'L183: stop_reason end_turn。L201: break → 完成。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['createQueue'],
  ['outerLoop', 'innerLoop'],
  ['drain'],
  ['apiCall', 'toolExec'],
  ['queuePush'],
  ['drainReturn'],
  ['inject'],
  ['endTurn', 'break'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['queue->outer'],
  [],
  ['drain->api', 'api->tool'],
  [],
  ['tool->drain2'],
  ['drain2->inject'],
  ['inject->end'],
]

export default function Lesson03DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (key: string) => ae.includes(key) ? 'url(#dd03-aa)' : 'url(#dd03-a)'

  const showQueueContent = currentStep >= 4 && currentStep <= 5

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          1.3-steering.ts — dual-loop + steering queue trace
        </p>
        <svg viewBox="0 0 560 440" className="w-full" style={{ maxHeight: 400 }}>
          <defs>
            <marker id="dd03-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd03-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* ── Left column edges (behind nodes) ── */}

          <motion.path d="M140,44 L140,52" fill="none" markerEnd={em('queue->outer')}
            animate={{ stroke: es('queue->outer'), strokeWidth: ew('queue->outer') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M140,140 L140,156" fill="none" markerEnd={em('drain->api')}
            animate={{ stroke: es('drain->api'), strokeWidth: ew('drain->api') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M140,188 L140,204" fill="none" markerEnd={em('api->tool')}
            animate={{ stroke: es('api->tool'), strokeWidth: ew('api->tool') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M140,244 L140,260" fill="none" markerEnd={em('tool->drain2')}
            animate={{ stroke: es('tool->drain2'), strokeWidth: ew('tool->drain2') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M140,292 L140,308" fill="none" markerEnd={em('drain2->inject')}
            animate={{ stroke: es('drain2->inject'), strokeWidth: ew('drain2->inject') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M140,340 L140,356" fill="none" markerEnd={em('inject->end')}
            animate={{ stroke: es('inject->end'), strokeWidth: ew('inject->end') }}
            transition={{ duration: 0.4 }} />

          {/* ── Left column nodes ── */}

          <motion.rect x={30} y={8} width={220} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('createQueue'), stroke: ns('createQueue') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={30} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('createQueue') }} transition={{ duration: 0.4 }}>createSteeringQueue() L27</motion.text>

          <motion.rect x={30} y={52} width={220} height={360} rx={8} fill="none" strokeWidth={1.5}
            strokeDasharray="5 3"
            animate={{ stroke: an.includes('outerLoop') ? PAL.activeEdgeStroke : '#334155' }}
            transition={{ duration: 0.4 }} />
          <text x={42} y={68} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            while (true) L168
          </text>

          <motion.rect x={45} y={82} width={190} height={310} rx={6} fill="none" strokeWidth={1}
            animate={{ stroke: an.includes('innerLoop') ? PAL.activeEdgeStroke : '#334155' }}
            transition={{ duration: 0.4 }} />
          <text x={58} y={98} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            while (hasTools || pending)
          </text>

          <motion.rect x={55} y={108} width={170} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('drain'), stroke: ns('drain') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={128} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('drain') }} transition={{ duration: 0.4 }}>pending = drain() L165</motion.text>

          <motion.rect x={55} y={156} width={170} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('apiCall'), stroke: ns('apiCall') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={176} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('apiCall') }} transition={{ duration: 0.4 }}>messages.create() L179</motion.text>

          <motion.rect x={55} y={204} width={170} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('toolExec'), stroke: ns('toolExec') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={226} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('toolExec') }} transition={{ duration: 0.4 }}>HANDLERS[name] L185</motion.text>
          <text x={140} y={238} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            tool running…
          </text>

          <motion.rect x={55} y={260} width={170} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('drainReturn'), stroke: ns('drainReturn') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={280} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('drainReturn') }} transition={{ duration: 0.4 }}>pending = drain() L197</motion.text>

          <motion.rect x={55} y={308} width={170} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('inject'), stroke: ns('inject') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={328} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('inject') }} transition={{ duration: 0.4 }}>messages.push(msg) L175</motion.text>

          <motion.rect x={55} y={356} width={170} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('endTurn'), stroke: ns('endTurn') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={376} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('endTurn') }} transition={{ duration: 0.4 }}>stop_reason end_turn</motion.text>
          <text x={140} y={388} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            break L201
          </text>

          {/* ── Right panel: queue buffer ── */}

          <rect x={280} y={52} width={260} height={200} rx={8} fill="#020617" stroke="#1e293b" strokeWidth={1} />
          <text x={295} y={78} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            queue: string[] (L28)
          </text>
          <text x={295} y={92} fontSize={8} fontFamily="var(--font-mono)" fill="#475569">
            rl.on(&apos;line&apos;) L31
          </text>

          {!showQueueContent && (
            <text x={410} y={140} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill="#475569">
              [ empty ]
            </text>
          )}

          <AnimatePresence>
            {showQueueContent && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <rect x={300} y={110} width={220} height={50} rx={6} fill="#422006" stroke="#b45309" strokeWidth={1} />
                <text x={410} y={132} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill="#fbbf24">
                  queue.push(line) L31
                </text>
                <text x={410} y={148} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill="#94a3b8">
                  &quot;only show .ts files&quot;
                </text>
              </motion.g>
            )}
          </AnimatePresence>

          {currentStep >= 5 && (
            <motion.path d="M280,156 L250,156 L250,280 L225,280" fill="none" stroke={PAL.activeEdgeStroke}
              strokeWidth={1.5} strokeDasharray="4 2" markerEnd="url(#dd03-aa)"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
          )}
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
