<script setup>
import WorkspaceHeader from '../components/workspace/WorkspaceHeader.vue'
import WorkspaceIntakePanel from '../components/workspace/WorkspaceIntakePanel.vue'
import WorkspaceChatPanel from '../components/workspace/WorkspaceChatPanel.vue'
import WorkspaceDeliverablePanel from '../components/workspace/WorkspaceDeliverablePanel.vue'
import WorkspaceTelemetryPanel from '../components/workspace/WorkspaceTelemetryPanel.vue'
import { useWorkspaceFlow } from '../composables/useWorkspaceFlow'

const {
  TASK_STATUS_OPTIONS,
  sessionId,
  awaitingConfirmation,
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
} = useWorkspaceFlow()
</script>

<template>
  <div class="workspace">
    <WorkspaceHeader
      v-model:session-id="sessionId"
      @new-project="newProject"
      @copy-session-id="copySessionId"
    />

    <el-row :gutter="16" class="body-row">
      <el-col :xs="24" :lg="14">
        <WorkspaceIntakePanel
          :step-active="stepActive"
          :step-labels="stepLabels"
          :product-form="productForm"
          :loading="loading"
          :doc-files="docFiles"
          @submit-product-info="submitProductInfo"
          @direct-analyze="directAnalyze"
          @direct-optimize="directOptimize"
          @export-deliverable="exportDeliverable"
          @select-doc-file="onSelectDocFile"
          @remove-doc="removeDoc"
        />
        <el-card shadow="never" class="card left-chat-card">
          <WorkspaceChatPanel
            v-model:message="message"
            :messages="messages"
            :awaiting-confirmation="awaitingConfirmation"
            :pending-task-label="pendingTaskLabel"
            :plan-summary="planSummary"
            :pending-skill-hints="pendingSkillHints"
            :confirmation-guide-text="confirmationGuideText"
            :loading="loading"
            @send-message="sendMessage"
            @confirm-plan="confirmPlan"
            @cancel-plan="cancelPlan"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="10">
        <WorkspaceDeliverablePanel
          v-model:deliver-tab="deliverTab"
          v-model:task-board-filter="taskBoardFilter"
          :report-view="reportView"
          :recommendation-view="recommendationView"
          :score-color="scoreColor"
          :review-kpis="reviewKpis"
          :filtered-execution-tasks="filteredExecutionTasks"
          :task-status-options="TASK_STATUS_OPTIONS"
          :task-metric-draft="taskMetricDraft"
          :task-blocked-reason-draft="taskBlockedReasonDraft"
          :task-risk-label="taskRiskLabel"
          :task-risk-tag-type="taskRiskTagType"
          @update-task-status="updateTaskStatus"
          @update-task-review="updateTaskReview"
          @copy-weekly-brief="copyWeeklyBrief"
        />
        <WorkspaceTelemetryPanel
          :counts="telemetryCounts"
          :recent-events="telemetryRecentEvents"
          :kpi="telemetryKpi"
          :loading="telemetryLoading"
          @refresh="refreshTelemetryMetrics"
        />
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.workspace {
  max-width: 1280px;
  margin: 0 auto;
  padding: 12px 8px 24px;
}

.body-row {
  align-items: flex-start;
}

.card {
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

.inner-card {
  margin-top: 12px;
  border: 1px solid #e5e7eb;
}

.card-title {
  font-weight: 600;
  color: #111827;
}

.left-chat-card {
  margin-top: 12px;
}
</style>
