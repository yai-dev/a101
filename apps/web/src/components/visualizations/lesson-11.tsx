'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Three Lanes', desc: 'Main agent loop plus daemon worker threads for background tasks.' },
    { title: 'Main Thread Working', desc: 'Main loop processes user requests normally.' },
    { title: 'Spawn Background Job', desc: 'background_run() starts a Worker thread and returns a job ID immediately. Main loop continues.' },
    { title: 'Two Jobs Running', desc: 'Multiple background jobs run concurrently. Main loop is not blocked.' },
    { title: 'Job 1 Completes', desc: 'Worker thread posts result to notification queue.' },
    { title: 'Queue Fills', desc: 'Results accumulate in the queue, invisible to the model during this turn.' },
    { title: 'flush() Before LLM Call', desc: 'Just before the next API call, all queued results are injected as tool_results into messages[].' },
  ],
  zh: [
    { title: '三条泳道', desc: '主 Agent 循环加上后台任务的守护 Worker 线程。' },
    { title: '主线程工作中', desc: '主循环正常处理用户请求。' },
    { title: '启动后台任务', desc: 'background_run() 启动 Worker 线程并立即返回任务 ID，主循环继续。' },
    { title: '两个任务并行', desc: '多个后台任务并发运行，主循环不被阻塞。' },
    { title: '任务 1 完成', desc: 'Worker 线程将结果发布到通知队列。' },
    { title: '队列填充', desc: '结果在队列中积累，在本轮中对模型不可见。' },
    { title: '调用 LLM 前执行 flush()', desc: '在下次 API 调用前，所有排队结果作为 tool_result 注入 messages[]。' },
  ],
}

const LANE_Y = { main: 56, bg1: 130, bg2: 200 }
const TL_START = 140
const TL_END = 620

interface QueueItem {
  id: string
  text: string
}

function getLaneLabel(lane: string) {
  if (lane === 'main') return { color: '#a78bfa', label: 'Main Thread', textColor: '#c4b5fd' }
  if (lane === 'bg1') return { color: '#fbbf24', label: 'Background Job 1', textColor: '#fde68a' }
  return { color: '#38bdf8', label: 'Background Job 2', textColor: '#bae6fd' }
}

interface Block {
  lane: 'main' | 'bg1' | 'bg2'
  x1: number
  x2: number
  label: string
  glow?: boolean
}

interface Arrow {
  fromX: number
  fromY: number
  toX: number
  toY: number
}

function getState(step: number): {
  blocks: Block[]
  arrows: Arrow[]
  queue: QueueItem[]
  flushAnim: boolean
} {
  const blocks: Block[] = []
  const arrows: Arrow[] = []
  const queue: QueueItem[] = []
  let flushAnim = false

  if (step >= 1) {
    blocks.push({ lane: 'main', x1: TL_START, x2: step >= 6 ? TL_END : 360, label: 'processing request', glow: step < 2 })
  }
  if (step >= 2) {
    blocks.push({ lane: 'bg1', x1: 240, x2: step >= 4 ? 420 : TL_END, label: 'background_run() job:abc', glow: step === 2 })
  }
  if (step >= 3) {
    blocks.push({ lane: 'bg2', x1: 300, x2: step >= 5 ? 500 : TL_END, label: 'background_run() job:xyz', glow: step === 3 })
  }
  if (step >= 4) {
    arrows.push({ fromX: 420, fromY: LANE_Y.bg1, toX: 460, toY: 240 })
    queue.push({ id: 'q1', text: '[job:abc] success' })
  }
  if (step >= 5) {
    arrows.push({ fromX: 500, fromY: LANE_Y.bg2, toX: 520, toY: 240 })
    queue.push({ id: 'q2', text: '[job:xyz] result: done' })
  }
  if (step >= 6) {
    flushAnim = true
  }

  return { blocks, arrows, queue, flushAnim }
}

