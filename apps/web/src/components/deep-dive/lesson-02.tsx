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
    { title: 'Tool call arrives', desc: 'L136: block.type === "tool_use". Response contains tool_use block.' },
    { title: 'Lookup handler', desc: 'L137: const handler = HANDLERS[block.name].' },
    { title: 'HANDLERS map', desc: 'L71-76: Lookup table. Highlight matched entry.' },
    { title: 'Handler executes', desc: 'L138-140: runRead() → safePath() → readFile().' },
    { title: 'Output collected', desc: 'L143: results.push({ tool_result }). Back to messages.' },
    { title: 'Multiple tools', desc: 'L136-144: One response can have multiple tool_use blocks.' },
  ],
  zh: [
    { title: '工具调用到达', desc: 'L136: block.type === "tool_use"。响应包含 tool_use 块。' },
    { title: '查找 handler', desc: 'L137: const handler = HANDLERS[block.name]。' },
    { title: 'HANDLERS 映射表', desc: 'L71-76: 查找表。高亮匹配项。' },
    { title: 'Handler 执行', desc: 'L138-140: runRead() → safePath() → readFile()。' },
    { title: '输出收集', desc: 'L143: results.push({ tool_result })。返回 messages。' },
    { title: '多工具调用', desc: 'L136-144: 一次响应可包含多个 tool_use 块。' },
  ],
}

const HANDLER_ENTRIES = [
  { id: 'bash', name: 'bash', fn: 'runBash', y: 140 },
  { id: 'read_file', name: 'read_file', fn: 'runRead', y: 166 },
  { id: 'write_file', name: 'write_file', fn: 'runWrite', y: 192 },
  { id: 'edit_file', name: 'edit_file', fn: 'runEdit', y: 218 },
]

const ACTIVE_ENTRY: (string | null)[] = [null, 'bash', 'read_file', 'read_file', 'read_file', 'read_file']
const ACTIVE_PHASE: string[] = ['arrive', 'lookup', 'handlers', 'execute', 'collect', 'parallel']

export default function Lesson02DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const activeEntry = ACTIVE_ENTRY[currentStep]
  const phase = ACTIVE_PHASE[currentStep]

  const isEntryActive = (id: string) => activeEntry === id
  const handlersActive = currentStep >= 2
  const executeActive = currentStep >= 3

  const ae: string[] = []
  if (currentStep > 0) ae.push('arrive->lookup')
  if (currentStep >= 2) ae.push('lookup->handlers')
  if (currentStep >= 3) ae.push('handlers->execute')
  if (currentStep >= 4) ae.push('execute->collect')
  const em = (k: string) => ae.includes(k) ? 'url(#dd02-aa)' : 'url(#dd02-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          1.2-tools.ts — HANDLERS dispatch execution trace
        </p>
        <svg viewBox="0 0 480 400" className="w-full" style={{ maxHeight: 400 }}>
          <defs>
            <marker id="dd02-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd02-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* ── Edges ── */}
          <motion.path d="M240,46 L240,62" fill="none" strokeWidth={1.5}
            animate={{ stroke: currentStep > 0 ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={em('arrive->lookup')} />
          <motion.path d="M240,98 L240,114" fill="none" strokeWidth={1.5}
            animate={{ stroke: handlersActive ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={em('lookup->handlers')} />
          <motion.path d="M240,254 L240,272" fill="none" strokeWidth={1.5}
            animate={{ stroke: executeActive ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={em('handlers->execute')} />
          <motion.path d="M240,316 L240,332" fill="none" strokeWidth={1.5}
            animate={{ stroke: currentStep >= 4 ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={em('execute->collect')} />

          {/* ── Nodes ── */}
          <motion.rect x={100} y={10} width={280} height={36} rx={6} strokeWidth={1.5}
            animate={{
              fill: phase === 'arrive' ? PAL.activeNodeFill : PAL.nodeFill,
              stroke: phase === 'arrive' ? PAL.activeNodeStroke : PAL.nodeStroke,
            }} />
          <motion.text x={240} y={32} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: phase === 'arrive' ? PAL.activeNodeText : PAL.nodeText }}>
            block.type === &quot;tool_use&quot; L136
          </motion.text>

          <motion.rect x={100} y={62} width={280} height={36} rx={6} strokeWidth={1.5}
            animate={{
              fill: phase === 'lookup' ? PAL.activeNodeFill : PAL.nodeFill,
              stroke: phase === 'lookup' ? PAL.activeNodeStroke : PAL.nodeStroke,
            }} />
          <motion.text x={240} y={84} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: phase === 'lookup' ? PAL.activeNodeText : PAL.nodeText }}>
            handler = HANDLERS[name] L137
          </motion.text>

          {/* HANDLERS box */}
          <motion.rect x={60} y={114} width={360} height={140} rx={8} strokeWidth={1.5}
            animate={{
              fill: handlersActive ? '#0f172a' : PAL.nodeFill,
              stroke: handlersActive ? PAL.activeNodeStroke : PAL.nodeStroke,
            }} />
          <text x={80} y={132} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            HANDLERS L71-76
          </text>

          {HANDLER_ENTRIES.map((entry) => {
            const active = isEntryActive(entry.id)
            return (
              <g key={entry.id}>
                <motion.rect x={80} y={entry.y} width={320} height={22} rx={4} strokeWidth={1}
                  animate={{
                    fill: active ? PAL.activeNodeFill + '40' : 'transparent',
                    stroke: active ? PAL.activeNodeStroke : 'transparent',
                  }} />
                <text x={95} y={entry.y + 15} fontSize={10} fontFamily="var(--font-mono)"
                  fill={active ? PAL.activeNodeText : PAL.nodeText}>
                  {entry.name}:
                </text>
                <text x={190} y={entry.y + 15} fontSize={9} fontFamily="var(--font-mono)"
                  fill={active ? '#2dd4bf' : '#64748b'}>
                  {entry.fn}()
                </text>
              </g>
            )
          })}

          <motion.rect x={100} y={272} width={280} height={44} rx={6} strokeWidth={1.5}
            animate={{
              fill: executeActive ? PAL.activeNodeFill : PAL.nodeFill,
              stroke: executeActive ? PAL.activeNodeStroke : PAL.nodeStroke,
            }} />
          <motion.text x={240} y={296} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: executeActive ? PAL.activeNodeText : PAL.nodeText }}>
            runRead() → safePath() → readFile()
          </motion.text>
          <text x={240} y={310} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            Handler executes (e.g. read_file)
          </text>

          <motion.rect x={100} y={332} width={280} height={36} rx={6} strokeWidth={1.5}
            animate={{
              fill: phase === 'collect' || phase === 'parallel' ? PAL.activeNodeFill : PAL.nodeFill,
              stroke: phase === 'collect' || phase === 'parallel' ? PAL.activeNodeStroke : PAL.nodeStroke,
            }} />
          <motion.text x={240} y={354} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: phase === 'collect' || phase === 'parallel' ? PAL.activeNodeText : PAL.nodeText }}>
            results.push({'{'} tool_result {'}'}) L143
          </motion.text>

          {currentStep === 5 && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <text x={420} y={190} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.activeNodeText}>
                Multiple tool_use
              </text>
              <text x={420} y={204} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                in one response
              </text>
            </motion.g>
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
