'use client'
import { motion } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Coming Soon', desc: 'Materials for this lesson are being prepared. Check back soon.' },
  ],
  zh: [
    { title: '即将推出', desc: '本课内容正在准备中，敬请期待。' },
  ],
}

export default function Lesson10Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 1, autoPlayInterval: 2200 })

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        {/* Animated gradient border wrapper */}
        <motion.div
          className="rounded-lg p-px"
          animate={{
            background: [
              'linear-gradient(135deg, #0f4c5c 0%, #134e4a 50%, #1e3a5f 100%)',
              'linear-gradient(135deg, #1e3a5f 0%, #0f4c5c 50%, #134e4a 100%)',
              'linear-gradient(135deg, #134e4a 0%, #1e3a5f 50%, #0f4c5c 100%)',
            ],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        >
          <div className="rounded-lg bg-[#0c1828] p-5">
            <div className="flex flex-col items-center gap-5">
              {/* Icon */}
              <motion.div
                className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-700 bg-slate-800/80"
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7 text-teal-400" stroke="currentColor" strokeWidth={1.5}>
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" strokeLinecap="round" />
                </svg>
              </motion.div>

              {/* Title & description */}
              <div className="text-center space-y-1.5">
                <div className="text-base font-semibold text-slate-200">Context Engineering</div>
                <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
                  This lesson is being prepared. Content will cover how to intentionally design what
                  appears in the agent&apos;s context window to improve reasoning quality.
                </p>
              </div>

              {/* SVG: context window with question marks */}
              <svg viewBox="0 0 280 120" className="w-full max-w-xs" aria-hidden="true">
                {/* Context window rectangle */}
                <rect x="60" y="10" width="160" height="90" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
                <text x="140" y="32" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="var(--font-mono)">
                  context window
                </text>
                <line x1="68" y1="38" x2="212" y2="38" stroke="#1e293b" strokeWidth="1" />

                {/* Question marks and ellipsis */}
                <text x="100" y="62" textAnchor="middle" fill="#334155" fontSize="22" fontFamily="var(--font-mono)">?</text>
                <text x="140" y="68" textAnchor="middle" fill="#1e293b" fontSize="16" fontFamily="var(--font-mono)">···</text>
                <text x="180" y="62" textAnchor="middle" fill="#334155" fontSize="22" fontFamily="var(--font-mono)">?</text>

                {/* Arrows pointing inward */}
                <motion.g>
                  <motion.path
                    d="M20 55 L56 55"
                    stroke="#0d9488"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    markerEnd="url(#arr)"
                    animate={{ opacity: [0.3, 0.9, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0 }}
                  />
                  <motion.path
                    d="M260 55 L224 55"
                    stroke="#0d9488"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    markerEnd="url(#arr)"
                    animate={{ opacity: [0.3, 0.9, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
                  />
                  <motion.path
                    d="M140 108 L140 104"
                    stroke="#0d9488"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    markerEnd="url(#arr)"
                    animate={{ opacity: [0.3, 0.9, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}
                  />
                </motion.g>

                <text x="20" y="44" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">what</text>
                <text x="20" y="54" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">goes</text>
                <text x="252" y="50" fill="#475569" fontSize="8" fontFamily="var(--font-mono)" textAnchor="middle">in?</text>

                <defs>
                  <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L6,3 z" fill="#0d9488" />
                  </marker>
                </defs>
              </svg>
            </div>
          </div>
        </motion.div>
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
