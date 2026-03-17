'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = [
  {
    title: 'Fresh Context',
    desc: 'Agent just started. Context window is mostly empty.',
    tokens: 12000,
    maxTokens: 100000,
    messages: [
      { id: 'u1', type: 'user', label: 'user', text: 'Help me refactor auth' },
      { id: 'a1', type: 'assistant', label: 'assistant', text: 'Sure, let me look at the code.' },
      { id: 't1', type: 'tool', label: 'tool_result', text: '// auth/service.ts\nexport function login()...' },
      { id: 'a2', type: 'assistant', label: 'assistant', text: 'I see several issues here.' },
    ],
    showTranscript: false,
    showCompactTool: false,
  },
  {
    title: 'Tools Accumulate',
    desc: 'After many tool calls, history grows. tool_result blocks are often large.',
    tokens: 45000,
    maxTokens: 100000,
    messages: [
      { id: 'u1', type: 'user', label: 'user', text: 'Help me refactor auth' },
      { id: 'a1', type: 'assistant', label: 'assistant', text: 'Sure, let me look at the code.' },
      { id: 't1', type: 'tool', label: 'tool_result', text: '// auth/service.ts (420 lines)\nexport function login()...' },
      { id: 'a2', type: 'assistant', label: 'assistant', text: 'I see several issues. Let me check tests.' },
      { id: 't2', type: 'tool', label: 'tool_result', text: '// auth/service.test.ts (318 lines)\ndescribe("login"...)' },
      { id: 'a3', type: 'assistant', label: 'assistant', text: 'Tests look outdated. Running linter.' },
      { id: 't3', type: 'tool', label: 'tool_result', text: '✖ 12 problems (8 errors, 4 warnings)' },
      { id: 'a4', type: 'assistant', label: 'assistant', text: 'Fixing lint errors now.' },
      { id: 't4', type: 'tool', label: 'tool_result', text: '✓ All lint errors fixed. File written.' },
      { id: 'a5', type: 'assistant', label: 'assistant', text: 'Now updating the test suite.' },
      { id: 't5', type: 'tool', label: 'tool_result', text: '// Updated tests written successfully' },
      { id: 'a6', type: 'assistant', label: 'assistant', text: 'Refactor complete. Shall I continue?' },
    ],
    showTranscript: false,
    showCompactTool: false,
  },
  {
    title: 'Layer 1: microCompact',
    desc: 'Old tool_result blocks >3 turns old are silently replaced with [compacted: bash…] placeholders.',
    tokens: 38000,
    maxTokens: 100000,
    messages: [
      { id: 'u1', type: 'user', label: 'user', text: 'Help me refactor auth' },
      { id: 'a1', type: 'assistant', label: 'assistant', text: 'Sure, let me look at the code.' },
      { id: 't1', type: 'compact', label: 'compacted', text: '[compacted: read_file auth/service.ts]' },
      { id: 'a2', type: 'assistant', label: 'assistant', text: 'I see several issues. Let me check tests.' },
      { id: 't2', type: 'compact', label: 'compacted', text: '[compacted: read_file auth/service.test.ts]' },
      { id: 'a3', type: 'assistant', label: 'assistant', text: 'Tests look outdated. Running linter.' },
      { id: 't3', type: 'compact', label: 'compacted', text: '[compacted: bash eslint]' },
      { id: 'a4', type: 'assistant', label: 'assistant', text: 'Fixing lint errors now.' },
      { id: 't4', type: 'tool', label: 'tool_result', text: '✓ All lint errors fixed. File written.' },
      { id: 'a5', type: 'assistant', label: 'assistant', text: 'Now updating the test suite.' },
      { id: 't5', type: 'tool', label: 'tool_result', text: '// Updated tests written successfully' },
      { id: 'a6', type: 'assistant', label: 'assistant', text: 'Refactor complete. Shall I continue?' },
    ],
    showTranscript: false,
    showCompactTool: false,
  },
  {
    title: 'Approaching Limit',
    desc: 'Even after micro-compact, long sessions keep growing.',
    tokens: 75000,
    maxTokens: 100000,
    messages: [
      { id: 'u1', type: 'user', label: 'user', text: 'Help me refactor auth' },
      { id: 'a1', type: 'assistant', label: 'assistant', text: 'Sure, let me look at the code.' },
      { id: 't1', type: 'compact', label: 'compacted', text: '[compacted: read_file auth/service.ts]' },
      { id: 'a2', type: 'assistant', label: 'assistant', text: 'I see several issues. Let me check tests.' },
      { id: 't2', type: 'compact', label: 'compacted', text: '[compacted: read_file auth/service.test.ts]' },
      { id: 'a3', type: 'assistant', label: 'assistant', text: 'Tests look outdated. Running linter.' },
      { id: 't3', type: 'compact', label: 'compacted', text: '[compacted: bash eslint]' },
      { id: 'a4', type: 'assistant', label: 'assistant', text: 'Fixing lint errors now.' },
      { id: 't4', type: 'compact', label: 'compacted', text: '[compacted: write_file auth/service.ts]' },
      { id: 'a5', type: 'assistant', label: 'assistant', text: 'Now updating the test suite.' },
      { id: 't5', type: 'compact', label: 'compacted', text: '[compacted: write_file auth/service.test.ts]' },
      { id: 'a6', type: 'assistant', label: 'assistant', text: 'Refactor complete. Shall I continue?' },
      { id: 'u2', type: 'user', label: 'user', text: 'Now fix the session module too.' },
      { id: 'a7', type: 'assistant', label: 'assistant', text: 'Reading session files now.' },
      { id: 't6', type: 'tool', label: 'tool_result', text: '// session/manager.ts (512 lines)\nexport class SessionManager...' },
      { id: 'a8', type: 'assistant', label: 'assistant', text: 'Found 3 memory leaks. Fixing.' },
      { id: 't7', type: 'tool', label: 'tool_result', text: '// Updated session/manager.ts written' },
      { id: 'a9', type: 'assistant', label: 'assistant', text: 'All fixes applied.' },
    ],
    showTranscript: false,
    showCompactTool: false,
  },
  {
    title: 'Layer 2: autoCompact Triggers',
    desc: 'Token threshold crossed. Full transcript saved to .transcripts/ first.',
    tokens: 80000,
    maxTokens: 100000,
    messages: [
      { id: 'u1', type: 'user', label: 'user', text: 'Help me refactor auth' },
      { id: 'a1', type: 'assistant', label: 'assistant', text: 'Sure, let me look at the code.' },
      { id: 't1', type: 'compact', label: 'compacted', text: '[compacted: read_file auth/service.ts]' },
      { id: 'a2', type: 'assistant', label: 'assistant', text: 'I see several issues. Let me check tests.' },
      { id: 't2', type: 'compact', label: 'compacted', text: '[compacted: read_file auth/service.test.ts]' },
      { id: 'a3', type: 'assistant', label: 'assistant', text: 'Tests look outdated. Running linter.' },
      { id: 't3', type: 'compact', label: 'compacted', text: '[compacted: bash eslint]' },
      { id: 'a4', type: 'assistant', label: 'assistant', text: 'Fixing lint errors now.' },
      { id: 't4', type: 'compact', label: 'compacted', text: '[compacted: write_file auth/service.ts]' },
      { id: 'a5', type: 'assistant', label: 'assistant', text: 'Now updating the test suite.' },
      { id: 't5', type: 'compact', label: 'compacted', text: '[compacted: write_file auth/service.test.ts]' },
      { id: 'a6', type: 'assistant', label: 'assistant', text: 'Refactor complete. Shall I continue?' },
      { id: 'u2', type: 'user', label: 'user', text: 'Now fix the session module too.' },
      { id: 'a7', type: 'assistant', label: 'assistant', text: 'Reading session files now.' },
      { id: 't6', type: 'tool', label: 'tool_result', text: '// session/manager.ts (512 lines)\nexport class SessionManager...' },
      { id: 'a8', type: 'assistant', label: 'assistant', text: 'Found 3 memory leaks. Fixing.' },
      { id: 't7', type: 'tool', label: 'tool_result', text: '// Updated session/manager.ts written' },
      { id: 'a9', type: 'assistant', label: 'assistant', text: 'All fixes applied.' },
    ],
    showTranscript: true,
    showCompactTool: false,
  },
  {
    title: 'History Replaced',
    desc: 'LLM summarizes the conversation. All messages replaced by 2: summary + ack.',
    tokens: 8000,
    maxTokens: 100000,
    messages: [
      { id: 'sum', type: 'user', label: 'user', text: '<context-summary>Refactored auth module: fixed 8 lint errors, updated tests, fixed 3 session memory leaks. All changes written to disk.</context-summary>' },
      { id: 'ack', type: 'assistant', label: 'assistant', text: 'Understood. Continuing with current context.' },
    ],
    showTranscript: false,
    showCompactTool: false,
  },
  {
    title: 'Layer 3: compact tool',
    desc: 'Agent can also trigger compaction itself at any time using the compact tool.',
    tokens: 8000,
    maxTokens: 100000,
    messages: [
      { id: 'sum', type: 'user', label: 'user', text: '<context-summary>Refactored auth module: fixed 8 lint errors, updated tests, fixed 3 session memory leaks.</context-summary>' },
      { id: 'ack', type: 'assistant', label: 'assistant', text: 'Understood. Continuing with current context.' },
      { id: 'ctool', type: 'compact_tool', label: 'compact tool', text: 'compact(reason="Proactively compacting before large file read")' },
    ],
    showTranscript: false,
    showCompactTool: true,
  },
]

