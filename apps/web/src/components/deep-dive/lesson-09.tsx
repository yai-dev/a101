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
    { title: 'Messages Grow', desc: 'Each turn appends assistant + tool_result. messages[] grows.' },
    { title: 'Hit Token Limit', desc: 'roughTokens(messages) > THRESHOLD (50k). Need compaction.' },
    { title: 'Layer 1: microCompact', desc: 'Silent per-turn truncation. Trim old tool outputs to [compacted: ...].' },
    { title: 'Layer 2: autoCompact', desc: 'Save transcript to .transcripts/, call LLM to summarize old messages.' },
    { title: 'Layer 3: Full Replace', desc: 'Replace messages[] with <context-summary> + assistant ack. History compressed.' },
    { title: 'Token Count Down', desc: 'messages[] shrinks. Token count drops below threshold. Loop continues.' },
  ],
  zh: [
    { title: '消息增长', desc: '每轮追加 assistant + tool_result，messages[] 不断增长。' },
    { title: '触及 Token 上限', desc: 'roughTokens(messages) > THRESHOLD (50k)，需要压缩。' },
    { title: '第一层：microCompact', desc: '静默每轮截断，将旧工具输出裁剪为 [compacted: ...]。' },
    { title: '第二层：autoCompact', desc: '保存 transcript 到 .transcripts/，调用 LLM 汇总旧消息。' },
    { title: '第三层：全量替换', desc: '用 <context-summary> + assistant 确认替换 messages[]，历史被压缩。' },
    { title: 'Token 下降', desc: 'messages[] 收缩，Token 数降至阈值以下，循环继续。' },
  ],
}

const MSG_COUNTS = [12, 12, 12, 12, 2, 2]
const TOKEN_COUNTS = [42000, 52000, 48000, 52000, 1200, 1200]

