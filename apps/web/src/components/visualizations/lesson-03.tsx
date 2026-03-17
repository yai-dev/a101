'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'The Problem', desc: 'The event loop is occupied during tool execution. Input typed now won\'t be seen until the current tool finishes.' },
    { title: 'createSteeringQueue()', desc: 'A readline interface runs alongside the agent. Every line typed goes into a queue.' },
    { title: 'Tool Running', desc: 'Agent is executing a bash tool. The main loop is occupied.' },
    { title: 'Input Queued', desc: 'User types a new instruction. It lands in the queue, not the loop.' },
    { title: 'Tool Completes', desc: 'Tool finishes. Before the next LLM call, drain() is called.' },
    { title: 'Messages Injected', desc: 'All queued messages are pushed into the conversation as user messages.' },
    { title: 'LLM Sees It', desc: 'The next API call includes the steering message. The agent changes course.' },
  ],
  zh: [
    { title: '问题', desc: '工具执行期间事件循环被占用。此时输入的内容要等当前工具完成后才能被看到。' },
    { title: 'createSteeringQueue()', desc: 'readline 接口与 Agent 并行运行。每行输入进入队列。' },
    { title: '工具运行中', desc: 'Agent 正在执行 bash 工具，主循环被占用。' },
    { title: '输入已入队', desc: '用户输入新指令，它进入队列，而不是循环。' },
    { title: '工具完成', desc: '工具结束。在下次 LLM 调用前，drain() 被调用。' },
    { title: '消息已注入', desc: '所有排队消息作为 user 消息推入对话。' },
    { title: 'LLM 看到它了', desc: '下次 API 调用包含引导消息。Agent 改变方向。' },
  ],
}

type LoopState = 'idle' | 'running' | 'ready' | 'calling'

const LOOP_STATE: LoopState[] = ['idle', 'idle', 'running', 'running', 'ready', 'ready', 'calling']
const SHOW_READLINE = [false, true, true, true, true, true, true]
const SHOW_QUEUE_BUBBLE = [false, false, false, true, true, false, false]
const DRAIN_ACTIVE = [false, false, false, false, true, true, false]
const SHOW_INJECTED = [false, false, false, false, false, true, true]
const SHOW_LLM_CONTEXT = [false, false, false, false, false, false, true]

