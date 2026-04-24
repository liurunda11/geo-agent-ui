import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { useWorkspaceFlow } from './useWorkspaceFlow'

const apiMocks = vi.hoisted(() => {
  const state = {
    sessionPayload: { version: 5, report: null },
  }
  return {
    state,
    chatApi: {
      send: vi.fn(async () => ({ sessionId: 's1', message: 'ok' })),
      action: vi.fn(async () => ({ sessionId: 's1', message: 'confirmed' })),
    },
    sessionApi: { get: vi.fn(async () => state.sessionPayload) },
    analyzeApi: { analyze: vi.fn(async () => ({ overallScore: 80 })) },
    optimizeApi: { generate: vi.fn(async () => ({ platformAdvices: [] })) },
    reportApi: {
      export: vi.fn(async () => ({})),
      updateTask: vi.fn(async () => ({})),
    },
    documentApi: { extract: vi.fn(async () => ({ content: 'doc' })) },
  }
})

vi.mock('../api/geo', () => ({
  chatApi: apiMocks.chatApi,
  sessionApi: apiMocks.sessionApi,
  analyzeApi: apiMocks.analyzeApi,
  optimizeApi: apiMocks.optimizeApi,
  reportApi: apiMocks.reportApi,
  documentApi: apiMocks.documentApi,
}))

vi.mock('element-plus', () => ({
  ElMessage: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

describe('useWorkspaceFlow', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    apiMocks.state.sessionPayload = { version: 5, report: null }
    apiMocks.sessionApi.get.mockClear()
    apiMocks.reportApi.updateTask.mockClear()
    apiMocks.chatApi.action.mockClear()
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        clipboard: {
          writeText: vi.fn(async () => {}),
        },
      },
      configurable: true,
    })
  })

  function mountFlow() {
    const Host = defineComponent({
      setup() {
        const flow = useWorkspaceFlow()
        return { flow }
      },
      template: '<div />',
    })
    return mount(Host)
  }

  it('filters high risk execution tasks', async () => {
    const wrapper = mountFlow()
    await nextTick()

    wrapper.vm.flow.reportView.value = {
      executionPlan: [
        { task: 'A', status: 'BLOCKED', blockedReason: '', resultMetric: '' },
        { task: 'B', status: 'IN_PROGRESS', blockedReason: '', resultMetric: '' },
        { task: 'C', status: 'DONE', blockedReason: '', resultMetric: 'ok' },
      ],
    }
    wrapper.vm.flow.taskBoardFilter.value = 'HIGH_RISK'
    await nextTick()

    const tasks = wrapper.vm.flow.filteredExecutionTasks.value
    expect(tasks).toHaveLength(1)
    expect(tasks[0].task.task).toBe('A')
  })

  it('sends session version when updating task status', async () => {
    apiMocks.state.sessionPayload = { version: 9, report: { executionPlan: [{ status: 'TODO' }] } }
    const wrapper = mountFlow()
    await nextTick()

    await wrapper.vm.flow.updateTaskStatus(0, 'IN_PROGRESS')
    expect(apiMocks.reportApi.updateTask).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        taskIndex: 0,
        status: 'IN_PROGRESS',
        sessionVersion: 9,
      }),
    )
  })

  it('uses structured action endpoint for confirm', async () => {
    const wrapper = mountFlow()
    await nextTick()

    await wrapper.vm.flow.confirmPlan()
    expect(apiMocks.chatApi.action).toHaveBeenCalledWith({
      sessionId: expect.any(String),
      action: 'CONFIRM',
    })
  })

  it('hydrates pending skill hints from session payload', async () => {
    apiMocks.state.sessionPayload = {
      version: 6,
      awaitingConfirmation: true,
      pendingTask: 'ANALYZE',
      pendingSkillHints: ['先补充定位', '确认后执行分析'],
      report: null,
    }
    const wrapper = mountFlow()
    await nextTick()

    expect(wrapper.vm.flow.pendingSkillHints.value).toEqual(['先补充定位', '确认后执行分析'])
    expect(wrapper.vm.flow.confirmationGuideText.value).toContain('确认后将执行下一步任务')
  })

  it('formats assistant message after confirm action', async () => {
    const wrapper = mountFlow()
    await nextTick()

    await wrapper.vm.flow.confirmPlan()
    const last = wrapper.vm.flow.messages.value[wrapper.vm.flow.messages.value.length - 1]
    expect(last.text).toContain('【已确认执行】')
  })
})
