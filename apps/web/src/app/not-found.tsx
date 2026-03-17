export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-midnight">
      <div className="text-center">
        <p className="font-mono text-8xl font-bold text-slate-800 mb-4">404</p>
        <h1 className="font-mono text-2xl font-semibold text-white mb-3">Page Not Found</h1>
        <p className="text-slate-500 mb-8">The page you are looking for does not exist.</p>
        <a
          href="/en"
          className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
        >
          Back to Home
        </a>
      </div>
    </div>
  )
}
