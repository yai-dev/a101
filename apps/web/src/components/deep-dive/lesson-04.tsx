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
    { title: 'Inner loop completes', desc: 'L210: Agent finished a task. stop_reason end_turn.' },
    { title: 'promptFollowUp()', desc: 'L219: Waits for user input. "follow-up? (q to quit)".' },
    { title: 'User types follow-up', desc: 'L219: Returns [{ role: "user", content: text }].' },
    { title: 'Follow-up to messages', desc: 'L223: messages.push(msg). Same history preserved.' },
    { title: 'Outer loop restarts', desc: 'L182: Inner loop runs again with full context.' },
    { title: 'Agent uses full memory', desc: 'Agent responds using all previous context.' },
    { title: "User types 'q'", desc: 'L219: promptFollowUp() returns []. L220: break → done.' },
  ],
  zh: [
    { title: '内层循环完成', desc: 'L210: Agent 完成任务。stop_reason end_turn。' },
    { title: 'promptFollowUp()', desc: 'L219: 等待用户输入。"follow-up? (q to quit)"。' },
    { title: '用户输入追加', desc: 'L219: 返回 [{ role: "user", content: text }]。' },
    { title: '追加到 messages', desc: 'L223: messages.push(msg)。历史保留。' },
    { title: '外层循环重启', desc: 'L182: 内层循环再次运行，完整上下文。' },
    { title: 'Agent 使用完整记忆', desc: 'Agent 使用所有先前上下文响应。' },
    { title: "用户输入 'q'", desc: 'L219: promptFollowUp() 返回 []。L220: break → 完成。' },
  ],
}

const MSG_COUNTS = [6, 6, 6, 7, 7, 8, 8]