const STEP_LABELS = {
  en: STEPS.map(s => ({ title: s.title, desc: s.desc })),
  zh: [
    { title: '新鲜上下文', desc: 'Agent 刚启动，上下文窗口大部分为空。' },
    { title: '工具调用累积', desc: '经过多次工具调用后，历史增长。tool_result 块通常很大。' },
    { title: '第一层：microCompact', desc: '超过 3 轮的旧 tool_result 块被静默替换为 [compacted:...] 占位符。' },
    { title: '接近上限', desc: '即使经过微压缩，长会话也会持续增长。' },
    { title: '第二层：autoCompact 触发', desc: 'Token 阈值超过，首先将完整转录保存到 .transcripts/。' },
    { title: '历史已替换', desc: 'LLM 总结对话，所有消息被替换为 2 条：摘要 + 确认。' },
    { title: '第三层：compact 工具', desc: 'Agent 也可以随时使用 compact 工具自行触发压缩。' },
  ],
}

const TYPE_COLORS: Record<string, { bg: string; border: string; label: string }> = {
  user: { bg: 'bg-blue-950/60', border: 'border-blue-700/50', label: 'text-blue-400' },
  assistant: { bg: 'bg-zinc-800/60', border: 'border-zinc-600/40', label: 'text-zinc-400' },
  tool: { bg: 'bg-emerald-950/60', border: 'border-emerald-700/40', label: 'text-emerald-400' },
  compact: { bg: 'bg-slate-800/50', border: 'border-slate-600/30', label: 'text-slate-500' },
  compact_tool: { bg: 'bg-teal-950/60', border: 'border-teal-600/50', label: 'text-teal-400' },
}

