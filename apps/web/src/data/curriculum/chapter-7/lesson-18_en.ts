import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Browser Automation with Playwright',
  subtitle: 'Control Chromium via Playwright in the agent loop',
  keyInsight: 'A real browser unlocks dynamic content: JavaScript-rendered pages, form interactions, and visual feedback. The agent reasons over screenshots or DOM snapshots instead of raw HTML.',
  description:
    'Add a Playwright-backed browser tool. The agent launches headless Chromium, navigates, clicks, fills forms, and captures screenshots or DOM content. Enables scraping SPAs, form automation, and E2E-style flows that curl cannot achieve.',
  problem:
    'bash and curl see only static HTML. Modern SPAs render via JavaScript; many APIs need cookies or session state. The agent cannot interact with dynamic UIs — click, fill, wait for elements — without a real browser. Playwright provides that: headless Chromium, full DOM access, screenshots.',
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
        'Wrapping Playwright in a tool: navigate, click, fill, screenshot.',
        'Returning page content or screenshots to the LLM for reasoning.',
        'Handling async loads and element visibility (waitForSelector, etc.).',
        'Resource cleanup: closing browser contexts after each command or session.',
      ],
    },
  ],
  implementationSteps: [
    {
      title: 'Coming soon',
      body: 'Implementation details will be published when this lesson is ready. The architecture: a browser tool that launches Chromium via Playwright, runs user-specified actions (navigate, click, fill), and returns DOM text or screenshot bytes for the LLM to reason over.',
    },
  ],
}
