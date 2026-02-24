<template>
  <div class="dashboard">
    <el-row :gutter="20" class="stat-row">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon"><el-icon size="32"><Document /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.totalFiles }}</div>
            <div class="stat-label">文件总数</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card success">
          <div class="stat-icon"><el-icon size="32"><Grid /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.totalCabinets }}</div>
            <div class="stat-label">柜子总数</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card warning">
          <div class="stat-icon"><el-icon size="32"><Reading /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.statusStats?.borrowed || 0 }}</div>
            <div class="stat-label">借阅中</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card danger">
          <div class="stat-icon"><el-icon size="32"><Clock /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.expiringFiles?.length || 0 }}</div>
            <div class="stat-label">即将到期</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="16">
        <div class="card">
          <div class="card-header">
            <span class="card-title">部门文件分布</span>
          </div>
          <div ref="chartRef" style="height: 320px"></div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="card">
          <div class="card-header">
            <span class="card-title">文件状态</span>
          </div>
          <div ref="pieChartRef" style="height: 320px"></div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="table-row">
      <el-col :span="12">
        <div class="card table-card">
          <div class="card-header">
            <span class="card-title">借阅中的文件</span>
            <el-button type="primary" link @click="$router.push('/files')">查看全部</el-button>
          </div>
          <el-table :data="stats.borrowedFiles" stripe size="small" :max-height="280">
            <el-table-column prop="file_no" label="编号" width="140" />
            <el-table-column prop="name" label="名称" show-overflow-tooltip />
            <el-table-column prop="borrower" label="借阅人" width="100" />
            <el-table-column prop="borrow_date" label="借阅日期" width="110" />
          </el-table>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="card table-card">
          <div class="card-header">
            <span class="card-title">即将到期文件</span>
          </div>
          <el-table :data="stats.expiringFiles" stripe size="small" :max-height="280">
            <el-table-column prop="file_no" label="编号" width="140" />
            <el-table-column prop="name" label="名称" show-overflow-tooltip />
            <el-table-column prop="expire_date" label="到期日期" width="110" />
            <el-table-column label="剩余天数" width="90">
              <template #default="{ row }">
                <el-tag :type="getDaysType(row.expire_date)" size="small">
                  {{ getDaysLeft(row.expire_date) }}天
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { statisticsApi } from '../api'

const stats = ref({})
const chartRef = ref()
const pieChartRef = ref()

const fetchStats = async () => {
  try {
    const res = await statisticsApi.get()
    if (res.code === 0) {
      stats.value = res.data
      nextTick(() => {
        initChart()
        initPieChart()
      })
    }
  } catch (error) {
    console.error(error)
  }
}

const initChart = () => {
  if (!chartRef.value) return
  const chart = echarts.init(chartRef.value)
  const data = stats.value.departmentStats || []
  
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(d => d.department),
      axisLabel: { rotate: 30 }
    },
    yAxis: { type: 'value' },
    series: [{
      type: 'bar',
      data: data.map(d => d.count),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#3b82f6' },
          { offset: 1, color: '#60a5fa' }
        ]),
        borderRadius: [4, 4, 0, 0]
      }
    }]
  })
}

const initPieChart = () => {
  if (!pieChartRef.value) return
  const chart = echarts.init(pieChartRef.value)
  const statusStats = stats.value.statusStats || {}
  
  const statusMap = {
    normal: { name: '正常', color: '#10b981' },
    borrowed: { name: '借阅中', color: '#f59e0b' },
    archived: { name: '已归档', color: '#6366f1' },
    destroyed: { name: '已销毁', color: '#ef4444' }
  }
  
  const data = Object.entries(statusStats).map(([key, value]) => ({
    name: statusMap[key]?.name || key,
    value,
    itemStyle: { color: statusMap[key]?.color }
  }))
  
  chart.setOption({
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      data,
      label: { formatter: '{b}: {c}' }
    }]
  })
}

const getDaysLeft = (date) => {
  const diff = new Date(date) - new Date()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

const getDaysType = (date) => {
  const days = getDaysLeft(date)
  if (days <= 7) return 'danger'
  if (days <= 14) return 'warning'
  return 'info'
}

onMounted(fetchStats)
</script>

<style scoped>
.stat-row {
  margin-bottom: 20px;
}

.stat-card {
  background: linear-gradient(135deg, #2563eb 0%, #3b82f6 100%);
  border-radius: 16px;
  padding: 24px;
  color: white;
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-card.success {
  background: linear-gradient(135deg, #059669 0%, #10b981 100%);
}

.stat-card.warning {
  background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%);
}

.stat-card.danger {
  background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%);
}

.stat-icon {
  width: 64px;
  height: 64px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
  margin-top: 4px;
}

.table-row {
  margin-top: 20px;
}

.table-card {
  height: 360px;
  display: flex;
  flex-direction: column;
}

.table-card .el-table {
  flex: 1;
}
</style>
