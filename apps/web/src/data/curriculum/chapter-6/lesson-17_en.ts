import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Docker Sandbox',
  subtitle: 'Run agent commands in isolated containers',
  keyInsight: 'A container boundary is stronger than a filesystem boundary — the agent gets a full OS, not just a directory restriction',
  description: 'Replace the bare bash tool with a Docker-backed executor. Every command runs inside a fresh container with network isolation and resource limits. The agent\'s code and the host system are fully separated.',
  problem: 'safePath() keeps the agent inside a directory, but a determined agent (or a buggy one) can still exhaust CPU, open network connections, or leave processes running. A container gives each command a full isolation boundary without any cooperation from the agent code itself.',
  sections: [
    {
      callout: {
        type: 'info',
        text: 'This lesson is coming soon.',
      },
    },
    {
      title: 'What this lesson will cover',
      list: [
        'Wrapping bash commands in docker run with --rm and resource limits.',
        'Passing workspace files into the container via a bind mount.',
        'Streaming stdout/stderr back to the agent loop.',
        'Graceful fallback when Docker is not available.',
      ],
    },
  ],
  implementationSteps: [
    {
      title: 'Coming soon',
      body: 'This lesson has not been published yet. Check back for updates.',
    },
  ],
}
