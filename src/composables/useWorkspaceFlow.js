import { computed, reactive, ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import { useSessionStore } from '../stores/session'
import { analyzeApi, chatApi, documentApi, metricsApi, optimizeApi, reportApi, sessionApi } from '../api/geo'
import { trackEvent } from '../utils/telemetry'

const DEFAULT_PLATFORMS = ['豆包', 'DeepSeek', '腾讯元宝', '通义千问', '百度', '微信']

export const TASK_STATUS_OPTIONS = [
  { label: '待开始', value: 'TODO' },
  { label: '进行中', value: 'IN_PROGRESS' },
  { label: '已完成', value: 'DONE' },
  { label: '阻塞', value: 'BLOCKED' },
]

const taskLabelMap = {
  ASK_INFO: '补充信息',
  ANALYZE: '分析报告',
  OPTIMIZE: '优化建议',
  COMPLETE: '结束本轮',
}

const textDocExt = ['txt', 'md', 'markdown', 'csv', 'json', 'log']
const parsedDocExt = ['pdf', 'doc', 'docx', 'ppt', 'pptx']

function getFileExt(name = '') {
  const idx = name.lastIndexOf('.')
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : ''
}

export function useWorkspaceFlow() {
  const sessionStore = useSessionStore()
  const { sessionId, phase, awaitingConfirmation, pendingTask, planSummary, pendingSkillHints } = storeToRefs(sessionStore)

  const message = ref('')
  const loading = ref(false)
  const messages = ref([])
  const reportView = ref(null)
  const recommendationView = ref(null)
  const sessionVersion = ref(0)
  const deliverTab = ref('report')
  const docFiles = ref([])
  const docExtracts = ref([])
  const taskMetricDraft = ref({})
  const taskBlockedReasonDraft = ref({})
  const taskBoardFilter = ref('ALL')
  const telemetryCounts = ref({})
  const telemetryRecentEvents = ref([])
  const telemetryKpi = ref({})
  const telemetryLoading = ref(false)
  const stepLabels = ['整理客户资料', '出分析报告', '出平台动作']

  const productForm = reactive({
    name: '',
    category: '',
    positioning: '',
    targetUsers: '',
    content: '',
  })

  const stepActive = computed(() => {
    const p = phase.value
    if (p === 'COLLECTING_INFO') return 0
    if (p === 'ANALYZING') return 1
    if (p === 'SHOWING_RESULTS') return 1
    if (p === 'ITERATING' || p === 'COMPLETED') return 2
    return 0
  })

  function mergedAnalysisContent() {
    const sections = []
    if (productForm.content?.trim()) {
      sections.push(productForm.content.trim())
    }
    if (docExtracts.value.length) {
      const docText = docExtracts.value
        .map((d, i) => `【文档${i + 1}:${d.name}】\n${d.text}`)
        .join('\n\n')
      sections.push(docText)
    }
    return sections.join('\n\n')
  }

  async function onSelectDocFile(uploadFile) {
    const raw = uploadFile?.raw || uploadFile
    if (!raw) {
      return false
    }
    const ext = getFileExt(raw.name)
    if (!textDocExt.includes(ext) && !parsedDocExt.includes(ext)) {
      ElMessage.warning(`暂支持 ${[...textDocExt, ...parsedDocExt].join(' / ')} 文档`)
      return false
    }
    try {
      let text = ''
      if (textDocExt.includes(ext)) {
        text = await raw.text()
      } else {
        const parsed = await documentApi.extract(raw)
        text = parsed?.content || ''
      }
      docFiles.value = [...docFiles.value, { name: raw.name, size: raw.size }]
      docExtracts.value = [...docExtracts.value, { name: raw.name, text: text.slice(0, 20000) }]
      ElMessage.success(`已读取文档：${raw.name}`)
    } catch (_e) {
      ElMessage.error(`读取文档失败：${raw.name}`)
    }
    return false
  }

  function removeDoc(index) {
    docFiles.value = docFiles.value.filter((_, i) => i !== index)
    docExtracts.value = docExtracts.value.filter((_, i) => i !== index)
  }

  async function sendMessage() {
    if (!message.value.trim() || loading.value) return
    const input = message.value.trim()
    message.value = ''
    await sendText(input)
  }

  async function sendText(input) {
    if (!input || loading.value) return
    messages.value.push({ role: 'user', text: input, timestamp: Date.now() })
    loading.value = true
    const startedAt = Date.now()
    try {
      const data = await chatApi.send({ sessionId: sessionId.value, message: input })
      messages.value.push({ role: 'assistant', text: data.message, timestamp: Date.now() })
      sessionStore.setSessionId(data.sessionId || sessionId.value)
      trackEvent('chat_message_sent', {
        sessionId: data.sessionId || sessionId.value,
        stage: 'CHAT',
        result: 'SUCCESS',
        latencyMs: Date.now() - startedAt,
      })
      await refreshSession()
    } catch (err) {
      trackEvent('chat_message_sent', {
        sessionId: sessionId.value,
        stage: 'CHAT',
        result: 'FAILED',
        errorCode: err?.status || err?.code || 'UNKNOWN',
        latencyMs: Date.now() - startedAt,
      })
      messages.value.push({ role: 'assistant', text: `发送失败：${err.message}`, timestamp: Date.now() })
    } finally {
      loading.value = false
    }
  }

  async function submitProductInfo() {
    if (!productForm.name || !productForm.category || !productForm.positioning || !productForm.targetUsers) {
      ElMessage.warning('请填写产品名称、品类、定位、目标用户')
      return
    }
    const packed = [
      `名称=${productForm.name}`,
      `品类=${productForm.category}`,
      `定位=${productForm.positioning}`,
      `目标用户=${productForm.targetUsers}`,
      mergedAnalysisContent() ? `内容=${mergedAnalysisContent()}` : '',
    ]
      .filter(Boolean)
      .join('；')
    await sendText(packed)
  }

  async function refreshSession() {
    if (!sessionId.value) return
    try {
      const data = await sessionApi.get(sessionId.value)
      sessionStore.applySessionPayload(data)
      reportView.value = data?.report ?? null
      recommendationView.value = data?.report?.recommendation ?? null
      sessionVersion.value = data?.version ?? 0
    } catch (_e) {
      reportView.value = null
      recommendationView.value = null
      sessionVersion.value = 0
    }
  }

  async function refreshTelemetryMetrics() {
    telemetryLoading.value = true
    try {
      const [eventData, kpiData] = await Promise.all([metricsApi.getEvents(), metricsApi.getKpi()])
      telemetryCounts.value = eventData?.counts || {}
      telemetryRecentEvents.value = Array.isArray(eventData?.recentEvents) ? eventData.recentEvents : []
      telemetryKpi.value = kpiData || {}
    } catch (_e) {
      telemetryCounts.value = {}
      telemetryRecentEvents.value = []
      telemetryKpi.value = {}
    } finally {
      telemetryLoading.value = false
    }
  }

  async function directAnalyze() {
    const analysisContent = mergedAnalysisContent()
    if (!productForm.name || !productForm.category || !productForm.positioning || !productForm.targetUsers || !analysisContent) {
      ElMessage.warning('请填齐资料与待分析内容后再生成报告')
      return
    }
    loading.value = true
    const startedAt = Date.now()
    try {
      const data = await analyzeApi.analyze({
        sessionId: sessionId.value,
        product: {
          name: productForm.name,
          category: productForm.category,
          positioning: productForm.positioning,
          targetUsers: productForm.targetUsers,
          content: analysisContent,
        },
        content: analysisContent,
      })
      messages.value.push({
        role: 'assistant',
        text: `报告已生成：总分 ${data.overallScore}/100。右侧可查看维度与要点。`,
        timestamp: Date.now(),
      })
      trackEvent('analysis_generated', {
        sessionId: sessionId.value,
        stage: 'ANALYZE',
        result: 'SUCCESS',
        overallScore: data.overallScore ?? null,
        latencyMs: Date.now() - startedAt,
      })
      deliverTab.value = 'report'
      await refreshSession()
    } catch (err) {
      trackEvent('analysis_generated', {
        sessionId: sessionId.value,
        stage: 'ANALYZE',
        result: 'FAILED',
        errorCode: err?.status || err?.code || 'UNKNOWN',
        latencyMs: Date.now() - startedAt,
      })
      ElMessage.error(`生成报告失败：${err.message}`)
    } finally {
      loading.value = false
    }
  }

  async function directOptimize() {
    loading.value = true
    const startedAt = Date.now()
    try {
      const session = await sessionApi.get(sessionId.value)
      const report = session?.report
      if (!report) {
        ElMessage.warning('请先生成分析报告，再生成平台动作')
        return
      }
      const reportSnapshot = {
        overallScore: report.overallScore ?? 0,
        keyProblems: report.keyProblems || [],
        quickWins: report.quickWins || [],
      }
      const rec = await optimizeApi.generate({
        sessionId: sessionId.value,
        report: reportSnapshot,
        platforms: DEFAULT_PLATFORMS,
      })
      recommendationView.value = rec
      await refreshSession()
      const n = rec?.platformAdvices?.length ?? 0
      messages.value.push({
        role: 'assistant',
        text: `平台动作已生成（${n} 个平台维度）。右侧「平台动作」可逐条复制给客户。`,
        timestamp: Date.now(),
      })
      trackEvent('optimization_generated', {
        sessionId: sessionId.value,
        stage: 'OPTIMIZE',
        result: 'SUCCESS',
        platformCount: n,
        latencyMs: Date.now() - startedAt,
      })
      deliverTab.value = 'optimize'
    } catch (_err) {
      trackEvent('optimization_generated', {
        sessionId: sessionId.value,
        stage: 'OPTIMIZE',
        result: 'FAILED',
        errorCode: _err?.status || _err?.code || 'UNKNOWN',
        latencyMs: Date.now() - startedAt,
      })
      ElMessage.error('生成平台动作失败')
    } finally {
      loading.value = false
    }
  }

  async function exportDeliverable() {
    try {
      await reportApi.export(sessionId.value)
      trackEvent('deliverable_exported', { sessionId: sessionId.value })
      ElMessage.success('已生成交付稿（详见服务端导出逻辑），可将右侧内容一并整理进客户文档')
    } catch (_err) {
      ElMessage.error('导出失败：请确认已有完整报告与专案数据')
    }
  }

  async function updateTaskStatus(taskIndex, status) {
    const startedAt = Date.now()
    try {
      await reportApi.updateTask(sessionId.value, {
        taskIndex,
        status,
        sessionVersion: sessionVersion.value,
        reviewNote: `状态更新为 ${status}`,
        resultMetric: taskMetricDraft.value[taskIndex] || '',
        blockedReason: status === 'BLOCKED' ? taskBlockedReasonDraft.value[taskIndex] || '' : '',
      })
      ElMessage.success('任务状态已更新')
      trackEvent('execution_task_status_updated', {
        sessionId: sessionId.value,
        stage: 'EXECUTION',
        result: 'SUCCESS',
        taskIndex,
        status,
        latencyMs: Date.now() - startedAt,
      })
      await refreshSession()
    } catch (err) {
      if (err?.status === 409 || err?.code === 409) {
        ElMessage.warning(err?.data?.hint || '任务已被他人更新，已自动刷新最新数据。')
        await refreshSession()
        trackEvent('execution_task_conflict', {
          sessionId: sessionId.value,
          stage: 'EXECUTION',
          result: 'CONFLICT',
          taskIndex,
          errorCode: 409,
          latencyMs: Date.now() - startedAt,
        })
        return
      }
      ElMessage.error('更新任务状态失败')
    }
  }

  async function updateTaskReview(taskIndex) {
    const startedAt = Date.now()
    try {
      await reportApi.updateTask(sessionId.value, {
        taskIndex,
        status: reportView.value?.executionPlan?.[taskIndex]?.status || 'TODO',
        sessionVersion: sessionVersion.value,
        reviewNote: `复盘更新：${new Date().toLocaleString()}`,
        resultMetric: taskMetricDraft.value[taskIndex] || '',
        blockedReason: taskBlockedReasonDraft.value[taskIndex] || '',
      })
      ElMessage.success('任务复盘已更新')
      trackEvent('execution_task_review_updated', {
        sessionId: sessionId.value,
        stage: 'EXECUTION',
        result: 'SUCCESS',
        taskIndex,
        latencyMs: Date.now() - startedAt,
      })
      await refreshSession()
    } catch (err) {
      if (err?.status === 409 || err?.code === 409) {
        ElMessage.warning(err?.data?.hint || '复盘已被他人更新，已自动刷新最新数据。')
        await refreshSession()
        trackEvent('execution_task_conflict', {
          sessionId: sessionId.value,
          stage: 'EXECUTION',
          result: 'CONFLICT',
          taskIndex,
          errorCode: 409,
          latencyMs: Date.now() - startedAt,
        })
        return
      }
      ElMessage.error('任务复盘更新失败')
    }
  }

  async function copySessionId() {
    try {
      await navigator.clipboard.writeText(sessionId.value)
      ElMessage.success('专案编号已复制')
    } catch (_e) {
      ElMessage.error('复制失败')
    }
  }

  function newProject() {
    sessionStore.startNewSession()
    messages.value = []
    reportView.value = null
    recommendationView.value = null
    deliverTab.value = 'report'
    docFiles.value = []
    docExtracts.value = []
    ElMessage.info('已新开专案，可继续填客户资料')
  }

  async function confirmPlan() {
    if (loading.value) return
    loading.value = true
    const startedAt = Date.now()
    try {
      const data = await chatApi.action({ sessionId: sessionId.value, action: 'CONFIRM' })
      messages.value.push({
        role: 'assistant',
        text: `【已确认执行】\n${data.message}`,
        timestamp: Date.now(),
      })
      sessionStore.setSessionId(data.sessionId || sessionId.value)
      trackEvent('plan_confirmed', {
        sessionId: data.sessionId || sessionId.value,
        stage: 'PLAN',
        result: 'SUCCESS',
        latencyMs: Date.now() - startedAt,
      })
      await refreshSession()
    } catch (err) {
      trackEvent('plan_confirmed', {
        sessionId: sessionId.value,
        stage: 'PLAN',
        result: 'FAILED',
        errorCode: err?.status || err?.code || 'UNKNOWN',
        latencyMs: Date.now() - startedAt,
      })
      ElMessage.error(`确认失败：${err.message}`)
    } finally {
      loading.value = false
    }
  }

  async function cancelPlan() {
    if (loading.value) return
    loading.value = true
    const startedAt = Date.now()
    try {
      const data = await chatApi.action({ sessionId: sessionId.value, action: 'CANCEL' })
      messages.value.push({
        role: 'assistant',
        text: `【已取消当前计划】\n${data.message}`,
        timestamp: Date.now(),
      })
      sessionStore.setSessionId(data.sessionId || sessionId.value)
      trackEvent('plan_cancelled', {
        sessionId: data.sessionId || sessionId.value,
        stage: 'PLAN',
        result: 'SUCCESS',
        latencyMs: Date.now() - startedAt,
      })
      await refreshSession()
    } catch (err) {
      trackEvent('plan_cancelled', {
        sessionId: sessionId.value,
        stage: 'PLAN',
        result: 'FAILED',
        errorCode: err?.status || err?.code || 'UNKNOWN',
        latencyMs: Date.now() - startedAt,
      })
      ElMessage.error(`取消失败：${err.message}`)
    } finally {
      loading.value = false
    }
  }

  const pendingTaskLabel = computed(() => taskLabelMap[pendingTask.value] || '下一步')
  const confirmationGuideText = computed(() => {
    if (!awaitingConfirmation.value) {
      return ''
    }
    return '确认后将执行下一步任务；取消会结束当前计划并保留已产出内容。'
  })

  const scoreColor = computed(() => {
    const s = reportView.value?.overallScore ?? 0
    if (s >= 80) return '#67c23a'
    if (s >= 60) return '#e6a23c'
    return '#f56c6c'
  })

  const reviewKpis = computed(() => {
    const tasks = reportView.value?.executionPlan || []
    const total = tasks.length
    if (!total) {
      return { total: 0, done: 0, blocked: 0, metricFilled: 0, doneRate: 0, blockedRate: 0, metricRate: 0 }
    }
    const done = tasks.filter((t) => (t.status || '').toUpperCase() === 'DONE').length
    const blocked = tasks.filter((t) => (t.status || '').toUpperCase() === 'BLOCKED').length
    const metricFilled = tasks.filter((t) => (t.resultMetric || '').trim()).length
    return {
      total,
      done,
      blocked,
      metricFilled,
      doneRate: Math.round((done / total) * 100),
      blockedRate: Math.round((blocked / total) * 100),
      metricRate: Math.round((metricFilled / total) * 100),
    }
  })

  function taskRiskLevel(task) {
    const status = (task?.status || '').toUpperCase()
    const hasMetric = !!(task?.resultMetric || '').trim()
    const hasBlockedReason = !!(task?.blockedReason || '').trim()
    if (status === 'BLOCKED' && !hasBlockedReason) return 'HIGH'
    if (status !== 'DONE' && !hasMetric) return 'MEDIUM'
    return 'LOW'
  }

  function riskWeight(task) {
    const risk = taskRiskLevel(task)
    if (risk === 'HIGH') return 3
    if (risk === 'MEDIUM') return 2
    return 1
  }

  const filteredExecutionTasks = computed(() => {
    const tasks = (reportView.value?.executionPlan || []).map((task, index) => ({ task, index }))
    const sorted = [...tasks].sort((a, b) => riskWeight(b.task) - riskWeight(a.task))
    if (taskBoardFilter.value === 'BLOCKED') {
      return sorted.filter((t) => (t.task.status || '').toUpperCase() === 'BLOCKED')
    }
    if (taskBoardFilter.value === 'NO_METRIC') {
      return sorted.filter((t) => !(t.task.resultMetric || '').trim())
    }
    if (taskBoardFilter.value === 'HIGH_RISK') {
      return sorted.filter((t) => taskRiskLevel(t.task) === 'HIGH')
    }
    return sorted
  })

  function taskRiskLabel(task) {
    const risk = taskRiskLevel(task)
    if (risk === 'HIGH') return '高风险'
    if (risk === 'MEDIUM') return '中风险'
    return '低风险'
  }

  function taskRiskTagType(task) {
    const risk = taskRiskLevel(task)
    if (risk === 'HIGH') return 'danger'
    if (risk === 'MEDIUM') return 'warning'
    return 'success'
  }

  const weeklyClientBrief = computed(() => {
    const k = reviewKpis.value
    const summary = reportView.value?.weeklyReviewSummary || '本周暂无复盘摘要。'
    return [
      `【本周GEO执行周报】`,
      `任务总数：${k.total}，完成：${k.done}（${k.doneRate}%），阻塞：${k.blocked}（${k.blockedRate}%）`,
      `结果指标填写率：${k.metricRate}%`,
      `项目摘要：${summary}`,
      `下周建议：优先清理阻塞项，并补齐未填写指标的任务。`,
    ].join('\n')
  })

  async function copyWeeklyBrief() {
    try {
      await navigator.clipboard.writeText(weeklyClientBrief.value)
      ElMessage.success('周报卡片已复制')
    } catch (_e) {
      ElMessage.error('复制周报失败')
    }
  }

  onMounted(() => {
    refreshSession()
    refreshTelemetryMetrics()
  })

  return {
    TASK_STATUS_OPTIONS,
    sessionId,
    phase,
    awaitingConfirmation,
    pendingTask,
    planSummary,
    pendingSkillHints,
    confirmationGuideText,
    message,
    loading,
    messages,
    reportView,
    recommendationView,
    deliverTab,
    docFiles,
    taskMetricDraft,
    taskBlockedReasonDraft,
    taskBoardFilter,
    stepLabels,
    stepActive,
    productForm,
    onSelectDocFile,
    removeDoc,
    sendMessage,
    submitProductInfo,
    directAnalyze,
    directOptimize,
    exportDeliverable,
    updateTaskStatus,
    updateTaskReview,
    copySessionId,
    newProject,
    confirmPlan,
    cancelPlan,
    pendingTaskLabel,
    scoreColor,
    reviewKpis,
    filteredExecutionTasks,
    taskRiskLabel,
    taskRiskTagType,
    copyWeeklyBrief,
    telemetryCounts,
    telemetryRecentEvents,
    telemetryKpi,
    telemetryLoading,
    refreshTelemetryMetrics,
  }
}
