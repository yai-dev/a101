'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Sequential vs Parallel', desc: 'Same turn, multiple tool_use blocks. Sequential: one after another. Parallel: all at once.' },
    { title: 'Sequential (for-await)', desc: 'read_file A → wait → read_file B → wait → read_file C. Total time = sum of each.' },
    { title: 'Parallel (Promise.allSettled)', desc: 'All three read_file calls start together. Total time ≈ max of each.' },
    { title: 'Partial Failure', desc: 'If read_file B fails, sequential aborts. With allSettled, A and C still return.' },
    { title: 'Results to LLM', desc: 'Each tool_result (success or error) goes back. LLM decides how to recover.' },
    { title: 'The Pattern', desc: 'Filter tool_use blocks → map to handlers → Promise.allSettled → map outcomes to tool_result.' },
  ],
  zh: [
    { title: '串行 vs 并行', desc: '同一轮，多个 tool_use 块。串行：一个接一个。并行：同时执行。' },
    { title: '串行（for-await）', desc: 'read_file A → 等待 → read_file B → 等待 → read_file C。总耗时 = 各工具耗时之和。' },
    { title: '并行（Promise.allSettled）', desc: '三个 read_file 同时启动。总耗时 ≈ 最慢的那个。' },
    { title: '部分失败', desc: '若 read_file B 失败，串行会中断。用 allSettled，A 和 C 仍会返回结果。' },
    { title: '结果返回 LLM', desc: '每个 tool_result（成功或错误）都会返回。LLM 决定如何恢复。' },
    { title: '模式', desc: '过滤 tool_use 块 → 映射到 handler → Promise.allSettled → 将结果映射为 tool_result。' },
  ],
}

const LANE_Y = { tool1: 72, tool2: 140, tool3: 208 }
const TL_START = 80
const TL_END = 520

interface Block {
  lane: 'tool1' | 'tool2' | 'tool3'
  x1: number
  x2: number
  label: string
  status: 'running' | 'done' | 'error'
}

function getState(step: number): { blocks: Block[]; mode: 'sequential' | 'parallel' } {
  const mode: 'sequential' | 'parallel' = step < 2 ? 'sequential' : 'parallel'
  const blocks: Block[] = []

  if (step === 0) {
    blocks.push({ lane: 'tool1', x1: TL_START, x2: 180, label: 'read_file A', status: 'running' })
    blocks.push({ lane: 'tool2', x1: 0, x2: 0, label: 'read_file B', status: 'running' })
    blocks.push({ lane: 'tool3', x1: 0, x2: 0, label: 'read_file C', status: 'running' })
  }
  if (step === 1) {
    blocks.push({ lane: 'tool1', x1: TL_START, x2: 180, label: 'read_file A', status: 'done' })
    blocks.push({ lane: 'tool2', x1: 200, x2: 360, label: 'read_file B', status: 'running' })
    blocks.push({ lane: 'tool3', x1: 0, x2: 0, label: 'read_file C', status: 'running' })
  }
  if (step === 2) {
    blocks.push({ lane: 'tool1', x1: TL_START, x2: 180, label: 'read_file A', status: 'running' })
    blocks.push({ lane: 'tool2', x1: TL_START, x2: 180, label: 'read_file B', status: 'running' })
    blocks.push({ lane: 'tool3', x1: TL_START, x2: 180, label: 'read_file C', status: 'running' })
  }
  if (step === 3) {
    blocks.push({ lane: 'tool1', x1: TL_START, x2: 180, label: 'read_file A', status: 'done' })
    blocks.push({ lane: 'tool2', x1: TL_START, x2: 180, label: 'read_file B', status: 'error' })
    blocks.push({ lane: 'tool3', x1: TL_START, x2: 180, label: 'read_file C', status: 'done' })
  }
  if (step >= 4) {
    blocks.push({ lane: 'tool1', x1: TL_START, x2: 180, label: 'read_file A', status: 'done' })
    blocks.push({ lane: 'tool2', x1: TL_START, x2: 180, label: 'read_file B', status: 'error' })
    blocks.push({ lane: 'tool3', x1: TL_START, x2: 180, label: 'read_file C', status: 'done' })
  }

  return { blocks, mode }
}

