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
    { title: 'The While Loop', desc: 'Every agent is a while loop that keeps calling the model until it says stop.' },
    { title: 'User Input', desc: 'User prompt is appended to messages[] as the first item.' },
    { title: 'Call the API', desc: 'All messages are sent to the LLM. It decides the next action.' },
    { title: 'stop_reason: tool_use', desc: 'Model wants to use a tool. The loop continues.' },
    { title: 'Execute & Append', desc: 'Run the tool, append tool_result to messages[]. Feed back.' },
    { title: 'Loop Again', desc: 'Back to API Call. Same code path, second iteration.' },
    { title: 'stop_reason: end_turn', desc: 'Model is done. Loop exits. That is the entire agent.' },
  ],
  zh: [
    { title: 'While 循环', desc: '每个 Agent 都是一个 while 循环，持续调用模型直到它说停止。' },
    { title: '用户输入', desc: '用户提示作为第一条消息追加到 messages[]。' },
    { title: '调用 API', desc: '所有消息发送给 LLM，由它决定下一步动作。' },
    { title: 'stop_reason: tool_use', desc: '模型想使用工具，循环继续。' },
    { title: '执行并追加', desc: '运行工具，将 tool_result 追加到 messages[]，反馈回去。' },
    { title: '再次循环', desc: '回到 API 调用。相同代码路径，第二次迭代。' },
    { title: 'stop_reason: end_turn', desc: '模型完成。循环退出。这就是整个 Agent。' },
  ],
}

interface Msg { role: string; detail: string; color: string }

const MSGS_PER_STEP: Msg[][] = [
  [],
  [{ role: 'user', detail: 'Fix the login bug', color: '#3b82f6' }],
  [],
  [{ role: 'assistant', detail: 'tool_use: bash', color: '#52525b' }],
  [{ role: 'tool_result', detail: 'file list...', color: '#059669' }],
  [
    { role: 'assistant', detail: 'tool_use: edit_file', color: '#52525b' },
    { role: 'tool_result', detail: 'file updated', color: '#059669' },
  ],
  [{ role: 'assistant', detail: 'end_turn: Done!', color: '#7c3aed' }],
]

