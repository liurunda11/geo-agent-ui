import { defineStore } from 'pinia'
import { ref } from 'vue'

function newSessionId() {
  return `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

export const useSessionStore = defineStore('geoSession', () => {
  const sessionId = ref(newSessionId())
  const phase = ref('COLLECTING_INFO')
  const awaitingConfirmation = ref(false)
  const pendingTask = ref('')
  const planSummary = ref('')
  const pendingSkillHints = ref([])

  function setSessionId(id) {
    if (id) {
      sessionId.value = id
    }
  }

  /** 新开一条专案（清空编号，由你决定是否再清对话与表单） */
  function startNewSession() {
    sessionId.value = newSessionId()
    phase.value = 'COLLECTING_INFO'
    awaitingConfirmation.value = false
    pendingTask.value = ''
    planSummary.value = ''
    pendingSkillHints.value = []
  }

  function applySessionPayload(data) {
    if (!data) {
      return
    }
    if (data.phase) {
      phase.value = data.phase
    }
    awaitingConfirmation.value = !!data.awaitingConfirmation
    pendingTask.value = data.pendingTask || ''
    planSummary.value = data.planSummary || ''
    pendingSkillHints.value = Array.isArray(data.pendingSkillHints) ? data.pendingSkillHints : []
  }

  return {
    sessionId,
    phase,
    awaitingConfirmation,
    pendingTask,
    planSummary,
    pendingSkillHints,
    setSessionId,
    startNewSession,
    applySessionPayload,
  }
})
