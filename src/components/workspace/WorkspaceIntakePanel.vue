<script setup>
defineProps({
  stepActive: {
    type: Number,
    required: true,
  },
  stepLabels: {
    type: Array,
    required: true,
  },
  productForm: {
    type: Object,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  docFiles: {
    type: Array,
    required: true,
  },
})

defineEmits([
  'submit-product-info',
  'direct-analyze',
  'direct-optimize',
  'export-deliverable',
  'select-doc-file',
  'remove-doc',
])
</script>

<template>
  <el-card shadow="never" class="card">
    <el-steps :active="stepActive" align-center finish-status="success" class="steps">
      <el-step v-for="t in stepLabels" :key="t" :title="t" />
    </el-steps>

    <el-card class="inner-card" shadow="never">
      <template #header>
        <span class="card-title">客户与内容</span>
      </template>
      <el-form label-width="88px">
        <el-row :gutter="10">
          <el-col :span="12">
            <el-form-item label="产品名称">
              <el-input v-model="productForm.name" placeholder="如：XX 学习机" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="品类">
              <el-input v-model="productForm.category" placeholder="如：教育硬件" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="10">
          <el-col :span="12">
            <el-form-item label="定位">
              <el-input v-model="productForm.positioning" placeholder="一句话定位" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="目标用户">
              <el-input v-model="productForm.targetUsers" placeholder="如：K12 家长" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="待优化内容">
          <el-input v-model="productForm.content" type="textarea" :rows="4" placeholder="粘贴当前要进生成式搜索渠道的内容或落地页文案" />
        </el-form-item>
        <el-form-item label="公司文档">
          <div class="doc-upload-wrap">
            <el-upload
              :auto-upload="false"
              :show-file-list="false"
              :before-upload="(file) => $emit('select-doc-file', file)"
              accept=".txt,.md,.markdown,.csv,.json,.log,.pdf,.doc,.docx,.ppt,.pptx"
            >
              <el-button size="small">添加文档</el-button>
            </el-upload>
            <span class="doc-tip">可上传 txt/md/csv/json/log/pdf/doc/docx/ppt/pptx，系统会并入分析内容。</span>
          </div>
          <div v-if="docFiles.length" class="doc-list">
            <el-tag
              v-for="(f, i) in docFiles"
              :key="`${f.name}-${i}`"
              closable
              class="doc-tag"
              @close="$emit('remove-doc', i)"
            >
              {{ f.name }}
            </el-tag>
          </div>
        </el-form-item>
      </el-form>
      <div class="toolbar">
        <el-button type="primary" :loading="loading" @click="$emit('submit-product-info')">把资料送进对话</el-button>
        <el-button type="success" :loading="loading" @click="$emit('direct-analyze')">生成分析报告</el-button>
        <el-button type="warning" :loading="loading" @click="$emit('direct-optimize')">生成平台动作</el-button>
        <el-button :loading="loading" @click="$emit('export-deliverable')">导出交付</el-button>
      </div>
    </el-card>
  </el-card>
</template>

<style scoped>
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

.steps {
  margin-bottom: 4px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.doc-upload-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.doc-tip {
  font-size: 12px;
  color: #64748b;
}

.doc-list {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.doc-tag {
  margin-right: 0;
}
</style>
