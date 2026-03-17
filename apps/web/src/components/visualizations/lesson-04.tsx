'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Two Loops', desc: 'An outer loop wraps the inner agent loop. One outer iteration = one conversation turn.' },
    { title: 'Turn 1: User Task', desc: 'User sends first task. Inner loop runs, agent completes it.' },
    { title: 'Agent Replies', desc: 'Inner loop exits. Agent prints final response.' },
    { title: 'Outer Loop: Follow-up?', desc: "promptFollowUp() prompts the user. Type 'q' to exit, or add a new task." },
    { title: 'Turn 2: New Task', desc: 'User adds a follow-up. Messages array grows — agent remembers everything.' },
    { title: 'Full History Shared', desc: 'The agent sees all previous turns. It knows what was done in Turn 1.' },
    { title: 'Exit', desc: "Type 'q' or empty Enter exits the outer loop. The session ends." },
  ],
  zh: [
    { title: '两层循环', desc: '外层循环包裹内层 Agent 循环。外层一次迭代 = 一轮对话。' },
    { title: '第一轮：用户任务', desc: '用户发送第一个任务，内层循环运行，Agent 完成任务。' },
    { title: 'Agent 回复', desc: '内层循环退出，Agent 打印最终回复。' },
    { title: '外层循环：追加？', desc: "promptFollowUp() 询问用户。输入 'q' 退出或添加新任务。" },
    { title: '第二轮：新任务', desc: '用户追加任务，messages 数组增长——Agent 记住一切。' },
    { title: '完整历史共享', desc: 'Agent 看到所有之前的轮次，知道第一轮做了什么。' },
    { title: '退出', desc: "输入 'q' 或空回车退出外层循环，会话结束。" },
  ],
}

interface MsgItem {
  role: string
  text: string
  turn: number
  color: string
}

const TURN_COLORS = ['#3b82f6', '#8b5cf6']

const ALL_MSGS: MsgItem[] = [
  { role: 'user', text: 'Fix the login bug', turn: 1, color: '#3b82f6' },
  { role: 'assistant', text: 'tool_use: read_file', turn: 1, color: '#71717a' },
  { role: 'tool_result', text: 'auth.ts contents', turn: 1, color: '#10b981' },
  { role: 'assistant', text: 'tool_use: edit_file', turn: 1, color: '#71717a' },
  { role: 'tool_result', text: 'file patched', turn: 1, color: '#10b981' },
  { role: 'assistant', text: 'end_turn: Bug fixed!', turn: 1, color: '#14b8a6' },
  { role: 'user', text: 'Now add tests for it', turn: 2, color: '#8b5cf6' },
  { role: 'assistant', text: 'tool_use: write_file', turn: 2, color: '#71717a' },
  { role: 'tool_result', text: 'tests written', turn: 2, color: '#10b981' },
  { role: 'assistant', text: 'end_turn: Tests added!', turn: 2, color: '#a78bfa' },
]

const VISIBLE_MSGS_COUNT = [0, 5, 6, 6, 6, 10, 10]
const INNER_STATE = ['idle', 'running', 'done', 'done', 'running', 'done', 'exited'] as const
const OUTER_STATE = ['idle', 'running', 'running', 'prompt', 'running', 'running', 'exited'] as const
const SHOW_PROMPT = [false, false, false, true, false, false, false]
const HIGHLIGHT_TURN2 = [false, false, false, false, true, true, false]

