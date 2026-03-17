import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Docker Sandbox',
  subtitle: 'Run agent commands in isolated containers',
  keyInsight: 'Containers provide kernel-enforced isolation — CPU limits, network policy, and process boundaries. The agent cannot escape; the host cannot be polluted.',
  description: 'Replace the bare bash tool with a Docker-backed executor. Each command runs in a fresh container: --rm, resource limits, optional network isolation. The agent\'s actions stay inside the container; the host remains untouched.',
  problem: 'safePath() confines the agent to a directory, but it cannot limit CPU, network, or process lifetime. A malicious or buggy agent can still exhaust resources or escape the intended boundary. A container wraps each command in a full OS-level sandbox — isolation enforced by the kernel, not by path checks.',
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
        'Wrapping each command in docker run --rm with CPU/memory limits.',
        'Bind-mounting the workspace into the container so the agent sees its files.',
        'Streaming stdout/stderr back to the agent loop for tool results.',
        'Graceful fallback when Docker is unavailable (e.g. dev without Docker).',
      ],
    },
  ],
  implementationSteps: [
    {
      title: 'Coming soon',
      body: 'Implementation details will be published when this lesson is ready. The architecture: a runInContainer() wrapper that replaces execSync for agent tools, with bind mounts for workspace access and configurable resource limits.',
    },
  ],
}
