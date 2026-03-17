'use client'

export default function Lesson17Viz({ locale = 'en' }: { locale?: string }) {
  const text = locale === 'zh' ? '本课即将上线，敬请期待。' : 'This lesson is coming soon.'
  return (
    <div className="rounded-xl border border-midnight-border bg-midnight-card p-8 text-center">
      <p className="font-mono text-slate-500">{text}</p>
    </div>
  )
}
