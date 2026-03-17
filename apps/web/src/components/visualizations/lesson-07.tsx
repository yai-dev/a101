'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Layer 1: Registry', desc: 'All skills appear as one-line summaries in the system prompt. Always present, tiny cost.' },
    { title: 'Skill Invocation', desc: "Agent calls load_skill('bash-expert'). Tool result incoming." },
    { title: 'Layer 2: Injection', desc: 'Full SKILL.md content injected as a tool_result. Not in system prompt — on demand.' },
    { title: 'In Context', desc: 'The model follows the detailed instructions. No system prompt bloat.' },
    { title: 'Stack Skills', desc: 'Multiple skills can be loaded. Only summaries are permanent.' },
    { title: 'Two-Layer Design', desc: 'Layer 1: always present (~120 tokens). Layer 2: loaded on demand, ~300 tokens each.' },
  ],
  zh: [
    { title: '第一层：注册表', desc: '所有技能在系统提示中以单行摘要显示，始终存在，极低成本。' },
    { title: '技能调用', desc: "Agent 调用 load_skill('bash-expert')，工具结果即将到来。" },
    { title: '第二层：注入', desc: '完整的 SKILL.md 内容作为 tool_result 注入，不在系统提示中——按需加载。' },
    { title: '进入上下文', desc: '模型遵循详细指令，没有系统提示膨胀。' },
    { title: '叠加技能', desc: '可以加载多个技能，只有摘要是永久的。' },
    { title: '两层设计', desc: '第一层：始终存在（约 120 token）。第二层：按需加载，每个约 300 token。' },
  ],
}

const SKILLS = [
  { id: 'bash-expert', name: 'bash-expert', summary: 'Expert bash scripting patterns', color: '#f97316' },
  { id: 'code-review', name: 'code-review', summary: 'Review code for bugs and style', color: '#0ea5e9' },
  { id: 'git-workflow', name: 'git-workflow', summary: 'Git operations and branching', color: '#8b5cf6' },
]

const BASH_EXPERT_STEPS = [
  'Use -e flag for error handling in scripts',
  'Pipe stderr to stdout when capturing output',
  'Check exit codes explicitly with $?',
  'Quote variables in double quotes always',
]

const CODE_REVIEW_STEPS = [
  'Check for null pointer dereferences',
  'Verify error handling completeness',
  'Review naming conventions consistently',
  'Check test coverage for edge cases',
]

const TOKEN_VALUES = [120, 120, 420, 420, 740, 740]
const TOKEN_MAX = 900

const HIGHLIGHTED_SKILL: (string | null)[] = [null, 'bash-expert', 'bash-expert', 'bash-expert', null, null]
const EXPANDED_SKILLS: string[][] = [[], [], ['bash-expert'], ['bash-expert'], ['bash-expert', 'code-review'], ['bash-expert', 'code-review']]
const SHOW_ANNOTATION = [false, false, false, true, false, false]
const SHOW_LAYER_LABELS = [false, false, false, false, false, true]

function TokenGauge({ tokens, max }: { tokens: number; max: number }) {
  const pct = (tokens / max) * 100
  const barColor = pct > 70 ? '#f97316' : pct > 40 ? '#f59e0b' : '#0d9488'

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="font-mono text-[10px] text-[#475569]">tokens</span>
      <div className="relative flex h-48 w-8 flex-col justify-end overflow-hidden rounded-full border border-[#1e293b] bg-[#020617]">
        <motion.div className="w-full rounded-full"
          animate={{ height: `${pct}%`, backgroundColor: barColor }}
          transition={{ duration: 0.5, ease: 'easeOut' }} />
      </div>
      <motion.span className="font-mono text-[11px] font-bold" animate={{ color: barColor }} transition={{ duration: 0.4 }}>
        {tokens}
      </motion.span>
    </div>
  )
}

