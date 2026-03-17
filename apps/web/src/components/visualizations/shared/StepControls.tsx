'use client'

import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react'

interface StepControlsProps {
  currentStep: number
  totalSteps: number
  onPrev: () => void
  onNext: () => void
  onReset: () => void
  isPlaying: boolean
  onToggleAutoPlay: () => void
  stepTitle: string
  stepDescription: string
}

export function StepControls({
  currentStep,
  totalSteps,
  onPrev,
  onNext,
  onReset,
  isPlaying,
  onToggleAutoPlay,
  stepTitle,
  stepDescription,
}: StepControlsProps) {
  return (
    <div className="space-y-3 mt-4">
      {/* Annotation */}
      <div className="rounded-lg border border-teal-800/40 bg-teal-900/15 px-4 py-3">
        <div className="text-sm font-semibold text-teal-300 mb-0.5">{stepTitle}</div>
        <div className="text-sm text-slate-400">{stepDescription}</div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-0.5">
          <button
            onClick={onReset}
            title="Reset"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <RotateCcw size={15} />
          </button>
          <button
            onClick={onPrev}
            disabled={currentStep === 0}
            title="Previous"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <SkipBack size={15} />
          </button>
          <button
            onClick={onToggleAutoPlay}
            title={isPlaying ? 'Pause' : 'Auto-play'}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            onClick={onNext}
            disabled={currentStep === totalSteps - 1}
            title="Next"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <SkipForward size={15} />
          </button>
        </div>

        {/* Step dots + counter */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {Array.from({ length: totalSteps }, (_, i) => (
              <div
                key={i}
                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                  i === currentStep
                    ? 'bg-teal-400'
                    : i < currentStep
                      ? 'bg-teal-700'
                      : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-xs text-slate-500">
            {currentStep + 1}/{totalSteps}
          </span>
        </div>
      </div>
    </div>
  )
}
