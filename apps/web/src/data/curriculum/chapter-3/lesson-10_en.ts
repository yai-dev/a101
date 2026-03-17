import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Context Engineering',
  subtitle: 'Designing what the model sees',
  keyInsight: 'Context engineering is not a specific technique — it\'s the practice of controlling what information reaches the model, and when.',
  description: 'Understand what context really is, what belongs in it, and how to deliberately design the information your agent sees to produce more reliable, goal-directed behavior.',
  problem: 'Agent quality is largely determined by what the model sees at each step — not by the model itself. Two agents with the same code and goals can behave differently because their prompts and context differ. If you leave context design to chance, you get inconsistent, unpredictable behavior.',
  sections: [
    {
      title: 'Context is more than chat history',
      body: 'Why does this matter? Because context is the model\'s entire input for its next reasoning step — not just the chat transcript. It includes system instructions, tool definitions, memory, state, and every message in the window. What you put in, and what you leave out, shapes every decision the model makes.',
    },
    {
      title: 'Three categories of context',
      list: [
        'Instructions (System Prompts) — define what the model should do, should not do, and how to do it. This is what Prompt Engineering primarily optimizes.',
        'Informational Context — knowledge, facts, and data the model needs to solve the problem: RAG (external knowledge), Memory (short-term and long-term), State / Scratchpad (intermediate reasoning steps, plans, and drafts).',
        'Environmental Context — tells the model what it can do and what happened: Tool Definitions, Tool Calls & Results.',
      ],
    },
    {
      title: 'What Context Engineering means in practice',
      body: 'In practice, Context Engineering is a discipline: treat the context window as a managed resource. Design what goes in, when it goes in, and when it gets trimmed or summarized. Build systems that inject the right information at the right moment — so the model has what it needs, and nothing it doesn\'t.',
    },
    {
      callout: {
        type: 'tip',
        text: 'Everything we have built in this course — system prompts, skill loading, compaction, memory injection, todo state — is context engineering in action. Each piece controls exactly what the model sees and when.',
      },
    },
  ],
}
