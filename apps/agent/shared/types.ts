/*
 * shared/types.ts
 *
 * Core types used across all lessons.
 * ToolDef bundles the JSON schema (sent to the API) with a run function (kept local).
 */

import type Anthropic from '@anthropic-ai/sdk'

export type JSONSchemaProperty = {
  type: string
  description?: string
  items?: JSONSchemaProperty | { type: string; properties?: Record<string, JSONSchemaProperty>; required?: string[] }
  properties?: Record<string, JSONSchemaProperty>
  required?: string[]
  enum?: string[]
}

export interface ToolDef {
  name: string
  description: string
  input_schema: {
    type: 'object'
    properties: Record<string, JSONSchemaProperty>
    required?: string[]
  }
  run: (input: Record<string, unknown>) => Promise<string>
}

export type Message = Anthropic.MessageParam

// The two outcomes of a single LLM call: either a tool invocation or a final answer
export type LLMAction =
  | { type: 'tool'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'final'; text: string }
