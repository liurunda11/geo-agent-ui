<script setup>
defineProps({
  deliverTab: {
    type: String,
    default: 'report',
  },
  reportView: {
    type: Object,
    default: null,
  },
  recommendationView: {
    type: Object,
    default: null,
  },
  scoreColor: {
    type: String,
    default: '#67c23a',
  },
  reviewKpis: {
    type: Object,
    required: true,
  },
  taskBoardFilter: {
    type: String,
    default: 'ALL',
  },
  filteredExecutionTasks: {
    type: Array,
    required: true,
  },
  taskStatusOptions: {
    type: Array,
    required: true,
  },
  taskMetricDraft: {
    type: Object,
    required: true,
  },
  taskBlockedReasonDraft: {
    type: Object,
    required: true,
  },
  taskRiskLabel: {
    type: Function,
    required: true,
  },
  taskRiskTagType: {
    type: Function,
    required: true,
  },
})

defineEmits([
  'update:deliverTab',
  'update:taskBoardFilter',
  'update-task-status',
  'update-task-review',
  'copy-weekly-brief',
])

</script>

<template>
  <el-card shadow="never" class="card deliver-card">
    <template #header>
      <span class="card-title">交付区（给客户看的素材从这里抄）</span>
    </template>
    <el-tabs :model-value="deliverTab" @update:model-value="$emit('update:deliverTab', $event)">
      <el-tab-pane label="报告摘要" name="report">
        <template v-if="reportView">
          <el-alert
            v-if="reportView.executiveSummary"
            :title="reportView.executiveSummary"
            type="info"
            show-icon
            :closable="false"
            class="summary-alert"
          />
          <div class="score-block">
            <span class="score-num" :style="{ color: scoreColor }">{{ reportView.overallScore ?? '—' }}</span>
            <span class="score-cap">总分</span>
          </div>
          <div v-if="reportView.dimensions?.length" class="dim-list">
            <div v-for="d in reportView.dimensions" :key="d.name" class="dim-row">
              <strong>{{ d.name }}</strong>
              <span>{{ d.score }} 分</span>
              <p class="dim-issue">{{ d.issue || '' }}</p>
            </div>
          </div>
          <el-divider>关键问题</el-divider>
          <ul class="bullet">
            <li v-for="(p, i) in reportView.keyProblems || []" :key="`k-${i}`">{{ p }}</li>
          </ul>
          <el-divider>快赢</el-divider>
          <ul class="bullet">
            <li v-for="(w, i) in reportView.quickWins || []" :key="`w-${i}`">{{ w }}</li>
          </ul>
          <template v-if="reportView.diagnosis?.length">
            <el-divider>细分诊断</el-divider>
            <div v-for="(d, i) in reportView.diagnosis" :key="`d-${i}`" class="diag-row">
              <strong>{{ d.title }}</strong>
              <p>影响：{{ d.impact }}</p>
              <p>证据：{{ d.evidence }}</p>
              <el-tag size="small" type="danger">{{ d.priority }}</el-tag>
            </div>
          </template>
          <template v-if="reportView.actionPlan?.length">
            <el-divider>行动计划</el-divider>
            <div v-for="(p, i) in reportView.actionPlan" :key="`p-${i}`" class="plan-card">
              <h4>{{ p.stage }} · {{ p.objective }}</h4>
              <ul class="action-list">
                <li v-for="(act, j) in p.actions || []" :key="`pa-${i}-${j}`">{{ act }}</li>
              </ul>
              <p class="plan-outcome">预期：{{ p.expectedOutcome }}</p>
            </div>
          </template>
          <template v-if="reportView.businessGoals?.length">
            <el-divider>业务目标（给客户确认）</el-divider>
            <div v-for="(g, i) in reportView.businessGoals" :key="`g-${i}`" class="plan-card">
              <h4>{{ g.goal }}</h4>
              <p>指标：{{ g.metric }}</p>
              <p>目标：{{ g.target }}</p>
              <p class="plan-outcome">周期：{{ g.horizon }}</p>
            </div>
          </template>
          <template v-if="reportView.priorityMatrix?.length">
            <el-divider>优先级矩阵</el-divider>
            <div v-for="(p, i) in reportView.priorityMatrix" :key="`pm-${i}`" class="diag-row">
              <strong>{{ p.initiative }}</strong>
              <p>影响：{{ p.impact }} ｜投入：{{ p.effort }} ｜优先级：{{ p.priority }}</p>
            </div>
          </template>
          <template v-if="reportView.executionPlan?.length">
            <el-divider>工作计划（执行清单）</el-divider>
            <el-alert
              v-if="reportView.weeklyReviewSummary"
              :title="reportView.weeklyReviewSummary"
              type="success"
              :closable="false"
              class="summary-alert"
            />
            <div class="weekly-kpi-card">
              <h4>客户周报卡片</h4>
              <p>完成率：{{ reviewKpis.doneRate }}% ｜ 阻塞率：{{ reviewKpis.blockedRate }}% ｜ 指标填写率：{{ reviewKpis.metricRate }}%</p>
              <el-button size="small" @click="$emit('copy-weekly-brief')">复制客户周报文案</el-button>
            </div>
            <div class="task-filter-row">
              <span>任务筛选：</span>
              <el-radio-group :model-value="taskBoardFilter" size="small" @update:model-value="$emit('update:taskBoardFilter', $event)">
                <el-radio-button label="ALL">全部</el-radio-button>
                <el-radio-button label="HIGH_RISK">仅高风险</el-radio-button>
                <el-radio-button label="BLOCKED">仅阻塞</el-radio-button>
                <el-radio-button label="NO_METRIC">未填指标</el-radio-button>
              </el-radio-group>
            </div>
            <div v-for="item in filteredExecutionTasks" :key="`ep-${item.index}`" class="plan-card">
              <h4>{{ item.task.task }}</h4>
              <el-tag size="small" :type="taskRiskTagType(item.task)">{{ taskRiskLabel(item.task) }}</el-tag>
              <p>负责人：{{ item.task.owner }}</p>
              <p>时间窗：{{ item.task.dueWindow }}</p>
              <div class="task-status-row">
                <span>状态：</span>
                <el-select
                  :model-value="item.task.status || 'TODO'"
                  size="small"
                  style="width: 140px"
                  @change="(v) => $emit('update-task-status', item.index, v)"
                >
                  <el-option
                    v-for="s in taskStatusOptions"
                    :key="s.value"
                    :label="s.label"
                    :value="s.value"
                  />
                </el-select>
              </div>
              <p v-if="item.task.updatedAt">最近更新：{{ item.task.updatedAt }}</p>
              <p v-if="item.task.reviewNotes?.length">复盘：{{ item.task.reviewNotes[item.task.reviewNotes.length - 1] }}</p>
              <p v-if="item.task.blockedReason">阻塞原因：{{ item.task.blockedReason }}</p>
              <el-input
                v-model="taskMetricDraft[item.index]"
                size="small"
                placeholder="结果指标（如：命中率 +12%）"
                class="task-input"
              />
              <el-input
                v-if="(item.task.status || 'TODO') === 'BLOCKED'"
                v-model="taskBlockedReasonDraft[item.index]"
                size="small"
                placeholder="阻塞原因（如：素材审批未完成）"
                class="task-input"
              />
              <el-button size="small" @click="$emit('update-task-review', item.index)">更新复盘</el-button>
              <p class="plan-outcome">完成标准：{{ item.task.doneDefinition }}</p>
            </div>
          </template>
          <template v-if="reportView.extensions?.platformRecommendationIntelligence?.length">
            <el-divider>平台推荐逻辑画像</el-divider>
            <div
              v-for="(pi, i) in reportView.extensions.platformRecommendationIntelligence"
              :key="`pi-${i}`"
              class="plan-card"
            >
              <h4>{{ pi.platform }}</h4>
              <p><strong>为什么推荐：</strong>{{ (pi.recommendationLogic || []).join('；') }}</p>
              <p><strong>主要信源：</strong>{{ (pi.majorSources || []).join('；') }}</p>
              <p><strong>高命中标题：</strong>{{ (pi.titlePatterns || []).join('、') }}</p>
              <p><strong>高命中内容：</strong>{{ (pi.contentPatterns || []).join('、') }}</p>
              <p><strong>当前内容命中：</strong>{{ (pi.likelyHitSignals || []).join('；') }}</p>
            </div>
          </template>
        </template>
        <el-empty v-else description="生成报告后，摘要会出现在这里" />
      </el-tab-pane>
      <el-tab-pane label="平台动作" name="optimize">
        <template v-if="recommendationView">
          <template v-if="recommendationView.platformAdvices?.length">
            <div v-for="tab in recommendationView.platformAdvices" :key="tab.platform" class="plat-block">
              <h4>{{ tab.platform }}</h4>
              <ul class="action-list">
                <li v-for="(act, i) in tab.actions || []" :key="i">{{ act }}</li>
              </ul>
            </div>
          </template>
          <el-empty v-else description="暂无分平台列表，请重新生成平台动作" />
        </template>
        <el-empty v-else description="生成平台动作后，按平台拆好的清单会出现在这里" />
      </el-tab-pane>
    </el-tabs>
  </el-card>
