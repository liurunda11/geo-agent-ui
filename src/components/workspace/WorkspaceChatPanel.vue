<script setup>
defineProps({
  messages: {
    type: Array,
    required: true,
  },
  awaitingConfirmation: {
    type: Boolean,
    default: false,
  },
  pendingTaskLabel: {
    type: String,
    default: '下一步',
  },
  planSummary: {
    type: String,
    default: '',
  },
  pendingSkillHints: {
    type: Array,
    default: () => [],
  },
  confirmationGuideText: {
    type: String,
    default: '',
  },
  loading: {
    type: Boolean,
    default: false,
  },
  message: {
    type: String,
    default: '',
  },
})

defineEmits(['send-message', 'confirm-plan', 'cancel-plan', 'update:message'])
</script>

<template>
  <div class="chat-box">
    <div v-for="(item, idx) in messages" :key="idx" class="msg" :class="item.role">
      <div class="bubble">{{ item.text }}</div>
    </div>
  </div>

  <div v-if="awaitingConfirmation" class="plan-row">
    <div>
      <el-tag type="warning" effect="dark">待你确认</el-tag>
      <span class="plan-next">下一步：{{ pendingTaskLabel }}</span>
      <p v-if="planSummary" class="plan-sum">{{ planSummary }}</p>
      <p v-if="confirmationGuideText" class="plan-guide">{{ confirmationGuideText }}</p>
      <div v-if="pendingSkillHints.length" class="hint-row">
        <el-tag
          v-for="(hint, idx) in pendingSkillHints"
          :key="`hint-${idx}`"
          size="small"
          type="info"
          effect="plain"
          class="hint-tag"
        >
          {{ hint }}
        </el-tag>
      </div>
    </div>
    <div class="plan-btns">
      <el-button type="success" size="small" :loading="loading" @click="$emit('confirm-plan')">确认</el-button>
      <el-button size="small" :loading="loading" @click="$emit('cancel-plan')">取消</el-button>
    </div>
  </div>

  <div class="input-row">
    <el-input
      :model-value="message"
      type="textarea"
      :rows="2"
      placeholder="和助手对齐需求、补充信息…（Ctrl+Enter 发送）"
      @update:model-value="$emit('update:message', $event)"
      @keyup.enter.ctrl="$emit('send-message')"
    />
    <el-button type="primary" :loading="loading" @click="$emit('send-message')">发送</el-button>
  </div>
</template>

<style scoped>
.chat-box {
  margin-top: 14px;
  min-height: 280px;
  max-height: 420px;
  overflow: auto;
  padding: 12px;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.msg {
  display: flex;
  margin-bottom: 8px;
}

.msg.user {
  justify-content: flex-end;
}

.bubble {
  max-width: 85%;
  white-space: pre-wrap;
  padding: 8px 12px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #e2e8f0;
  font-size: 14px;
}

.msg.user .bubble {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
}

.plan-row {
  margin-top: 12px;
  padding: 10px 12px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
}

.plan-next {
  margin-left: 8px;
  font-weight: 600;
  color: #1e3a8a;
}

.plan-sum {
  margin: 6px 0 0;
  font-size: 13px;
  color: #1e40af;
}

.plan-guide {
  margin: 6px 0 0;
  font-size: 12px;
  color: #334155;
}

.hint-row {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hint-tag {
  margin-right: 0;
}

.plan-btns {
  display: flex;
  gap: 8px;
}

.input-row {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  align-items: flex-end;
}
</style>