const ACTIVE_NODES: string[][] = [
  [],
  ['start'],
  ['api_call'],
  ['diamond', 'execute'],
  ['execute', 'append'],
  ['api_call', 'diamond', 'execute', 'append'],
  ['diamond', 'break'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  [],
  ['start->api_call'],
  ['api_call->diamond', 'diamond->execute'],
  ['execute->append'],
  ['append->api_call', 'api_call->diamond', 'diamond->execute', 'execute->append'],
  ['api_call->diamond', 'diamond->break'],
]

export default function Lesson01Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]

  const visibleMsgs: Msg[] = []
  for (let s = 0; s <= currentStep; s++) visibleMsgs.push(...MSGS_PER_STEP[s])

  const nf = (id: string) => an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill
  const ns = (id: string) => an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke
  const nt = (id: string) => an.includes(id) ? PAL.activeNodeText : PAL.nodeText
  const es = (key: string) => ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke
  const ew = (key: string) => ae.includes(key) ? 2.5 : 1.5
  const em = (key: string) => ae.includes(key) ? 'url(#l01-aa)' : 'url(#l01-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex-1 min-w-0">
            <p className="mb-2 font-mono text-[11px] text-[#475569]">
              while (stop_reason === &quot;tool_use&quot;)
            </p>
            <svg viewBox="0 0 350 420" className="w-full" style={{ maxHeight: 380 }}>
              <defs>
                <marker id="l01-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
                </marker>
                <marker id="l01-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
                </marker>
              </defs>

              {/* Start → API Call */}
              <motion.path d="M170,57 L170,83" fill="none" markerEnd={em('start->api_call')}
                animate={{ stroke: es('start->api_call'), strokeWidth: ew('start->api_call') }}
                transition={{ duration: 0.4 }} />

              {/* API Call → Diamond */}
              <motion.path d="M170,127 L170,157" fill="none" markerEnd={em('api_call->diamond')}
                animate={{ stroke: es('api_call->diamond'), strokeWidth: ew('api_call->diamond') }}
                transition={{ duration: 0.4 }} />

              {/* Diamond → Execute Tool */}
              <motion.path d="M170,211 L170,252" fill="none" markerEnd={em('diamond->execute')}
                animate={{ stroke: es('diamond->execute'), strokeWidth: ew('diamond->execute') }}
                transition={{ duration: 0.4 }} />
              <text x="185" y="236" fontSize="9" fontFamily="var(--font-mono)" fill={PAL.nodeText}>tool_use</text>

              {/* Execute → Append */}
              <motion.path d="M170,296 L170,328" fill="none" markerEnd={em('execute->append')}
                animate={{ stroke: es('execute->append'), strokeWidth: ew('execute->append') }}
                transition={{ duration: 0.4 }} />

              {/* Diamond → Break (dashed horizontal) */}
              <motion.path d="M202,184 L216,184" fill="none" strokeDasharray="4 2"
                markerEnd={em('diamond->break')}
                animate={{ stroke: es('diamond->break'), strokeWidth: ew('diamond->break') }}
                transition={{ duration: 0.4 }} />
              <text x="218" y="175" fontSize="9" fontFamily="var(--font-mono)" fill={PAL.nodeText}>end_turn</text>

              {/* Append → API Call (loop back left side) */}
              <motion.path d="M90,350 L42,350 L42,105 L90,105" fill="none"
                markerEnd={em('append->api_call')}
                animate={{ stroke: es('append->api_call'), strokeWidth: ew('append->api_call') }}
                transition={{ duration: 0.4 }} />

              {/* Start node */}
              <motion.rect x={90} y={13} width={160} height={44} rx={8} strokeWidth={1.5}
                animate={{ fill: nf('start'), stroke: ns('start') }} transition={{ duration: 0.4 }} />
              <motion.text x={170} y={39} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
                animate={{ fill: nt('start') }} transition={{ duration: 0.4 }}>Start</motion.text>

              {/* API Call node */}
              <motion.rect x={90} y={83} width={160} height={44} rx={8} strokeWidth={1.5}
                animate={{ fill: nf('api_call'), stroke: ns('api_call') }} transition={{ duration: 0.4 }} />
              <motion.text x={170} y={109} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
                animate={{ fill: nt('api_call') }} transition={{ duration: 0.4 }}>API Call</motion.text>

              {/* Diamond: stop_reason? */}
              <motion.path d="M170,157 L202,184 L170,211 L138,184 Z" strokeWidth={1.5}
                animate={{ fill: nf('diamond'), stroke: ns('diamond') }} transition={{ duration: 0.4 }} />
              <motion.text x={170} y={188} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('diamond') }} transition={{ duration: 0.4 }}>stop_reason?</motion.text>

              {/* Execute Tool node */}
              <motion.rect x={90} y={252} width={160} height={44} rx={8} strokeWidth={1.5}
                animate={{ fill: nf('execute'), stroke: ns('execute') }} transition={{ duration: 0.4 }} />
              <motion.text x={170} y={278} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
                animate={{ fill: nt('execute') }} transition={{ duration: 0.4 }}>Execute Tool</motion.text>

              {/* Append Result node */}
              <motion.rect x={90} y={328} width={160} height={44} rx={8} strokeWidth={1.5}
                animate={{ fill: nf('append'), stroke: ns('append') }} transition={{ duration: 0.4 }} />
              <motion.text x={170} y={354} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
                animate={{ fill: nt('append') }} transition={{ duration: 0.4 }}>Append Result</motion.text>

              {/* Break / Done node */}
              <motion.rect x={216} y={162} width={120} height={44} rx={8} strokeWidth={1.5}
                animate={{ fill: nf('break'), stroke: ns('break') }} transition={{ duration: 0.4 }} />
              <motion.text x={276} y={188} textAnchor="middle" fontSize={11} fontWeight={600} fontFamily="var(--font-mono)"
                animate={{ fill: nt('break') }} transition={{ duration: 0.4 }}>Break / Done</motion.text>

              {currentStep >= 5 && (
                <motion.text x={50} y={125} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                  fill={PAL.activeEdgeStroke} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  iter #2
                </motion.text>
              )}
            </svg>
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <p className="mb-2 font-mono text-[11px] text-[#475569]">messages[]</p>
            <div className="min-h-64 space-y-1.5 rounded-lg border border-[#1e293b] bg-[#020617] p-2.5">
              <AnimatePresence mode="popLayout">
                {visibleMsgs.length === 0 && (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} exit={{ opacity: 0 }}
                    className="py-6 text-center font-mono text-xs text-[#475569]">
                    [ empty ]
                  </motion.div>
                )}
                {visibleMsgs.map((msg, i) => (
                  <motion.div key={`${msg.role}-${i}`}
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    style={{ backgroundColor: msg.color + '22', borderColor: msg.color + '55' }}
                    className="rounded border px-2 py-1.5">
                    <div className="font-mono text-[10px] font-semibold" style={{ color: msg.color }}>
                      {msg.role}
                    </div>
                    <div className="text-[10px] text-[#64748b]">{msg.detail}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {visibleMsgs.length > 0 && (
                <div className="border-t border-[#1e293b] pt-1">
                  <span className="font-mono text-[10px] text-[#475569]">length: {visibleMsgs.length}</span>
                </div>
              )}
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
