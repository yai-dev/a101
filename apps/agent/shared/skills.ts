/*
 * shared/skills.ts
 *
 * Two-layer knowledge injection: skill names in the system prompt (cheap),
 * full SKILL.md body injected on demand via load_skill tool.
 * Introduced in lesson 2.3.
 */

import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

import type { ToolDef } from './types.js'

export interface SkillMeta { name: string; description: string; tags?: string }

export class SkillRegistry {
  private skills = new Map<string, { meta: SkillMeta; body: string }>()

  async scan(skillsDir: string): Promise<void> {
    let entries: string[]
    try {
      entries = await readdir(skillsDir)
    } catch {
      return
    }
    for (const entry of entries) {
      const skillFile = join(skillsDir, entry, 'SKILL.md')
      try {
        const raw = await readFile(skillFile, 'utf-8')
        const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
        if (!match) continue
        const [, frontmatter, body] = match
        const meta: Partial<SkillMeta> = {}
        for (const line of frontmatter.split('\n')) {
          const [key, ...rest] = line.split(':')
          if (key && rest.length) meta[key.trim() as keyof SkillMeta] = rest.join(':').trim()
        }
        if (meta.name && meta.description) {
          this.skills.set(meta.name, { meta: meta as SkillMeta, body: body.trim() })
        }
      } catch {
        // skip unreadable files
      }
    }
  }

  describe(): string {
    if (!this.skills.size) return '(no skills available)'
    return [...this.skills.entries()]
      .map(([name, { meta }]) => `  - ${name}: ${meta.description}`)
      .join('\n')
  }

  load(name: string): string {
    const skill = this.skills.get(name)
    if (!skill) {
      return `Error: Unknown skill '${name}'. Available: ${[...this.skills.keys()].join(', ') || 'none'}`
    }
    return `<skill name="${name}">\n${skill.body}\n</skill>`
  }
}

export function createLoadSkillTool(registry: SkillRegistry): ToolDef {
  return {
    name: 'load_skill',
    description: 'Load the full instructions for a named skill.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Skill name' },
      },
      required: ['name'],
    },
    run: ({ name }) => Promise.resolve(registry.load(name as string)),
  }
}
