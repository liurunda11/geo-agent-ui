<script setup>
defineProps({
  sessionId: {
    type: String,
    default: '',
  },
})

defineEmits(['update:sessionId', 'new-project', 'copy-session-id'])
</script>

<template>
  <header class="hero">
    <div class="hero-top">
      <div>
        <h1 class="hero-title">GEO 优化工作台</h1>
        <p class="hero-desc">一条线做完：客户资料 → 分析报告 → 分平台动作，不必在多个页面间复制编号。</p>
      </div>
      <div class="hero-actions">
        <el-button size="small" @click="$emit('new-project')">新开专案</el-button>
      </div>
    </div>
    <div class="session-bar">
      <span class="session-label">专案编号（需要续接上次工作时可改）</span>
      <el-input
        :model-value="sessionId"
        class="session-input"
        placeholder="专案编号"
        @update:model-value="$emit('update:sessionId', $event)"
      />
      <el-button size="small" @click="$emit('copy-session-id')">复制</el-button>
    </div>
  </header>
</template>

<style scoped>
.hero {
  background: linear-gradient(125deg, #0f172a 0%, #1e40af 50%, #0369a1 100%);
  color: #f8fafc;
  border-radius: 14px;
  padding: 20px 20px 16px;
  margin-bottom: 16px;
}

.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.hero-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.hero-desc {
  margin: 8px 0 0;
  font-size: 13px;
  opacity: 0.9;
  max-width: 640px;
  line-height: 1.5;
}

.session-bar {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.session-label {
  font-size: 12px;
  opacity: 0.85;
}

.session-input {
  width: min(320px, 100%);
}
</style>