export default function Lesson09DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const msgCount = MSG_COUNTS[currentStep]
  const tokenCount = TOKEN_COUNTS[currentStep]

  const ACTIVE_NODES: string[][] = [
    ['messages'],
    ['threshold'],
    ['micro'],
    ['auto'],
    ['replace'],
    ['continue'],
  ]
  const ACTIVE_EDGES: string[][] = [
    [],
    ['e1'],
    ['e1', 'e2'],
    ['e2', 'e3'],
    ['e3', 'e4'],
    ['e5'],
  ]

  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]
  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (key: string) => (ae.includes(key) ? 'url(#dd09-aa)' : 'url(#dd09-a)')

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          3.1-compaction.ts — Three-layer compaction execution trace
        </p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex-1 min-w-0">
            <svg viewBox="0 0 460 380" className="w-full" style={{ maxHeight: 360 }}>
              <defs>
                <marker id="dd09-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
                </marker>
                <marker id="dd09-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
                </marker>
              </defs>

              {/* --- Edges (drawn first, behind nodes) --- */}

              {/* e1: messages(50) → threshold(66) */}
              <motion.path d="M230,50 L230,66" fill="none" markerEnd={em('e1')}
                animate={{ stroke: es('e1'), strokeWidth: ew('e1') }} transition={{ duration: 0.4 }} />
              {/* e2: threshold(114) → micro(130) */}
              <motion.path d="M230,114 L230,130" fill="none" markerEnd={em('e2')}
                animate={{ stroke: es('e2'), strokeWidth: ew('e2') }} transition={{ duration: 0.4 }} />
              {/* e3: micro(166) → auto(182) */}
              <motion.path d="M230,166 L230,182" fill="none" markerEnd={em('e3')}
                animate={{ stroke: es('e3'), strokeWidth: ew('e3') }} transition={{ duration: 0.4 }} />
              {/* e4: auto(230) → replace(246) */}
              <motion.path d="M230,230 L230,246" fill="none" markerEnd={em('e4')}
                animate={{ stroke: es('e4'), strokeWidth: ew('e4') }} transition={{ duration: 0.4 }} />
              {/* e5: replace(286) → continue(302) */}
              <motion.path d="M230,286 L230,302" fill="none" markerEnd={em('e5')}
                animate={{ stroke: es('e5'), strokeWidth: ew('e5') }} transition={{ duration: 0.4 }} />

              {/* --- Nodes --- */}

              {/* messages: rect(100,10,260,40) text@(230,34) sub@(230,48) */}
              <motion.rect x={100} y={10} width={260} height={40} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('messages'), stroke: ns('messages') }} transition={{ duration: 0.4 }} />
              <motion.text x={230} y={34} textAnchor="middle" fontSize={11} fontWeight={600} fontFamily="var(--font-mono)"
                animate={{ fill: nt('messages') }}>messages[]</motion.text>
              <text x={230} y={48} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                user / assistant / tool_result
              </text>

              {/* threshold: rect(100,66,260,48) text@(230,90) sub@(230,104) */}
              <motion.rect x={100} y={66} width={260} height={48} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('threshold'), stroke: ns('threshold') }} transition={{ duration: 0.4 }} />
              <motion.text x={230} y={90} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
                animate={{ fill: nt('threshold') }}>roughTokens &gt; THRESHOLD</motion.text>
              <text x={230} y={104} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                50_000 tokens → autoCompact()
              </text>

              {/* micro: rect(100,130,260,36) text@(230,152) */}
              <motion.rect x={100} y={130} width={260} height={36} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('micro'), stroke: ns('micro') }} transition={{ duration: 0.4 }} />
              <motion.text x={230} y={152} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
                animate={{ fill: nt('micro') }}>Layer 1: microCompact()</motion.text>

              {/* auto: rect(100,182,260,48) text@(230,206) sub@(230,220) */}
              <motion.rect x={100} y={182} width={260} height={48} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('auto'), stroke: ns('auto') }} transition={{ duration: 0.4 }} />
              <motion.text x={230} y={206} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
                animate={{ fill: nt('auto') }}>Layer 2: autoCompact()</motion.text>
              <text x={230} y={220} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
                .transcripts/transcript.jsonl
              </text>

              {/* replace: rect(100,246,260,40) text@(230,270) */}
              <motion.rect x={100} y={246} width={260} height={40} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('replace'), stroke: ns('replace') }} transition={{ duration: 0.4 }} />
              <motion.text x={230} y={270} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
                animate={{ fill: nt('replace') }}>Layer 3: messages.splice(0, N)</motion.text>

              {/* continue: rect(100,302,260,36) text@(230,324) */}
              <motion.rect x={100} y={302} width={260} height={36} rx={6} strokeWidth={1.5}
                animate={{ fill: nf('continue'), stroke: ns('continue') }} transition={{ duration: 0.4 }} />
              <motion.text x={230} y={324} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
                animate={{ fill: nt('continue') }}>Loop continues</motion.text>
            </svg>
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <p className="mb-2 font-mono text-[11px] text-[#475569]">messages[] / tokens</p>
            <div className="min-h-48 space-y-2 rounded-lg border border-[#1e293b] bg-[#020617] p-3">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-[#64748b]">length</span>
                <motion.span key={`msg-${msgCount}`} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }}
                  className="text-teal-400 font-semibold">{msgCount}</motion.span>
              </div>
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-[#64748b]">tokens</span>
                <motion.span key={`tok-${tokenCount}`} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }}
                  className={tokenCount > 50000 ? 'text-amber-400 font-semibold' : 'text-teal-400 font-semibold'}>
                  {tokenCount.toLocaleString()}
                </motion.span>
              </div>
              {currentStep >= 2 && currentStep <= 4 && (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded border border-amber-800/50 bg-amber-900/20 px-2 py-1.5 text-[10px] font-mono text-amber-400"
                  >
                    Layer {currentStep - 1} active
                  </motion.div>
                </AnimatePresence>
              )}
              {currentStep >= 5 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded border border-teal-800/50 bg-teal-900/20 px-2 py-1.5 text-[10px] font-mono text-teal-400"
                >
                  Compressed ✓
                </motion.div>
              )}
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