const LANE_COLORS = {
  tool1: { stroke: '#818cf8', fill: '#1e1b4b' },
  tool2: { stroke: '#34d399', fill: '#022c22' },
  tool3: { stroke: '#fb923c', fill: '#2c1400' },
}

const STATUS_COLORS = {
  running: { stroke: '#64748b', fill: '#334155' },
  done: { stroke: '#22c55e', fill: '#14532d' },
  error: { stroke: '#ef4444', fill: '#450a0a' },
}

export default function Lesson12Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const { blocks, mode } = getState(currentStep)

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex gap-2 mb-3">
          <div className={`rounded px-2.5 py-1 text-xs font-mono transition-colors ${mode === 'sequential' ? 'bg-amber-900/40 text-amber-300 border border-amber-700/40' : 'bg-slate-800/50 text-slate-600 border border-slate-700/30'}`}>
            sequential (for-await)
          </div>
          <div className={`rounded px-2.5 py-1 text-xs font-mono transition-colors ${mode === 'parallel' ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-700/40' : 'bg-slate-800/50 text-slate-600 border border-slate-700/30'}`}>
            parallel (Promise.allSettled)
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg viewBox="0 0 560 260" className="w-full min-w-[340px]" style={{ height: '200px' }}>
            {/* Lane labels */}
            <text x="12" y={LANE_Y.tool1 + 4} fill="#a5b4fc" fontSize="10" fontFamily="var(--font-mono)">read_file A</text>
            <text x="12" y={LANE_Y.tool2 + 4} fill="#6ee7b7" fontSize="10" fontFamily="var(--font-mono)">read_file B</text>
            <text x="12" y={LANE_Y.tool3 + 4} fill="#fdba74" fontSize="10" fontFamily="var(--font-mono)">read_file C</text>

            {/* Lane lines */}
            <line x1={TL_START} y1={LANE_Y.tool1} x2={TL_END} y2={LANE_Y.tool1} stroke="#1e293b" strokeWidth="0.8" strokeDasharray="4 3" />
            <line x1={TL_START} y1={LANE_Y.tool2} x2={TL_END} y2={LANE_Y.tool2} stroke="#1e293b" strokeWidth="0.8" strokeDasharray="4 3" />
            <line x1={TL_START} y1={LANE_Y.tool3} x2={TL_END} y2={LANE_Y.tool3} stroke="#1e293b" strokeWidth="0.8" strokeDasharray="4 3" />

            {/* Blocks */}
            <AnimatePresence>
              {blocks.filter(b => b.x2 > b.x1).map((block, i) => {
                const laneC = LANE_COLORS[block.lane]
                const statusC = STATUS_COLORS[block.status]
                return (
                  <motion.g key={`${block.lane}-${i}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <rect
                      x={block.x1} y={LANE_Y[block.lane] - 14}
                      width={block.x2 - block.x1} height="24" rx="4"
                      fill={statusC.fill}
                      stroke={statusC.stroke}
                      strokeWidth="1.2"
                    />
                    <text x={block.x1 + (block.x2 - block.x1) / 2} y={LANE_Y[block.lane] + 2}
                      textAnchor="middle" fill={statusC.stroke} fontSize="9" fontFamily="var(--font-mono)">
                      {block.status === 'error' ? 'Error' : block.status === 'done' ? '✓' : '…'}
                    </text>
                  </motion.g>
                )
              })}
            </AnimatePresence>

            {/* Time axis */}
            <text x={TL_START} y="248" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">t</text>
            <text x={TL_END - 20} y="248" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">t+Δt</text>
          </svg>
        </div>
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
