<template>
  <el-container class="layout">
    <el-header class="header">
      <div class="title">GEO 优化工作台</div>
    </el-header>
    <el-main class="main">
      <router-view />
    </el-main>
  </el-container>
</template>

<style scoped>
.layout {
  min-height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e5e7eb;
  background: #fff;
  height: 52px !important;
}

.title {
  font-size: 17px;
  font-weight: 600;
  color: #111827;
}

.main {
  background: #f1f5f9;
  padding: 0 12px 24px;
}
</style>
