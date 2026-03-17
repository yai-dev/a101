'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'The Team', desc: 'Each agent runs in its own Worker thread. File-based mailboxes enable async communication.' },
    { title: 'Lead Assigns Work', desc: "deliver(from='lead', to='coder', content='Build login module')" },
    { title: 'Coder Reads Inbox', desc: "drain('coder') reads all lines then clears the file. Message consumed once." },
    { title: 'Independent Work', desc: "Coder runs its own agent loop. It doesn't share memory with Lead." },
    { title: 'Coder Reports Back', desc: "deliver(from='coder', to='lead', content='login module complete')" },
    { title: 'Lead Routes to Reviewer', desc: 'Lead reads result, assigns review task to Reviewer.' },
    { title: 'File-Based Coordination', desc: 'No shared memory, no locks. All coordination through append-only .jsonl files.' },
  ],
  zh: [
    { title: '团队', desc: '每个 Agent 在自己的 Worker 线程中运行，基于文件的邮箱实现异步通信。' },
    { title: 'Lead 分配工作', desc: "deliver(from='lead', to='coder', content='构建登录模块')" },
    { title: 'Coder 读取收件箱', desc: "drain('coder') 读取所有行然后清空文件，消息只被消费一次。" },
    { title: '独立工作', desc: 'Coder 运行自己的 Agent 循环，不与 Lead 共享内存。' },
    { title: 'Coder 汇报', desc: "deliver(from='coder', to='lead', content='登录模块完成')" },
    { title: 'Lead 路由给 Reviewer', desc: 'Lead 读取结果，将审查任务分配给 Reviewer。' },
    { title: '基于文件的协调', desc: '无共享内存，无锁，所有协调通过仅追加的 .jsonl 文件完成。' },
  ],
}

const AGENTS = {
  lead: { cx: 260, cy: 70, r: 36, label: 'Lead', color: '#818cf8', fill: '#1e1b4b' },
  coder: { cx: 110, cy: 220, r: 36, label: 'Coder', color: '#34d399', fill: '#022c22' },
  reviewer: { cx: 410, cy: 220, r: 36, label: 'Reviewer', color: '#fb923c', fill: '#2c1400' },
}

const INBOXES = {
  lead: { x: 224, y: 112, w: 72, h: 22 },
  coder: { x: 74, y: 262, w: 72, h: 22 },
  reviewer: { x: 374, y: 262, w: 72, h: 22 },
}

interface Msg {
  id: string
  from: 'lead' | 'coder' | 'reviewer'
  to: 'lead' | 'coder' | 'reviewer'
  text: string
}

interface State {
  activeAgents: Array<'lead' | 'coder' | 'reviewer'>
  inboxMessages: Partial<Record<'lead' | 'coder' | 'reviewer', string>>
  flyingMsg: Msg | null
  coderPulse: boolean
  showFileIcon: boolean
}

function getState(step: number): State {
  const state: State = {
    activeAgents: [],
    inboxMessages: {},
    flyingMsg: null,
    coderPulse: false,
    showFileIcon: false,
  }

  if (step >= 0) state.activeAgents = ['lead', 'coder', 'reviewer']

  if (step === 1) {
    state.flyingMsg = { id: 'msg1', from: 'lead', to: 'coder', text: 'Build login module' }
  }
  if (step === 2) {
    state.inboxMessages.coder = 'Build login module'
  }
  if (step === 3) {
    state.coderPulse = true
  }
  if (step === 4) {
    state.flyingMsg = { id: 'msg2', from: 'coder', to: 'lead', text: 'login module complete' }
  }
  if (step === 5) {
    state.inboxMessages.lead = 'login module complete'
    state.flyingMsg = { id: 'msg3', from: 'lead', to: 'reviewer', text: 'Review login module' }
  }
  if (step === 6) {
    state.showFileIcon = true
    state.activeAgents = ['lead', 'coder', 'reviewer']
  }

  return state
}

function getMsgPath(from: keyof typeof AGENTS, to: keyof typeof AGENTS): string {
  const f = AGENTS[from]
  const t = AGENTS[to]
  const ti = INBOXES[to]
  const mx = (ti.x + ti.w / 2)
  const my = ti.y
  return `M${f.cx},${f.cy + f.r} Q${(f.cx + mx) / 2},${f.cy + f.r + 30} ${mx},${my}`
}