</template>

<style scoped>
.card {
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

.card-title {
  font-weight: 600;
  color: #111827;
}

.deliver-card {
  position: sticky;
  top: 12px;
}

.score-block {
  text-align: center;
  padding: 12px 0;
}

.summary-alert {
  margin-bottom: 10px;
}

.score-num {
  font-size: 36px;
  font-weight: 800;
}

.score-cap {
  display: block;
  font-size: 12px;
  color: #64748b;
}

.dim-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dim-row {
  padding: 8px 10px;
  background: #f8fafc;
  border-radius: 8px;
  font-size: 13px;
}

.dim-issue {
  margin: 4px 0 0;
  color: #475569;
}

.bullet {
  margin: 0;
  padding-left: 18px;
  color: #334155;
  font-size: 13px;
}

.plat-block {
  margin-bottom: 14px;
}

.plat-block h4 {
  margin: 0 0 8px;
  font-size: 14px;
  color: #0f172a;
}

.action-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  color: #475569;
}

.diag-row,
.plan-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 10px;
  margin-bottom: 8px;
  font-size: 13px;
}

.diag-row p,
.plan-outcome {
  margin: 4px 0;
  color: #475569;
}

.task-status-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0;
}

.task-input {
  margin: 6px 0;
}

.task-filter-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0 12px;
}

.weekly-kpi-card {
  border: 1px dashed #93c5fd;
  background: #eff6ff;
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 10px;
}

.weekly-kpi-card h4 {
  margin: 0 0 6px;
  color: #1e3a8a;
}

.weekly-kpi-card p {
  margin: 0 0 8px;
  color: #1f2937;
}
</style>
