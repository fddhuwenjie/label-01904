<template>
  <div class="settings-page">
    <el-row :gutter="20">
      <el-col :span="12">
        <div class="card">
          <div class="card-header">
            <span class="card-title">数据备份</span>
          </div>
          <div class="card-body">
            <p class="desc">将系统数据导出为JSON文件，包含文件、柜子、用户等数据。</p>
            <el-button type="primary" @click="handleBackup" :loading="backupLoading">
              <el-icon><Download /></el-icon>下载备份
            </el-button>
          </div>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="card">
          <div class="card-header">
            <span class="card-title">数据恢复</span>
          </div>
          <div class="card-body">
            <p class="desc">从备份文件恢复数据，将覆盖现有数据，请谨慎操作。</p>
            <el-upload
              :show-file-list="false"
              :before-upload="handleRestore"
              accept=".json"
            >
              <el-button type="warning">
                <el-icon><Upload /></el-icon>选择备份文件
              </el-button>
            </el-upload>
          </div>
        </div>
      </el-col>
    </el-row>

    <div class="card" style="margin-top: 20px">
      <div class="card-header">
        <span class="card-title">系统信息</span>
      </div>
      <div class="card-body">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="系统名称">文件柜位置检索系统</el-descriptions-item>
          <el-descriptions-item label="版本号">1.0.0</el-descriptions-item>
          <el-descriptions-item label="后端服务">Node.js + Express + MySQL</el-descriptions-item>
          <el-descriptions-item label="前端框架">Vue3 + Element Plus</el-descriptions-item>
          <el-descriptions-item label="文件总数">{{ stats.totalFiles || 0 }}</el-descriptions-item>
          <el-descriptions-item label="柜子总数">{{ stats.totalCabinets || 0 }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { uploadApi, statisticsApi } from '../api'

const backupLoading = ref(false)
const stats = ref({})

const fetchStats = async () => {
  try {
    const res = await statisticsApi.get()
    if (res.code === 0) {
      stats.value = res.data
    }
  } catch (error) {
    console.error(error)
  }
}

const handleBackup = async () => {
  backupLoading.value = true
  try {
    const res = await uploadApi.backup()
    const url = URL.createObjectURL(res)
    const a = document.createElement('a')
    a.href = url
    a.download = `backup_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    ElMessage.success('备份成功')
  } catch (error) {
    ElMessage.error('备份失败')
  } finally {
    backupLoading.value = false
  }
}

const handleRestore = async (file) => {
  try {
    await ElMessageBox.confirm(
      '恢复数据将覆盖现有数据，此操作不可逆，是否继续？',
      '警告',
      { type: 'warning', confirmButtonText: '确定恢复', cancelButtonText: '取消' }
    )
    
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result)
        // 这里可以调用恢复API
        ElMessage.success('数据恢复功能需要后端支持，请联系管理员')
      } catch (error) {
        ElMessage.error('备份文件格式错误')
      }
    }
    reader.readAsText(file)
  } catch {
    // 用户取消
  }
  return false
}

onMounted(fetchStats)
</script>

<style scoped>
.card-body {
  padding: 20px 0 0;
}

.desc {
  color: #6b7280;
  font-size: 14px;
  margin-bottom: 16px;
}
</style>
