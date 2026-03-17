/*
 * shared/mailbox.ts
 *
 * File-based JSONL inboxes for inter-agent communication.
 * Each agent gets an inbox file (.team/inbox/{name}.jsonl).
 * Write = append one JSON line. Read = read all lines then clear (drain).
 * Introduced in lesson 5.1; extended with protocol types in 5.2.
 */

import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export type MsgType =
  | 'message'
  | 'broadcast'
  | 'shutdown_request'
  | 'shutdown_ack'
  | 'plan_submit'
  | 'plan_response'

export interface AgentMsg {
  from: string
  to: string
  type: MsgType
  content: string
  requestId?: string
  ts: number
}

export type RequestStatus = 'pending' | 'approved' | 'rejected'

export class Mailbox {
  constructor(private inboxDir: string) {}

  private inboxPath(name: string): string {
    return join(this.inboxDir, `${name}.jsonl`)
  }

  async deliver(from: string, to: string, content: string, type: MsgType = 'message', requestId?: string): Promise<string> {
    const msg: AgentMsg = { from, to, type, content, requestId, ts: Date.now() }
    await mkdir(this.inboxDir, { recursive: true })
    await appendFile(this.inboxPath(to), JSON.stringify(msg) + '\n')
    return `[${type}] delivered to ${to}${requestId ? ` (req: ${requestId})` : ''}`
  }

  async drain(name: string): Promise<AgentMsg[]> {
    const path = this.inboxPath(name)
    if (!existsSync(path)) return []
    try {
      const raw = await readFile(path, 'utf-8')
      await writeFile(path, '')
      return raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line) as AgentMsg)
    } catch {
      return []
    }
  }
}
