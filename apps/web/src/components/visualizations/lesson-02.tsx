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
    { title: 'The Dispatch Map', desc: 'A Record maps tool names to handler functions. The loop body never changes.' },
    { title: 'Route: bash', desc: "handlers['bash'](input). Name-based routing." },
    { title: 'Route: read_file', desc: 'Same pattern, different handler. Returns file contents as tool_result.' },
    { title: 'Route: write_file', desc: 'Every tool returns a tool_result injected back into messages[].' },
    { title: 'Route: edit_file', desc: 'Adding a new tool = adding one entry to the dispatch map.' },
    { title: 'Extensible by Design', desc: 'The while loop stays the same. You only grow the dispatch map.' },
  ],
  zh: [
    { title: '调度表', desc: 'Record 将工具名映射到处理函数。循环主体永不改变。' },
    { title: '路由：bash', desc: "handlers['bash'](input)。基于名称的路由。" },
    { title: '路由：read_file', desc: '相同模式，不同处理函数。以 tool_result 形式返回文件内容。' },
    { title: '路由：write_file', desc: '每个工具都返回一个 tool_result，注入回 messages[]。' },
    { title: '路由：edit_file', desc: '添加新工具 = 在调度表中添加一条记录。' },
    { title: '可扩展设计', desc: 'while 循环保持不变。你只需扩展调度表。' },
  ],
}

const TOOLS = [
  { id: 'bash', label: 'bash', sub: 'executes shell', color: '#f97316', cx: 79 },
  { id: 'read_file', label: 'read_file', sub: 'returns contents', color: '#0ea5e9', cx: 213 },
  { id: 'write_file', label: 'write_file', sub: 'creates file', color: '#10b981', cx: 347 },
  { id: 'edit_file', label: 'edit_file', sub: 'patches file', color: '#8b5cf6', cx: 481 },
]

const REQUESTS = [
  '',
  '{ name: "bash",\n  input: { command: "ls -la" } }',
  '{ name: "read_file",\n  input: { path: "src/auth.ts" } }',
  '{ name: "write_file",\n  input: { path: "config.json" } }',
  '{ name: "edit_file",\n  input: { path: "index.ts" } }',
  '',
]

const ACTIVE_TOOLS: string[][] = [
  [],
  ['bash'],
  ['read_file'],
  ['write_file'],
  ['edit_file'],
  ['bash', 'read_file', 'write_file', 'edit_file'],
]