export default function Lesson9Viz({ locale = 'en' }: { locale?: string }) {
  const labels = STEP_LABELS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const step = STEPS[currentStep]
  const fillPct = Math.round((step.tokens / step.maxTokens) * 100)

  const fillColor =
    fillPct < 50
      ? 'bg-emerald-500'
      : fillPct < 75
        ? 'bg-amber-500'
        : 'bg-red-500'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex gap-4 h-72">
          {/* Left: context window fill bar */}
          <div className="flex flex-col items-center gap-2 w-20 shrink-0">
            <span className="text-xs text-slate-500 font-mono">context</span>
            <div className="flex-1 w-10 rounded-md border border-slate-700 bg-slate-900 overflow-hidden flex flex-col justify-end relative">
              <motion.div
                className={`w-full ${fillColor} transition-colors duration-300`}
                initial={false}
                animate={{ height: `${fillPct}%` }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] font-mono text-slate-300 writing-mode-vertical rotate-180"
                  style={{ writingMode: 'vertical-rl' }}>
                  {(step.tokens / 1000).toFixed(0)}k
                </span>
              </div>
            </div>
            <span className="text-xs text-slate-600 font-mono">{fillPct}%</span>

            {/* transcript save indicator */}
            <AnimatePresence>
              {step.showTranscript && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 rounded border border-amber-700/50 bg-amber-950/40 px-1.5 py-1 text-center"
                >
                  <div className="text-[9px] text-amber-400 font-mono">saving</div>
                  <div className="text-[9px] text-amber-500/70 font-mono">.transcripts/</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: messages list */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            <AnimatePresence mode="popLayout">
              {step.messages.map((msg) => {
                const colors = TYPE_COLORS[msg.type] ?? TYPE_COLORS.assistant
                return (
                  <motion.div
                    key={msg.id}
                    layout
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.25 }}
                    className={`rounded border px-2.5 py-1.5 ${colors.bg} ${colors.border}`}
                  >
                    <div className={`text-[10px] font-semibold uppercase tracking-wider mb-0.5 ${colors.label}`}>
                      {msg.label}
                      {msg.type === 'compact_tool' && (
                        <span className="ml-1.5 rounded bg-teal-800/50 px-1 text-[9px] normal-case tracking-normal">
                          agent-triggered
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-300 font-mono truncate">{msg.text}</div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Token counter bar */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${fillColor}`}
              initial={false}
              animate={{ width: `${fillPct}%` }}
              transition={{ duration: 0.6, ease: 'easeInOut' }}
            />
          </div>
          <span className="text-[11px] font-mono text-slate-500 tabular-nums w-28 text-right">
            {step.tokens.toLocaleString()} / {step.maxTokens.toLocaleString()}
          </span>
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
        stepTitle={labels[currentStep].title}
        stepDescription={labels[currentStep].desc}
      />
    </div>
  )
}