export default function Lesson03Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const loopState = LOOP_STATE[currentStep]
  const showReadline = SHOW_READLINE[currentStep]
  const showQueueBubble = SHOW_QUEUE_BUBBLE[currentStep]
  const drainActive = DRAIN_ACTIVE[currentStep]
  const showInjected = SHOW_INJECTED[currentStep]
  const showLlmContext = SHOW_LLM_CONTEXT[currentStep]

  const loopBorderColor = loopState === 'running' ? '#ef4444' : loopState === 'ready' ? '#2dd4bf' : loopState === 'calling' ? '#3b82f6' : '#334155'
  const loopBgColor = loopState === 'running' ? '#450a0a' : loopState === 'ready' ? '#042f2e' : loopState === 'calling' ? '#0c1a3a' : '#0f172a'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          {/* Left: Agent Loop */}
          <div className="space-y-2">
            <p className="font-mono text-[11px] text-[#475569]">Agent Loop</p>
            <motion.div
              className="rounded-lg border-2 p-3 min-h-[120px]"
              animate={{ borderColor: loopBorderColor, backgroundColor: loopBgColor }}
              transition={{ duration: 0.4 }}>

              <div className="mb-2 font-mono text-[10px] text-[#94a3b8]">
                while (hasTools || pending.length &gt; 0)
              </div>

              <AnimatePresence mode="wait">
                {loopState === 'idle' && (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-[#334155]" />
                    <span className="font-mono text-xs text-[#475569]">IDLE — waiting for input</span>
                  </motion.div>
                )}
                {loopState === 'running' && (
                  <motion.div key="running" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex items-center gap-2">
                    <motion.div className="h-2 w-2 rounded-full bg-red-500"
                      animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                    <motion.span className="font-mono text-xs font-bold text-red-400"
                      animate={{ opacity: [1, 0.6, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}>
                      TOOL RUNNING
                    </motion.span>
                  </motion.div>
                )}
                {loopState === 'ready' && (
                  <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-teal-400" />
                      <span className="font-mono text-xs text-teal-300">READY — tool done</span>
                    </div>
                    {drainActive && (
                      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                        className="mt-2 font-mono text-[10px] text-[#0d9488]">
                        → drain() called…
                      </motion.div>
                    )}
                  </motion.div>
                )}
                {loopState === 'calling' && (
                  <motion.div key="calling" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="flex items-center gap-2">
                      <motion.div className="h-2 w-2 rounded-full bg-blue-400"
                        animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} />
                      <span className="font-mono text-xs text-blue-300">LLM CALL — with new context</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* readline indicator */}
              <AnimatePresence>
                {showReadline && (
                  <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mt-3 rounded border border-[#1e293b] bg-[#0f172a] px-2 py-1.5">
                    <div className="font-mono text-[10px] text-[#2dd4bf]">readline</div>
                    <div className="font-mono text-[9px] text-[#475569]">listening on stdin…</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Right: Steering Queue */}
          <div className="space-y-2">
            <p className="font-mono text-[11px] text-[#475569]">Steering Queue</p>
            <div className="rounded-lg border border-[#1e293b] bg-[#020617] p-3 min-h-[120px]">
              <div className="mb-2 font-mono text-[10px] text-[#475569]">queue: []</div>
              <AnimatePresence mode="popLayout">
                {showQueueBubble && (
                  <motion.div key="bubble"
                    initial={{ opacity: 0, y: -8, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -40, scale: 0.8 }}
                    transition={{ duration: 0.35, type: 'spring', bounce: 0.3 }}
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2">
                    <div className="font-mono text-[10px] font-semibold text-amber-400">queued message</div>
                    <div className="mt-0.5 text-[11px] text-[#94a3b8]">&quot;stop and summarize instead&quot;</div>
                  </motion.div>
                )}
                {!showQueueBubble && (
                  <motion.div key="qempty" initial={{ opacity: 0 }} animate={{ opacity: 0.3 }} exit={{ opacity: 0 }}
                    className="py-4 text-center font-mono text-[10px] text-[#475569]">
                    [ empty ]
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom: injected messages context */}
        <AnimatePresence>
          {showInjected && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mt-3 rounded-lg border border-[#1e293b] bg-[#020617] p-3">
              <div className="mb-2 font-mono text-[10px] text-[#475569]">messages[] — after drain()</div>
              <div className="space-y-1.5">
                <div className="rounded border border-blue-500/30 bg-blue-500/10 px-2 py-1">
                  <span className="font-mono text-[10px] text-blue-400">user (original)</span>
                  <span className="ml-2 text-[10px] text-[#64748b]">Build the API endpoint</span>
                </div>
                <div className="rounded border border-zinc-500/30 bg-zinc-500/10 px-2 py-1">
                  <span className="font-mono text-[10px] text-zinc-400">assistant</span>
                  <span className="ml-2 text-[10px] text-[#64748b]">tool_use: bash</span>
                </div>
                <div className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1">
                  <span className="font-mono text-[10px] text-emerald-400">tool_result</span>
                  <span className="ml-2 text-[10px] text-[#64748b]">…output…</span>
                </div>
                <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
                  className="rounded border border-amber-400/50 bg-amber-400/15 px-2 py-1">
                  <span className="font-mono text-[10px] font-bold text-amber-300">user (injected)</span>
                  <span className="ml-2 text-[11px] text-[#e2e8f0]">&quot;stop and summarize instead&quot;</span>
                </motion.div>
              </div>
              {showLlmContext && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
                  className="mt-2 font-mono text-[10px] text-[#0d9488]">
                  ↑ LLM sees all 4 messages on next API call
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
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
