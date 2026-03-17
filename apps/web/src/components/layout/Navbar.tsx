'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X, Github, BookOpen, Languages } from 'lucide-react'
import type { Dictionary, Locale } from '@/i18n'

interface NavbarProps {
  dict: Dictionary['nav']
  locale: Locale
}

export default function Navbar({ dict, locale }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  const navLinks = [
    { href: `/${locale}/curriculum`, label: dict.curriculum },
    { href: `/${locale}/compare`, label: dict.compare },
    { href: `/${locale}/about`, label: dict.about },
  ]

  const handleLocaleSwitch = () => {
    const newLocale = locale === 'en' ? 'zh' : 'en'
    const segments = pathname.split('/')
    segments[1] = newLocale
    router.push(segments.join('/'))
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-midnight/90 backdrop-blur-md border-b border-midnight-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            href={`/${locale}`}
            className="flex items-center gap-2 group"
            onClick={() => setIsOpen(false)}
          >
            <div className="w-7 h-7 rounded-md bg-teal-600 flex items-center justify-center">
              <BookOpen size={14} className="text-white" />
            </div>
            <span className="font-mono text-lg font-bold text-white">
              a<span className="text-teal-400">101</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`px-3 py-1.5 rounded-md text-sm transition-colors duration-200 cursor-pointer ${
                  pathname === href || pathname.startsWith(href + '/')
                    ? 'text-white bg-slate-800'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2">
            {/* Language switcher */}
            <button
              onClick={handleLocaleSwitch}
              aria-label={dict.switchLocaleLabel}
              className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm px-2.5 py-1.5 rounded-md border border-slate-800 hover:border-slate-600 transition-all duration-200 cursor-pointer font-mono"
            >
              <Languages size={13} />
              {dict.switchLocale}
            </button>
            <a
              href="https://github.com/yai-dev/a101"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors duration-200 cursor-pointer px-2 py-1.5"
            >
              <Github size={16} />
            </a>
            <Link
              href={`/${locale}/curriculum`}
              className="bg-teal-600 hover:bg-teal-500 text-white text-sm px-4 py-1.5 rounded-md font-medium transition-colors duration-200 cursor-pointer"
            >
              {dict.startLearning}
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 text-slate-400 hover:text-white cursor-pointer transition-colors duration-200"
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile menu */}
        {isOpen && (
          <div className="md:hidden py-4 border-t border-midnight-border">
            <div className="flex flex-col gap-1">
              {navLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className={`px-3 py-2 rounded-md text-sm transition-colors duration-200 cursor-pointer ${
                    pathname === href
                      ? 'text-white bg-slate-800'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {label}
                </Link>
              ))}
              <a
                href="https://github.com/yai-dev/a101"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 text-slate-400 hover:text-white text-sm transition-colors duration-200 cursor-pointer"
              >
                <Github size={15} />
                GitHub
              </a>
              <button
                onClick={() => {
                  setIsOpen(false)
                  handleLocaleSwitch()
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-slate-400 hover:text-white text-sm transition-colors duration-200 cursor-pointer font-mono"
              >
                <Languages size={14} />
                {dict.switchLocale}
              </button>
              <div className="pt-2">
                <Link
                  href={`/${locale}/curriculum`}
                  onClick={() => setIsOpen(false)}
                  className="block bg-teal-600 hover:bg-teal-500 text-white text-sm px-4 py-2 rounded-md font-medium text-center transition-colors duration-200 cursor-pointer"
                >
                  {dict.startLearning}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
