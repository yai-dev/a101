import Link from 'next/link'
import { Github, BookOpen, Heart } from 'lucide-react'
import type { Dictionary } from '@/i18n'

interface FooterProps {
  dict: Dictionary['footer']
}

export default function Footer({ dict }: FooterProps) {
  return (
    <footer className="border-t border-midnight-border bg-midnight-card">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid sm:grid-cols-3 gap-8 mb-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded bg-teal-600 flex items-center justify-center">
                <BookOpen size={12} className="text-white" />
              </div>
              <span className="font-mono text-base font-bold text-white">
                a<span className="text-teal-400">101</span>
              </span>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed">{dict.description}</p>
          </div>

          {/* Course links */}
          <div>
            <h4 className="text-slate-300 text-sm font-medium mb-3">{dict.courseTitle}</h4>
            <ul className="space-y-2">
              {dict.courseLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-slate-500 hover:text-slate-300 text-sm transition-colors duration-200 cursor-pointer"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Project links */}
          <div>
            <h4 className="text-slate-300 text-sm font-medium mb-3">{dict.projectTitle}</h4>
            <ul className="space-y-2">
              {dict.projectLinks.map(({ href, label, external }) =>
                external ? (
                  <li key={href}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-500 hover:text-slate-300 text-sm transition-colors duration-200 cursor-pointer"
                    >
                      {label}
                    </a>
                  </li>
                ) : (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-slate-500 hover:text-slate-300 text-sm transition-colors duration-200 cursor-pointer"
                    >
                      {label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-midnight-border">
          <p className="text-slate-600 text-xs flex items-center gap-1.5">
            <Heart size={12} className="text-rose-500" />
            {dict.credit}
          </p>
          <a
            href="https://github.com/yai-dev/a101"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-xs transition-colors duration-200 cursor-pointer"
          >
            <Github size={13} />
            yai-dev/a101
          </a>
        </div>
      </div>
    </footer>
  )
}
