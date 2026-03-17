'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Typed Messages', desc: 'Protocols add type and requestId to mailbox messages. Both sides know what kind of exchange they\'re in.' },
    { title: 'shutdown_request →', desc: "Lead sends shutdown_request with requestId='req_abc'. Teammate receives it." },
    { title: 'Teammate Decides', desc: "Not a forced kill — it's a polite request. Teammate can accept or reject." },
    { title: 'shutdown_ack ←', desc: "Same requestId in the response. shutdown_ack confirms clean exit." },
    { title: 'Plan Approval Mode', desc: 'Teammates in plan_mode submit plans before acting. Same request-response pattern.' },
    { title: 'plan_submit →', desc: 'Teammate designs a plan and sends plan_submit with requestId.' },
    { title: 'plan_response ←', desc: 'Lead approves or rejects with feedback. Same requestId links request to response.' },
  ],
  zh: [
    { title: '类型化消息', desc: '协议为邮箱消息添加类型和 requestId，双方都知道当前是什么类型的交互。' },
    { title: 'shutdown_request →', desc: 'Lead 发送含 requestId 的 shutdown_request，队员接收。' },
    { title: '队员决定', desc: '不是强制关闭——这是礼貌请求，队员可以接受或拒绝。' },
    { title: 'shutdown_ack ←', desc: '响应中包含相同的 requestId，shutdown_ack 确认干净退出。' },
    { title: '计划审批模式', desc: '处于 plan_mode 的队员在行动前提交计划，使用相同的请求-响应模式。' },
    { title: 'plan_submit →', desc: '队员设计计划并发送含 requestId 的 plan_submit。' },
    { title: 'plan_response ←', desc: 'Lead 附带反馈审批或拒绝，相同的 requestId 关联请求与响应。' },
  ],
}

const LEAD_X = 130
const MATE_X = 390
const LIFELINE_TOP = 50
const LIFELINE_BOT = 300

interface Arrow {
  y: number
  fromX: number
  toX: number
  label: string
  color: string
}

interface ThinkBubble {
  x: number
  y: number
  text: string
}

interface State {
  arrows: Arrow[]
  think: ThinkBubble | null
  mode: 'shutdown' | 'plan'
}

function getState(step: number): State {
  const arrows: Arrow[] = []
  let think: ThinkBubble | null = null
  const mode: 'shutdown' | 'plan' = step < 4 ? 'shutdown' : 'plan'

  if (step >= 1 && step <= 3) {
    arrows.push({ y: 110, fromX: LEAD_X, toX: MATE_X, label: 'shutdown_request [req_abc]', color: '#f59e0b' })
  }
  if (step === 2) {
    think = { x: MATE_X, y: 140, text: 'accept or reject?' }
  }
  if (step === 3) {
    arrows.push({ y: 110, fromX: LEAD_X, toX: MATE_X, label: 'shutdown_request [req_abc]', color: '#f59e0b' })
    arrows.push({ y: 170, fromX: MATE_X, toX: LEAD_X, label: 'shutdown_ack [req_abc]', color: '#34d399' })
  }
  if (step >= 5) {
    arrows.push({ y: 110, fromX: MATE_X, toX: LEAD_X, label: 'plan_submit [req_xyz]', color: '#818cf8' })
  }
  if (step >= 6) {
    arrows.push({ y: 170, fromX: LEAD_X, toX: MATE_X, label: 'plan_response [req_xyz] APPROVED', color: '#34d399' })
  }

  return { arrows, think, mode }
}

