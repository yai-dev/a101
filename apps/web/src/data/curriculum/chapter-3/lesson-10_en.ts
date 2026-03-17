import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Context Engineering',
  subtitle: 'Designing what the model sees',
  keyInsight: 'Context engineering is not a specific technique — it\'s the practice of controlling what information reaches the model, and when.',
  description: 'Understand what context really is, what belongs in it, and how to deliberately design the information your agent sees to produce more reliable, goal-directed behavior.',
  problem: 'Two agents with identical code and identical goals produce different results. The difference is rarely the model — it\'s what each model sees. Unintentional context design leads to inconsistent behavior.',
  sections: [
    {
      title: 'Context is more than chat history',
      body: 'Context is not just the conversation between the user and the agent. It is the entire collection of information provided to the agent for its next reasoning step — everything in the context window at the moment of inference.',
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
      body: 'Context Engineering is a software engineering philosophy: design, build, and maintain a dynamic information management system that provides the optimal context combination at every step of agent execution, so that tasks are completed reliably and efficiently.',
    },
    {
      callout: {
        type: 'tip',
        text: 'Everything we have built in this course — system prompts, skill loading, compaction, memory injection, todo state — is context engineering in action. Each piece controls exactly what the model sees and when.',
      },
    },
  ],
}