export default function Lesson02Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const activeTool = ACTIVE_TOOLS[currentStep]
  const isActive = (id: string) => activeTool.includes(id)
  const request = REQUESTS[currentStep]

  const dispatchActive = currentStep > 0
  const nf = (id: string) => isActive(id) ? PAL.activeNodeFill : PAL.nodeFill
  const ns = (id: string) => isActive(id) ? PAL.activeNodeStroke : PAL.nodeStroke

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        {/* Incoming request display */}
        <div className="mb-4 rounded-lg border border-[#1e293b] bg-[#020617] px-3 py-2.5 min-h-[52px]">
          <span className="font-mono text-[10px] text-[#475569]">Incoming: </span>
          <AnimatePresence mode="wait">
            {request ? (
              <motion.span key={request} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="font-mono text-[11px] text-[#94a3b8] whitespace-pre">
                {request}
              </motion.span>
            ) : (
              <motion.span key="empty" initial={{ opacity: 0 }} animate={{ opacity: 0.3 }} exit={{ opacity: 0 }}
                className="font-mono text-[11px] text-[#475569]">
                waiting...
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* SVG dispatch diagram */}
        <svg viewBox="0 0 600 240" className="w-full" style={{ maxHeight: 220 }}>
          <defs>
            <marker id="l02-a" markerWidth="7" markerHeight="5" refX="6" refY="2.5" orient="auto">
              <polygon points="0 0,7 2.5,0 5" fill={PAL.edgeStroke} />
            </marker>
            <marker id="l02-aa" markerWidth="7" markerHeight="5" refX="6" refY="2.5" orient="auto">
              <polygon points="0 0,7 2.5,0 5" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* Lines from dispatcher to each tool */}
          {TOOLS.map((tool) => {
            const active = isActive(tool.id)
            return (
              <motion.path key={tool.id}
                d={`M300,69 L${tool.cx},150`} fill="none"
                animate={{
                  stroke: active ? PAL.activeEdgeStroke : PAL.edgeStroke,
                  strokeWidth: active ? 2 : 1.5,
                  opacity: active ? 1 : 0.5,
                }}
                transition={{ duration: 0.35 }}
                markerEnd={active ? 'url(#l02-aa)' : 'url(#l02-a)'}
              />
            )
          })}

          {/* + circle line (step 5 only) */}
          {currentStep === 5 && (
            <motion.path d="M300,69 L540,150" fill="none" strokeDasharray="5 3"
              initial={{ opacity: 0 }} animate={{ stroke: PAL.activeEdgeStroke, strokeWidth: 1.5, opacity: 1 }}
              transition={{ duration: 0.4 }} />
          )}

          {/* Dispatcher box */}
          <motion.rect x={220} y={25} width={160} height={44} rx={8} strokeWidth={1.5}
            animate={{
              fill: dispatchActive ? PAL.activeNodeFill : PAL.nodeFill,
              stroke: dispatchActive ? PAL.activeNodeStroke : PAL.nodeStroke,
            }}
            transition={{ duration: 0.4 }} />
          <motion.text x={300} y={50} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
            animate={{ fill: dispatchActive ? PAL.activeNodeText : PAL.nodeText }}
            transition={{ duration: 0.4 }}>
            Dispatcher
          </motion.text>
          <motion.text x={300} y={63} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: dispatchActive ? '#5eead4' : '#475569' }}
            transition={{ duration: 0.4 }}>
            handlers[tool.name]
          </motion.text>

          {/* Tool cards */}
          {TOOLS.map((tool) => {
            const active = isActive(tool.id)
            return (
              <g key={tool.id}>
                <motion.rect x={tool.cx - 55} y={150} width={110} height={60} rx={8} strokeWidth={1.5}
                  animate={{
                    fill: active ? tool.color + '22' : PAL.nodeFill,
                    stroke: active ? tool.color : PAL.nodeStroke,
                  }}
                  transition={{ duration: 0.35 }} />
                <motion.text x={tool.cx} y={173} textAnchor="middle" fontSize={11} fontWeight={700} fontFamily="var(--font-mono)"
                  animate={{ fill: active ? tool.color : PAL.nodeText }}
                  transition={{ duration: 0.35 }}>
                  {tool.label}
                </motion.text>
                <motion.text x={tool.cx} y={189} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                  animate={{ fill: active ? tool.color + 'bb' : '#334155' }}
                  transition={{ duration: 0.35 }}>
                  {tool.sub}
                </motion.text>
              </g>
            )
          })}

          {/* + new tool circle (step 5) */}
          <AnimatePresence>
            {currentStep === 5 && (
              <motion.g initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }} style={{ transformOrigin: '540px 180px' }}>
                <circle cx={540} cy={180} r={24} fill={PAL.nodeFill} stroke={PAL.activeNodeStroke}
                  strokeWidth={1.5} strokeDasharray="5 3" />
                <text x={540} y={185} textAnchor="middle" fontSize={18} fontFamily="var(--font-mono)"
                  fill={PAL.activeNodeText}>+</text>
              </motion.g>
            )}
          </AnimatePresence>
        </svg>

        {/* Code snippet */}
        <div className="mt-3 rounded-lg border border-[#1e293b] bg-[#020617] px-3 py-2.5 font-mono text-[11px]">
          <span className="text-[#475569]">const result = handlers</span>
          <AnimatePresence mode="wait">
            {activeTool.length === 1 ? (
              <motion.span key={activeTool[0]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <span className="text-[#f1f5f9]">[&quot;</span>
                <span style={{ color: TOOLS.find(t => t.id === activeTool[0])?.color ?? '#f1f5f9' }}>
                  {activeTool[0]}
                </span>
                <span className="text-[#f1f5f9]">&quot;]</span>
              </motion.span>
            ) : (
              <motion.span key="generic" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <span className="text-[#94a3b8]">[tool.name]</span>
              </motion.span>
            )}
          </AnimatePresence>
          <span className="text-[#475569]">(tool.input)</span>
        </div>
      </div>

      <StepControls
        currentStep={currentStep} totalSteps={totalSteps}
        onPrev={prev} onNext={next} onReset={reset}
        isPlaying={isPlaying} onToggleAutoPlay={toggleAutoPlay}
        stepTitle={steps[currentStep].title}
        stepDescription={steps[currentStep].desc}
      />
    </div>
  )
}
