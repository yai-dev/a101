import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: '24/7 AI Agent Assistant',
  subtitle: 'Build an OpenClaw-style always-on intelligent assistant',
  keyInsight: 'Unlike one-off scripts, an always-on agent runs continuously — it polls for tasks, takes proactive action, and is reachable via the channels you already use.',
  description:
    'Build an AI agent assistant similar to OpenClaw: a 24/7 intelligent helper that runs locally, listens for tasks from multiple channels (e.g. messaging apps), and executes them autonomously. It can manage email, calendar, files, and external services without waiting for you to trigger each step.',
  problem:
    'Traditional agents run on demand — you start them, they do one task, they exit. You need an assistant that stays on duty: checks for pending work every N minutes, handles incoming messages, and takes proactive action. Like having a personal AI employee that works around the clock.',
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
        'Persistent memory: daily logs and long-term knowledge for context across sessions.',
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
