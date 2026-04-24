<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  loading: {
    type: Boolean,
    default: false,
  },
  counts: {
    type: Object,
    default: () => ({}),
  },
  recentEvents: {
    type: Array,
    default: () => [],
  },
  kpi: {
    type: Object,
    default: () => ({}),
  },
})

defineEmits(['refresh'])

const eventLabels = {
  chat_message_sent: '消息发送',
  analysis_generated: '报告生成',
  optimization_generated: '平台动作生成',
  plan_confirmed: '计划确认',
  plan_cancelled: '计划取消',
  execution_task_status_updated: '任务状态更新',
  execution_task_review_updated: '任务复盘更新',
  execution_task_conflict: '任务冲突',
  deliverable_exported: '交付导出',
}

function sortedEntries(counts) {
  return Object.entries(counts || {})
    .sort((a, b) => (b[1] || 0) - (a[1] || 0))
    .slice(0, 8)
}

function eventTitle(eventName) {
  return eventLabels[eventName] || eventName
}

function sessionFromEvent(event) {
  return event?.payload?.sessionId || '-'
}

const sessionFilter = ref('')

const filteredRecentEvents = computed(() => {
  const keyword = sessionFilter.value.trim()
  if (!keyword) {
    return props.recentEvents || []
  }
  return (props.recentEvents || []).filter((evt) => sessionFromEvent(evt).includes(keyword))
})

const flowKpi = computed(() => props.kpi?.flow || {})
const telemetryKpi = computed(() => props.kpi?.telemetry || {})
const latencyKpi = computed(() => telemetryKpi.value?.latency || {})
</script>

<template>
  <el-card shadow="never" class="card metrics-card">
    <template #header>
      <div class="header-row">
        <span class="card-title">埋点看板（实时）</span>
        <el-button size="small" :loading="loading" @click="$emit('refresh')">刷新</el-button>
      </div>
    </template>
    <div v-if="sortedEntries(counts).length" class="metric-list">
      <div v-for="(entry, idx) in sortedEntries(counts)" :key="`${entry[0]}-${idx}`" class="metric-item">
        <span>{{ eventLabels[entry[0]] || entry[0] }}</span>
        <el-tag type="info">{{ entry[1] }}</el-tag>
      </div>
    </div>
    <el-empty v-else description="暂无埋点数据" />
    <div v-if="Object.keys(flowKpi).length" class="recent-wrap">
      <div class="recent-title">流程KPI</div>
      <div class="metric-list">
        <div class="metric-item">
          <span>计划创建</span>
          <el-tag type="info">{{ flowKpi.plansCreated ?? '-' }}</el-tag>
        </div>
        <div class="metric-item">
          <span>计划确认率</span>
          <el-tag type="success">{{ flowKpi.confirmRateApprox ?? '-' }}</el-tag>
        </div>
        <div class="metric-item">
          <span>流程调整率</span>
          <el-tag type="warning">{{ flowKpi.adjustmentRateApprox ?? '-' }}</el-tag>
        </div>
      </div>
    </div>
    <div v-if="Object.keys(telemetryKpi).length" class="recent-wrap">
      <div class="recent-title">埋点质量KPI</div>
      <div class="metric-list">
        <div class="metric-item">
          <span>成功事件数</span>
          <el-tag type="success">{{ telemetryKpi.resultCounts?.SUCCESS || 0 }}</el-tag>
        </div>
        <div class="metric-item">
          <span>失败事件数</span>
          <el-tag type="danger">{{ telemetryKpi.resultCounts?.FAILED || 0 }}</el-tag>
        </div>
        <div class="metric-item">
          <span>冲突事件数</span>
          <el-tag type="warning">{{ telemetryKpi.resultCounts?.CONFLICT || 0 }}</el-tag>
        </div>
        <div class="metric-item">
          <span>P95 延迟(ms)</span>
          <el-tag type="info">{{ latencyKpi.p95Ms ?? '-' }}</el-tag>
        </div>
      </div>
    </div>
    <div v-if="recentEvents.length" class="recent-wrap">
      <div class="recent-title">最近事件</div>
      <el-input
        v-model="sessionFilter"
        size="small"
        clearable
        placeholder="按 sessionId 过滤"
        class="filter-input"
      />
      <div class="recent-list">
        <div
          v-for="(evt, idx) in (sessionFilter.trim() ? filteredRecentEvents : recentEvents).slice(0, 8)"
          :key="`recent-${idx}-${evt.eventName}`"
          class="recent-item"
        >
          <div class="recent-main">
            <span class="evt-name">{{ eventTitle(evt.eventName) }}</span>
            <el-tag size="small" type="warning">session: {{ sessionFromEvent(evt) }}</el-tag>
          </div>
          <div class="evt-time">{{ evt.timestamp || '-' }}</div>
        </div>
      </div>
      <el-empty
        v-if="sessionFilter.trim() && !filteredRecentEvents.length"
        description="该 sessionId 暂无最近事件"
      />
    </div>
  </el-card>
</template>

<style scoped>
.card {
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

.metrics-card {
  margin-top: 12px;
}

.card-title {
  font-weight: 600;
  color: #111827;
}

.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.metric-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metric-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  font-size: 13px;
}

.recent-wrap {
  margin-top: 10px;
  border-top: 1px dashed #cbd5e1;
  padding-top: 10px;
}

.recent-title {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
  margin-bottom: 8px;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filter-input {
  margin-bottom: 8px;
}

.recent-item {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px 8px;
  background: #fff;
}

.recent-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.evt-name {
  font-size: 12px;
  color: #111827;
}

.evt-time {
  margin-top: 4px;
  font-size: 11px;
  color: #64748b;
}
</style>
