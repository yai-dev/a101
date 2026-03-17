import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: '24/7 AI Agent Assistant',
  subtitle: 'Build an OpenClaw-style always-on intelligent assistant',
  keyInsight: 'Always-on means a heartbeat loop: poll, decide, act. The agent is reachable through your existing channels (messaging, queue) and does not wait for you to start it.',
  description:
    'Build an OpenClaw-style 24/7 assistant: runs locally, polls for tasks from multiple channels (messaging, queue), and executes autonomously. Manages email, calendar, files, and external services — the agent decides when to act, not you.',
  problem:
    'Traditional agents are one-shot: you start them, they do one task, they exit. You need an assistant that stays on duty — polls for tasks every N minutes, handles incoming messages, and acts proactively. The shift: from "run when invoked" to "run continuously and decide when to act."',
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
        'Heartbeat loop: poll for pending tasks on a schedule (e.g. every 30 minutes).',
        'Multi-channel inbox: receive tasks from WhatsApp, Telegram, Slack, or a local queue.',
        'Autonomous execution: agent decides and acts without waiting for user prompts.',
        'Persistent memory: daily logs and long-term knowledge for cross-session context.',
      ],
    },
  ],
  implementationSteps: [
    {
      title: 'Coming soon',
      body: 'Implementation details will be published when this lesson is ready. The architecture: a main loop with setInterval polling, channel adapters (e.g. Telegram API) that push tasks into a queue, and a persistent store for logs and knowledge across sessions.',
    },
  ],
}
