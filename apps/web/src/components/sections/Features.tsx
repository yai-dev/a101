import { Brain, Wrench, Network, Sparkles } from 'lucide-react'
import type { Dictionary } from '@/i18n'

const icons = [Brain, Wrench, Network, Sparkles]

interface FeaturesProps {
  dict: Dictionary['features']
}

export default function Features({ dict }: FeaturesProps) {
  return (
    <section className="py-24 bg-midnight-card border-y border-midnight-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <p className="font-mono text-teal-400 text-sm mb-3">{dict.badge}</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white font-mono mb-4">{dict.title}</h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">{dict.subtitle}</p>
        </div>

        {/* Feature cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {dict.items.map((item, i) => {
            const Icon = icons[i]
            return (
              <div
                key={item.title}
                className={`${item.bg} border ${item.border} rounded-xl p-6 hover:border-opacity-40 transition-all duration-300 group`}
              >
                <div
                  className={`w-10 h-10 rounded-lg ${item.bg} border ${item.border} flex items-center justify-center mb-5`}
                >
                  <Icon size={20} className={item.color} />
                </div>

                <h3 className="text-white font-mono text-lg font-semibold mb-3">{item.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-5">{item.description}</p>

                <ul className="space-y-2">
                  {item.highlights.map(highlight => (
                    <li key={highlight} className="flex items-center gap-2 text-sm">
                      <span className={`w-1.5 h-1.5 rounded-full ${item.color} bg-current`} />
                      <span className="text-slate-300">{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
