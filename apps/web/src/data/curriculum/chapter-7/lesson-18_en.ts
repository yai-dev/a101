import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Browser Automation with Playwright',
  subtitle: 'Control Chromium via Playwright in the agent loop',
  keyInsight: 'Playwright gives the agent a real browser — it can navigate, click, fill forms, and scrape dynamic content that curl cannot reach.',
  description:
    'Add a browser tool backed by Playwright + Chromium. The agent launches a headless browser, navigates to URLs, interacts with the DOM, and returns screenshots or extracted content. Enables web scraping, form automation, and E2E-style flows.',
  problem:
    'bash and curl only see static HTML. Modern SPAs render content via JavaScript; APIs may require cookies or session state. The agent needs a way to drive a real browser — click buttons, wait for elements, capture screenshots — to work with dynamic web apps.',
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
        'Wrapping Playwright browser in a tool: navigate, click, fill, screenshot.',
        'Passing page content or screenshot back to the LLM for reasoning.',
        'Handling async page loads and element visibility.',
        'Resource cleanup: closing browser contexts after each command or session.',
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