export default function Lesson13Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const state = getState(currentStep)

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="overflow-x-auto">
          <svg viewBox="0 0 520 320" className="w-full min-w-[340px]" style={{ height: '240px' }}>
            {/* Edges (faint) */}
            <line x1={AGENTS.lead.cx} y1={AGENTS.lead.cy + AGENTS.lead.r}
              x2={AGENTS.coder.cx} y2={AGENTS.coder.cy - AGENTS.coder.r}
              stroke="#1e293b" strokeWidth="1" strokeDasharray="4 3" />
            <line x1={AGENTS.lead.cx} y1={AGENTS.lead.cy + AGENTS.lead.r}
              x2={AGENTS.reviewer.cx} y2={AGENTS.reviewer.cy - AGENTS.reviewer.r}
              stroke="#1e293b" strokeWidth="1" strokeDasharray="4 3" />

            {/* Agents */}
            {(Object.entries(AGENTS) as Array<[keyof typeof AGENTS, typeof AGENTS.lead]>).map(([key, ag]) => {
              const active = state.activeAgents.includes(key)
              return (
                <g key={key}>
                  <motion.circle
                    cx={ag.cx} cy={ag.cy} r={ag.r}
                    fill={ag.fill}
                    stroke={active ? ag.color : '#334155'}
                    strokeWidth={active ? 1.5 : 1}
                    animate={state.coderPulse && key === 'coder'
                      ? { stroke: [ag.color, '#ffffff', ag.color], strokeWidth: [1.5, 2.5, 1.5] }
                      : {}}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                  <text x={ag.cx} y={ag.cy + 5} textAnchor="middle"
                    fill={active ? ag.color : '#475569'} fontSize="11" fontWeight="600" fontFamily="sans-serif">
                    {ag.label}
                  </text>
                  {state.coderPulse && key === 'coder' && (
                    <>
                      {[0, 1, 2].map(i => (
                        <motion.circle key={i}
                          cx={ag.cx - 12 + i * 12} cy={ag.cy + 16} r="2.5"
                          fill={ag.color}
                          animate={{ opacity: [0.2, 1, 0.2], y: [0, -4, 0] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.25 }}
                        />
                      ))}
                    </>
                  )}
                </g>
              )
            })}

            {/* Inbox trays */}
            {(Object.entries(INBOXES) as Array<[keyof typeof INBOXES, typeof INBOXES.lead]>).map(([key, inbox]) => {
              const hasMsg = !!state.inboxMessages[key]
              const agColor = AGENTS[key].color
              return (
                <g key={key}>
                  <rect x={inbox.x} y={inbox.y} width={inbox.w} height={inbox.h} rx="4"
                    fill={hasMsg ? '#0f2318' : '#0f172a'}
                    stroke={hasMsg ? agColor : '#334155'}
                    strokeWidth={hasMsg ? 1.2 : 0.8}
                  />
                  <AnimatePresence>
                    {hasMsg && (
                      <motion.text
                        key="msg"
                        x={inbox.x + inbox.w / 2} y={inbox.y + 14}
                        textAnchor="middle"
                        fill={agColor} fontSize="7" fontFamily="var(--font-mono)"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      >
                        {state.inboxMessages[key]}
                      </motion.text>
                    )}
                  </AnimatePresence>
                  {!hasMsg && (
                    <text x={inbox.x + inbox.w / 2} y={inbox.y + 14} textAnchor="middle"
                      fill="#334155" fontSize="7.5" fontFamily="var(--font-mono)">
                      inbox (empty)
                    </text>
                  )}
                </g>
              )
            })}

            {/* Flying message */}
            <AnimatePresence>
              {state.flyingMsg && (
                <motion.g key={state.flyingMsg.id}>
                  <motion.circle
                    r="6" fill="#0d9488" stroke="#2dd4bf" strokeWidth="1"
                    initial={{ offsetDistance: '0%' }}
                    animate={{ offsetDistance: '100%' }}
                    transition={{ duration: 0.8, ease: 'easeInOut' }}
                    style={{
                      offsetPath: `path("${getMsgPath(state.flyingMsg.from, state.flyingMsg.to)}")`,
                    }}
                  />
                </motion.g>
              )}
            </AnimatePresence>

            {/* File icon for step 6 */}
            <AnimatePresence>
              {state.showFileIcon && (
                <motion.g initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <rect x="220" y="145" width="80" height="28" rx="4"
                    fill="#0f1a30" stroke="#334155" strokeWidth="1" />
                  <text x="228" y="157" fill="#818cf8" fontSize="8" fontFamily="var(--font-mono)">📄 mailbox</text>
                  <text x="228" y="167" fill="#475569" fontSize="7.5" fontFamily="var(--font-mono)">.jsonl (append-only)</text>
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
