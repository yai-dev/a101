import Link from 'next/link'
import { ArrowRight, Github } from 'lucide-react'
import type { Dictionary, Locale } from '@/i18n'
import AgentLoopDAG from './AgentLoopDAG'

interface HeroProps {
  dict: Dictionary['hero']
  locale: Locale
  stats?: Array<{ value: string; label: string }>
}

export default function Hero({ dict, locale, stats: statsOverride }: HeroProps) {
  const [word1, word2, word3] = dict.headline
  const stats = statsOverride ?? dict.stats

  return (
    <section className="relative min-h-screen flex items-center grid-bg overflow-hidden">
      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(13,148,136,0.15) 0%, transparent 70%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-28 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Left: text content */}
          <div className="animate-fade-in-up">
            {/* Status badge */}
            <div className="inline-flex items-center gap-2 bg-teal-600/10 border border-teal-600/20 rounded-full px-4 py-1.5 mb-8">
              <span className="w-2 h-2 bg-teal-400 rounded-full animate-pulse" />
              <span className="text-teal-400 text-sm font-mono">{dict.badge}</span>
            </div>

            {/* Headline */}
            <h1 className="font-mono text-5xl xl:text-6xl font-bold leading-[1.1] mb-6">
              <span className="text-white">{word1}</span>
              <br />
              <span className="text-teal-400">{word2}</span>
              <br />
              <span className="text-slate-500">{word3}</span>
            </h1>

            <p className="text-slate-400 text-lg leading-relaxed mb-10 max-w-lg">
              {dict.description}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4">
              <Link
                href={`/${locale}/curriculum`}
                className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 cursor-pointer"
              >
                {dict.ctaStart}
                <ArrowRight size={16} />
              </Link>
              <a
                href="https://github.com/yai-dev/a101"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-slate-700 hover:border-teal-700 hover:bg-teal-900/20 text-slate-300 hover:text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 cursor-pointer"
              >
                <Github size={16} />
                {dict.ctaGithub}
              </a>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-8 mt-12 pt-8 border-t border-slate-800/60">
              {stats.map(({ value, label }, i) => (
                <div key={label}>
                  <div
                    className={`font-mono text-2xl font-bold ${i === stats.length - 1 ? 'text-orange-400' : 'text-white'}`}
                  >
                    {value}
                  </div>
                  <div className="text-slate-500 text-sm mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Agent Loop DAG animation */}
          <div className="hidden lg:block animate-fade-in-up-delay">
            <AgentLoopDAG />
          </div>
        </div>
      </div>
    </section>
  )
}