export default function Lesson04Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const visibleCount = VISIBLE_MSGS_COUNT[currentStep]
  const visibleMsgs = ALL_MSGS.slice(0, visibleCount)
  const innerState = INNER_STATE[currentStep]
  const outerState = OUTER_STATE[currentStep]
  const showPrompt = SHOW_PROMPT[currentStep]
  const highlightTurn2 = HIGHLIGHT_TURN2[currentStep]

  const outerBorder = outerState === 'exited' ? '#334155' : outerState === 'prompt' ? '#f59e0b' : '#3b82f6'
  const innerBorder = innerState === 'done' ? '#10b981' : innerState === 'running' ? '#2dd4bf' : '#334155'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row">

          {/* Left: nested loop boxes */}
          <div className="flex-1 min-w-0 space-y-2">
            <p className="font-mono text-[11px] text-[#475569]">Loop structure</p>

            {/* Outer loop box */}
            <motion.div className="rounded-xl border-2 p-3"
              animate={{ borderColor: outerBorder }}
              transition={{ duration: 0.4 }}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px]" style={{ color: outerBorder }}>
                  Outer Loop — multi-turn
                </span>
                <AnimatePresence mode="wait">
                  {outerState === 'exited' ? (
                    <motion.span key="exit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="rounded bg-[#1e293b] px-1.5 py-0.5 font-mono text-[9px] text-[#64748b]">
                      EXITED
                    </motion.span>
                  ) : outerState === 'prompt' ? (
                    <motion.span key="prompt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                      PROMPTING
                    </motion.span>
                  ) : (
                    <motion.span key="run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="rounded bg-blue-500/20 px-1.5 py-0.5 font-mono text-[9px] text-blue-300">
                      RUNNING
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {/* Inner loop box */}
              <motion.div className="rounded-lg border-2 p-3"
                animate={{ borderColor: innerBorder }}
                transition={{ duration: 0.4 }}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px]" style={{ color: innerBorder }}>
                    Inner Agent Loop
                  </span>
                  <AnimatePresence mode="wait">
                    {innerState === 'running' && (
                      <motion.div key="run-dot" className="flex items-center gap-1.5"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <motion.div className="h-1.5 w-1.5 rounded-full bg-teal-400"
                          animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                        <span className="font-mono text-[9px] text-teal-300">running</span>
                      </motion.div>
                    )}
                    {innerState === 'done' && (
                      <motion.span key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="font-mono text-[9px] text-emerald-400">
                        ✓ done
                      </motion.span>
                    )}
                    {innerState === 'idle' && (
                      <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="font-mono text-[9px] text-[#475569]">
                        idle
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <div className="font-mono text-[9px] text-[#334155]">
                  while (stop_reason === &quot;tool_use&quot;) &#123;…&#125;
                </div>
              </motion.div>

              {/* promptFollowUp */}
              <AnimatePresence>
                {showPrompt && (
                  <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mt-2 rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-2">
                    <div className="font-mono text-[10px] text-amber-300">promptFollowUp()</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#94a3b8]">
                      &gt; Enter task (or &apos;q&apos; to quit): <span className="animate-pulse">_</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {outerState === 'exited' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="mt-2 font-mono text-[10px] text-[#475569]">
                    Session ended — &apos;q&apos; received
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Right: messages[] list */}
          <div className="w-full sm:w-52 shrink-0 space-y-2">
            <p className="font-mono text-[11px] text-[#475569]">messages[] across turns</p>
            <div className="min-h-48 rounded-lg border border-[#1e293b] bg-[#020617] p-2.5 space-y-1.5">
              <AnimatePresence mode="popLayout">
                {visibleMsgs.length === 0 && (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 0.3 }} exit={{ opacity: 0 }}
                    className="py-6 text-center font-mono text-xs text-[#475569]">
                    [ empty ]
                  </motion.div>
                )}
                {visibleMsgs.map((msg, i) => {
                  const isTurn2 = msg.turn === 2
                  const emphasize = isTurn2 && highlightTurn2
                  return (
                    <motion.div key={`${msg.turn}-${msg.role}-${i}`}
                      initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      style={{
                        backgroundColor: emphasize ? msg.color + '25' : msg.color + '11',
                        borderColor: emphasize ? msg.color + '80' : msg.color + '30',
                        borderLeftWidth: 2,
                        borderLeftColor: TURN_COLORS[msg.turn - 1],
                      }}
                      className="rounded border px-2 py-1">
                      <div className="font-mono text-[9px]" style={{ color: msg.color }}>{msg.role}</div>
                      <div className="text-[10px] text-[#64748b]">{msg.text}</div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              {visibleMsgs.length > 0 && (
                <div className="border-t border-[#1e293b] pt-1 flex gap-2">
                  <span className="font-mono text-[10px] text-[#475569]">total: {visibleMsgs.length}</span>
                  {visibleMsgs.some(m => m.turn === 2) && (
                    <span className="font-mono text-[10px] text-[#8b5cf6]">turn 2 ↑</span>
                  )}
                </div>
              )}
            </div>

            {/* Turn legend */}
            <div className="flex gap-3">
              {[1, 2].map(t => (
                <div key={t} className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-sm" style={{ backgroundColor: TURN_COLORS[t - 1] + '80', border: `1px solid ${TURN_COLORS[t - 1]}` }} />
                  <span className="font-mono text-[10px] text-[#475569]">Turn {t}</span>
                </div>
              ))}
            </div>
          </div>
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