const ACTIVE_NODES: string[][] = [
  ['innerDone'],
  ['promptFollowUp'],
  ['userTypes'],
  ['pushMsg'],
  ['outerRestart'],
  ['agentMemory'],
  ['quitBreak'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['done->prompt'],
  ['prompt->user'],
  ['user->push'],
  ['push->loop'],
  [],
  [],
]

export default function Lesson04DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]
  const msgCount = MSG_COUNTS[currentStep]

  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (key: string) => ae.includes(key) ? 'url(#dd04-aa)' : 'url(#dd04-a)'

  const messages = [
    { role: 'user', text: 'Create calc.ts', turn: 1 },
    { role: 'assistant', text: 'tool_use', turn: 1 },
    { role: 'tool_result', text: '...', turn: 1 },
    { role: 'assistant', text: 'end_turn', turn: 1 },
    { role: 'user', text: 'add sqrt()', turn: 2 },
    { role: 'assistant', text: 'tool_use', turn: 2 },
    { role: 'tool_result', text: '...', turn: 2 },
    { role: 'assistant', text: 'end_turn', turn: 2 },
  ].slice(0, msgCount)

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          1.4-followup.ts — outer loop restart trace
        </p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex-1 min-w-0">
            <svg viewBox="0 0 300 340" className="w-full" style={{ maxHeight: 340 }}>
              <defs>
                <marker id="dd04-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
                </marker>
                <marker id="dd04-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
                </marker>
              </defs>

              {/* ── Edges (behind nodes) ── */}

              <motion.path d="M150,67 L150,83" fill="none" markerEnd={em('done->prompt')}
                animate={{ stroke: es('done->prompt'), strokeWidth: ew('done->prompt') }}
                transition={{ duration: 0.4 }} />

              <motion.path d="M150,127 L150,143" fill="none" markerEnd={em('prompt->user')}
                animate={{ stroke: es('prompt->user'), strokeWidth: ew('prompt->user') }}
                transition={{ duration: 0.4 }} />

              <motion.path d="M150,175 L150,191" fill="none" markerEnd={em('user->push')}
                animate={{ stroke: es('user->push'), strokeWidth: ew('user->push') }}
                transition={{ duration: 0.4 }} />

              <motion.path d="M60,207 L30,207 L30,51 L60,51" fill="none" strokeDasharray="4 2"
                markerEnd={em('push->loop')}
                animate={{ stroke: es('push->loop'), strokeWidth: ew('push->loop') }}
                transition={{ duration: 0.4 }} />
              {currentStep >= 4 && (
                <text x={38} y={132} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.activeEdgeStroke}>
                  restart
                </text>
              )}

              {/* ── Nodes ── */}

              <motion.path
                d="M150,20 L260,20 L260,180 L150,180 L40,180 L40,20 L150,20"
                fill="none" strokeWidth={1.5} strokeDasharray="6 4"
                animate={{ stroke: an.includes('outerRestart') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
                transition={{ duration: 0.4 }} />
              <text x={150} y={14} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                while (true) L182
              </text>

              <motion.rect x={60} y={35} width={180} height={32} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('innerDone'), stroke: ns('innerDone') }} transition={{ duration: 0.4 }} />
              <motion.text x={150} y={55} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('innerDone') }} transition={{ duration: 0.4 }}>Inner loop exits L210</motion.text>

              <motion.rect x={60} y={83} width={180} height={44} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('promptFollowUp'), stroke: ns('promptFollowUp') }} transition={{ duration: 0.4 }} />
              <motion.text x={150} y={103} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('promptFollowUp') }} transition={{ duration: 0.4 }}>promptFollowUp() L219</motion.text>
              <text x={150} y={117} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                follow-up? (q)
              </text>

              <motion.rect x={60} y={143} width={180} height={32} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('userTypes'), stroke: ns('userTypes') }} transition={{ duration: 0.4 }} />
              <motion.text x={150} y={163} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('userTypes') }} transition={{ duration: 0.4 }}>User: &quot;add sqrt()&quot;</motion.text>

              <motion.rect x={60} y={191} width={180} height={32} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('pushMsg'), stroke: ns('pushMsg') }} transition={{ duration: 0.4 }} />
              <motion.text x={150} y={211} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('pushMsg') }} transition={{ duration: 0.4 }}>messages.push(msg) L223</motion.text>

              <motion.rect x={60} y={240} width={180} height={28} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('agentMemory'), stroke: ns('agentMemory') }} transition={{ duration: 0.4 }} />
              <motion.text x={150} y={258} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('agentMemory') }} transition={{ duration: 0.4 }}>Agent uses full context</motion.text>

              <motion.rect x={200} y={83} width={90} height={44} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('quitBreak'), stroke: ns('quitBreak') }} transition={{ duration: 0.4 }} />
              <motion.text x={245} y={101} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
                animate={{ fill: nt('quitBreak') }} transition={{ duration: 0.4 }}>User: &apos;q&apos;</motion.text>
              <text x={245} y={117} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                break L220
              </text>
            </svg>
          </div>

          <div className="w-full sm:w-48 shrink-0">
            <p className="mb-2 font-mono text-[11px] text-[#475569]">messages[]</p>
            <div className="min-h-[280px] space-y-1.5 rounded-lg border border-[#1e293b] bg-[#020617] p-2.5">
              <AnimatePresence mode="popLayout">
                {messages.map((msg, i) => (
                  <motion.div
                    key={`${msg.turn}-${msg.role}-${i}`}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="rounded border px-2 py-1"
                    style={{
                      backgroundColor: msg.turn === 2 ? '#8b5cf622' : '#3b82f622',
                      borderColor: msg.turn === 2 ? '#8b5cf655' : '#3b82f655',
                    }}
                  >
                    <div className="font-mono text-[9px]" style={{ color: msg.turn === 2 ? '#a78bfa' : '#60a5fa' }}>
                      {msg.role}
                    </div>
                    <div className="text-[10px] text-[#64748b]">{msg.text}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <div className="border-t border-[#1e293b] pt-1">
                <span className="font-mono text-[10px] text-[#475569]">length: {msgCount}</span>
              </div>
            </div>
          </div>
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
