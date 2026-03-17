import { Github, Star, GitFork, Users } from 'lucide-react'
import type { Dictionary } from '@/i18n'

const statIcons = [Star, GitFork, Users]

interface OpenSourceProps {
  dict: Dictionary['openSource']
}

export default function OpenSource({ dict }: OpenSourceProps) {
  return (
    <section className="py-24 bg-midnight-card border-t border-midnight-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left */}
          <div>
            <p className="font-mono text-teal-400 text-sm mb-3">{dict.badge}</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white font-mono mb-5">
              {dict.titleLine1}
              <br />
              {dict.titleLine2}
            </h2>
            <p className="text-slate-400 text-lg leading-relaxed mb-8">{dict.description}</p>

            <div className="flex flex-wrap gap-4">
              <a
                href="https://github.com/yai-dev/a101"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 cursor-pointer border border-slate-700 hover:border-slate-600"
              >
                <Github size={18} />
                {dict.ctaGithub}
              </a>
              <a
                href="https://github.com/yai-dev/a101/blob/master/CONTRIBUTING.md"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-teal-400 hover:text-teal-300 px-6 py-3 rounded-lg font-medium transition-colors duration-200 cursor-pointer border border-teal-800 hover:border-teal-600 hover:bg-teal-900/20"
              >
                {dict.ctaContribute}
              </a>
            </div>
          </div>

          {/* Right: stats */}
          <div className="grid grid-cols-1 gap-4">
            {dict.stats.map(({ value, label }, i) => {
              const Icon = statIcons[i]
              return (
                <div
                  key={label}
                  className="flex items-center gap-4 bg-midnight border border-midnight-border rounded-xl p-5"
                >
                  <div className="w-10 h-10 rounded-lg bg-teal-600/10 border border-teal-600/20 flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-teal-400" />
                  </div>
                  <div>
                    <div className="text-white font-mono font-semibold">{value}</div>
                    <div className="text-slate-500 text-sm">{label}</div>
                  </div>
                </div>
              )
            })}

            {/* Community note */}
            <div className="bg-midnight border border-teal-900/40 rounded-xl p-5">
              <p className="text-slate-400 text-sm leading-relaxed">
                <span className="text-teal-400 font-medium">{dict.notePrefix}</span>{' '}
                {dict.noteText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