export default function Lesson07Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const tokens = TOKEN_VALUES[currentStep]
  const highlightedSkill = HIGHLIGHTED_SKILL[currentStep]
  const expandedSkills = EXPANDED_SKILLS[currentStep]
  const showAnnotation = SHOW_ANNOTATION[currentStep]
  const showLayerLabels = SHOW_LAYER_LABELS[currentStep]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row">

          {/* Left: system prompt + expanded skills */}
          <div className="flex-1 min-w-0 space-y-2">

            {/* System prompt block */}
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="font-mono text-[11px] text-[#475569]">system prompt</span>
                {showLayerLabels && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="rounded bg-teal-900/40 px-1.5 py-0.5 font-mono text-[9px] text-teal-400 border border-teal-800/50">
                    Layer 1 — always present
                  </motion.span>
                )}
              </div>
              <div className="rounded-lg border border-[#1e293b] bg-[#020617] p-2.5 space-y-1">
                <div className="font-mono text-[10px] text-[#475569] mb-1.5">Available skills:</div>
                {SKILLS.map(skill => {
                  const isHighlighted = highlightedSkill === skill.id
                  return (
                    <motion.div key={skill.id}
                      animate={{
                        backgroundColor: isHighlighted ? skill.color + '1a' : 'transparent',
                        borderColor: isHighlighted ? skill.color + '60' : '#1e293b',
                      }}
                      transition={{ duration: 0.3 }}
                      className="rounded border px-2 py-1">
                      <span className="font-mono text-[10px] font-semibold" style={{ color: isHighlighted ? skill.color : '#94a3b8' }}>
                        {skill.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#475569]"> — {skill.summary}</span>
                    </motion.div>
                  )
                })}
              </div>
            </div>

            {/* Expanded skill blocks */}
            <AnimatePresence>
              {expandedSkills.includes('bash-expert') && (
                <motion.div key="bash-expert-expanded"
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4 }}>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="font-mono text-[11px] text-orange-400">tool_result: bash-expert/SKILL.md</span>
                    {showLayerLabels && (
                      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="rounded bg-orange-900/30 px-1.5 py-0.5 font-mono text-[9px] text-orange-400 border border-orange-800/40">
                        Layer 2 — on demand
                      </motion.span>
                    )}
                  </div>
                  <div className="rounded-lg border border-orange-500/30 bg-orange-500/5 p-2.5 space-y-1">
                    {BASH_EXPERT_STEPS.map((step, i) => (
                      <motion.div key={step} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex gap-2 font-mono text-[10px]">
                        <span className="text-orange-400/60">{i + 1}.</span>
                        <span className="text-[#94a3b8]">{step}</span>
                      </motion.div>
                    ))}
                  </div>
                  {showAnnotation && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="mt-1 font-mono text-[9px] text-[#0d9488]">
                      ↑ injected as tool_result, not in system prompt
                    </motion.div>
                  )}
                </motion.div>
              )}

              {expandedSkills.includes('code-review') && (
                <motion.div key="code-review-expanded"
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4 }}>
                  <div className="mb-1.5">
                    <span className="font-mono text-[11px] text-sky-400">tool_result: code-review/SKILL.md</span>
                  </div>
                  <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 space-y-1">
                    {CODE_REVIEW_STEPS.map((step, i) => (
                      <motion.div key={step} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex gap-2 font-mono text-[10px]">
                        <span className="text-sky-400/60">{i + 1}.</span>
                        <span className="text-[#94a3b8]">{step}</span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Layer summary cards (step 5) */}
            <AnimatePresence>
              {showLayerLabels && (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg border border-teal-800/50 bg-teal-900/15 p-2">
                    <div className="font-mono text-[10px] font-bold text-teal-300">Layer 1</div>
                    <div className="font-mono text-[9px] text-[#475569]">~120 tokens</div>
                    <div className="font-mono text-[9px] text-[#334155]">always in system prompt</div>
                  </div>
                  <div className="rounded-lg border border-orange-800/40 bg-orange-900/10 p-2">
                    <div className="font-mono text-[10px] font-bold text-orange-300">Layer 2</div>
                    <div className="font-mono text-[9px] text-[#475569]">~300 tokens each</div>
                    <div className="font-mono text-[9px] text-[#334155]">injected on demand</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: token gauge */}
          <div className="flex flex-col items-center gap-2 shrink-0">
            <TokenGauge tokens={tokens} max={TOKEN_MAX} />
            <div className="space-y-1 w-full">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-sm bg-[#0d9488]" />
                <span className="font-mono text-[9px] text-[#475569]">system</span>
              </div>
              {expandedSkills.includes('bash-expert') && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-sm bg-orange-500" />
                  <span className="font-mono text-[9px] text-[#475569]">bash-expert</span>
                </motion.div>
              )}
              {expandedSkills.includes('code-review') && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-sm bg-sky-500" />
                  <span className="font-mono text-[9px] text-[#475569]">code-review</span>
                </motion.div>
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
