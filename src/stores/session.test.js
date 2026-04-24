import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useSessionStore } from './session'

describe('useSessionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('applies session payload and updates session id', () => {
    const store = useSessionStore()
    store.setSessionId('s-1')
    expect(store.sessionId).toBe('s-1')
    store.applySessionPayload({
      phase: 'ANALYZING',
      awaitingConfirmation: true,
      pendingTask: 'ANALYZE',
      planSummary: 'test plan',
    })
    expect(store.phase).toBe('ANALYZING')
    expect(store.awaitingConfirmation).toBe(true)
    expect(store.pendingTask).toBe('ANALYZE')
    expect(store.planSummary).toBe('test plan')
  })

  it('startNewSession assigns a new project id', () => {
    const store = useSessionStore()
    const prev = store.sessionId
    store.startNewSession()
    expect(store.sessionId).toMatch(/^proj-/)
    expect(store.sessionId).not.toBe(prev)
    expect(store.phase).toBe('COLLECTING_INFO')
  })
})