export default function Lesson14Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const state = getState(currentStep)
  const isShutdown = state.mode === 'shutdown'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        {/* Mode tab indicator */}
        <div className="flex gap-2 mb-3">
          <div className={`rounded px-2.5 py-1 text-xs font-mono transition-colors ${isShutdown ? 'bg-amber-900/40 text-amber-300 border border-amber-700/40' : 'bg-slate-800/50 text-slate-600 border border-slate-700/30'}`}>
            shutdown handshake
          </div>
          <div className={`rounded px-2.5 py-1 text-xs font-mono transition-colors ${!isShutdown ? 'bg-violet-900/40 text-violet-300 border border-violet-700/40' : 'bg-slate-800/50 text-slate-600 border border-slate-700/30'}`}>
            plan approval
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg viewBox="0 0 520 320" className="w-full min-w-[340px]" style={{ height: '220px' }}>
            {/* Lifeline headers */}
            <rect x={LEAD_X - 44} y="12" width="88" height="28" rx="5"
              fill="#1e1b4b" stroke="#818cf8" strokeWidth="1.2" />
            <text x={LEAD_X} y="30" textAnchor="middle" fill="#a5b4fc" fontSize="11" fontWeight="600" fontFamily="sans-serif">Lead</text>

            <rect x={MATE_X - 48} y="12" width="96" height="28" rx="5"
              fill="#0f2318" stroke="#34d399" strokeWidth="1.2" />
            <text x={MATE_X} y="30" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="600" fontFamily="sans-serif">Teammate</text>

            {/* Lifelines */}
            <line x1={LEAD_X} y1={LIFELINE_TOP} x2={LEAD_X} y2={LIFELINE_BOT}
              stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
            <line x1={MATE_X} y1={LIFELINE_TOP} x2={MATE_X} y2={LIFELINE_BOT}
              stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />

            {/* Activation boxes */}
            <rect x={LEAD_X - 5} y={LIFELINE_TOP} width="10" height={LIFELINE_BOT - LIFELINE_TOP}
              fill="#818cf8" fillOpacity="0.08" rx="2" />
            <rect x={MATE_X - 5} y={LIFELINE_TOP} width="10" height={LIFELINE_BOT - LIFELINE_TOP}
              fill="#34d399" fillOpacity="0.08" rx="2" />

            {/* Arrows */}
            <AnimatePresence>
              {state.arrows.map((arr, i) => {
                const dir = arr.toX > arr.fromX ? 1 : -1
                const midX = (arr.fromX + arr.toX) / 2
                return (
                  <motion.g key={`${i}-${arr.label}`}
                    initial={{ opacity: 0, x: arr.fromX > arr.toX ? 10 : -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}>
                    <line
                      x1={arr.fromX + dir * 6} y1={arr.y}
                      x2={arr.toX - dir * 6} y2={arr.y}
                      stroke={arr.color} strokeWidth="1.5"
                      markerEnd={`url(#arr-${i})`}
                    />
                    <rect x={midX - 82} y={arr.y - 14} width="164" height="14" rx="3"
                      fill="#0f172a" />
                    <text x={midX} y={arr.y - 4} textAnchor="middle"
                      fill={arr.color} fontSize="8.5" fontFamily="var(--font-mono)">
                      {arr.label}
                    </text>
                    <defs>
                      <marker id={`arr-${i}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L6,3 z" fill={arr.color} />
                      </marker>
                    </defs>
                  </motion.g>
                )
              })}
            </AnimatePresence>

            {/* Think bubble */}
            <AnimatePresence>
              {state.think && (
                <motion.g initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                  <rect x={state.think.x - 52} y={state.think.y - 10} width="104" height="22" rx="11"
                    fill="#1a2234" stroke="#334155" strokeWidth="1" />
                  <text x={state.think.x} y={state.think.y + 5} textAnchor="middle"
                    fill="#94a3b8" fontSize="9" fontFamily="var(--font-mono)">
                    {state.think.text}
                  </text>
                  <circle cx={state.think.x - 28} cy={state.think.y + 16} r="3" fill="#1a2234" stroke="#334155" strokeWidth="0.8" />
                  <circle cx={state.think.x - 22} cy={state.think.y + 22} r="2" fill="#1a2234" stroke="#334155" strokeWidth="0.8" />
                </motion.g>
              )}
            </AnimatePresence>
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