export default function Lesson11Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const { blocks, arrows, queue, flushAnim } = getState(currentStep)

  const lanes = [
    { key: 'main', y: LANE_Y.main },
    { key: 'bg1', y: LANE_Y.bg1 },
    { key: 'bg2', y: LANE_Y.bg2 },
  ] as const

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="overflow-x-auto">
          <svg viewBox="0 0 640 290" className="w-full min-w-[420px]" style={{ height: '220px' }}>
            {/* Lane tracks */}
            {lanes.map(({ key, y }) => {
              const { color, label, textColor } = getLaneLabel(key)
              return (
                <g key={key}>
                  <text x="4" y={y + 5} fill={textColor} fontSize="8.5" fontFamily="var(--font-mono)">{label}</text>
                  <line x1={TL_START} y1={y + 12} x2={TL_END} y2={y + 12}
                    stroke="#1e293b" strokeWidth="1" strokeDasharray="4 3" />
                  <circle cx={TL_START - 6} cy={y + 12} r="3" fill={color} opacity="0.5" />
                </g>
              )
            })}

            {/* Blocks */}
            <AnimatePresence>
              {blocks.map((b) => {
                const { color } = getLaneLabel(b.lane)
                const y = LANE_Y[b.lane]
                const w = b.x2 - b.x1
                return (
                  <motion.g
                    key={`${b.lane}-${b.x1}`}
                    initial={{ opacity: 0, scaleX: 0 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    exit={{ opacity: 0 }}
                    style={{ originX: `${b.x1}px` }}
                    transition={{ duration: 0.4 }}
                  >
                    <rect x={b.x1} y={y} width={w} height="22" rx="4"
                      fill={color} fillOpacity={b.glow ? 0.22 : 0.12}
                      stroke={color} strokeOpacity={b.glow ? 0.8 : 0.4} strokeWidth="1" />
                    <text x={b.x1 + 6} y={y + 14} fill={color} fillOpacity={0.9} fontSize="7.5" fontFamily="var(--font-mono)">
                      {b.label}
                    </text>
                  </motion.g>
                )
              })}
            </AnimatePresence>

            {/* Arrows to queue */}
            <AnimatePresence>
              {arrows.map((a, i) => (
                <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <path
                    d={`M${a.fromX},${a.fromY + 22} C${a.fromX},${a.toY} ${a.toX},${a.fromY + 22} ${a.toX},${a.toY}`}
                    fill="none" stroke="#0d9488" strokeWidth="1.2" strokeDasharray="3 2"
                    markerEnd="url(#arr11)"
                  />
                </motion.g>
              ))}
            </AnimatePresence>

            {/* Notification queue panel */}
            <rect x="130" y="242" width="380" height="38" rx="5"
              fill="#0f2318" stroke="#1a4030" strokeWidth="1" />
            <text x="140" y="255" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">notification queue</text>

            <AnimatePresence>
              {!flushAnim && queue.map((item, i) => (
                <motion.g key={item.id} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <rect x={144 + i * 185} y="258" width="178" height="15" rx="3"
                    fill="#0d2a1f" stroke="#1a4030" strokeWidth="1" />
                  <text x={150 + i * 185} y="269" fill="#4ade80" fontSize="7.5" fontFamily="var(--font-mono)">
                    {item.text}
                  </text>
                </motion.g>
              ))}
            </AnimatePresence>

            {/* Flush animation */}
            <AnimatePresence>
              {flushAnim && (
                <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <motion.rect x="130" y="242" width="380" height="38" rx="5"
                    stroke="#0d9488" strokeWidth="1.5" fill="#0f2318"
                    animate={{ strokeOpacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  />
                  <text x="200" y="265" fill="#2dd4bf" fontSize="8" fontFamily="var(--font-mono)">
                    flush() → injecting tool_results into messages[]
                  </text>
                  <motion.path
                    d="M320 242 L320 78"
                    stroke="#0d9488" strokeWidth="1.5" strokeDasharray="3 2"
                    markerEnd="url(#arr11)"
                    animate={{ strokeOpacity: [0, 1, 0] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                </motion.g>
              )}
            </AnimatePresence>

            <defs>
              <marker id="arr11" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L0,6 L6,3 z" fill="#0d9488" />
              </marker>
            </defs>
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
