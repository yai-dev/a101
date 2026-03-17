'use client'

import { useState, useCallback, useEffect, useRef } from 'react'

interface Options {
  totalSteps: number
  autoPlayInterval?: number
}

export interface SteppedVisualization {
  currentStep: number
  totalSteps: number
  next: () => void
  prev: () => void
  reset: () => void
  goToStep: (step: number) => void
  isPlaying: boolean
  toggleAutoPlay: () => void
  isFirstStep: boolean
  isLastStep: boolean
}

export function useSteppedVisualization({
  totalSteps,
  autoPlayInterval = 2200,
}: Options): SteppedVisualization {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const next = useCallback(() => {
    setCurrentStep(s => Math.min(s + 1, totalSteps - 1))
  }, [totalSteps])

  const prev = useCallback(() => {
    setCurrentStep(s => Math.max(s - 1, 0))
  }, [])

  const reset = useCallback(() => {
    setCurrentStep(0)
    setIsPlaying(false)
  }, [])

  const goToStep = useCallback(
    (step: number) => setCurrentStep(Math.max(0, Math.min(step, totalSteps - 1))),
    [totalSteps],
  )

  const toggleAutoPlay = useCallback(() => setIsPlaying(p => !p), [])

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentStep(s => {
          if (s >= totalSteps - 1) {
            setIsPlaying(false)
            return s
          }
          return s + 1
        })
      }, autoPlayInterval)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, totalSteps, autoPlayInterval])

  return {
    currentStep,
    totalSteps,
    next,
    prev,
    reset,
    goToStep,
    isPlaying,
    toggleAutoPlay,
    isFirstStep: currentStep === 0,
    isLastStep: currentStep === totalSteps - 1,
  }
}
