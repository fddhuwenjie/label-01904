<template>
  <div class="logs-page">
    <div class="card">
      <div class="card-header">
        <span class="card-title">操作日志</span>
      </div>

      <div class="search-bar">
        <el-select v-model="searchForm.action" placeholder="操作类型" clearable style="width: 120px">
          <el-option label="创建" value="create" />
          <el-option label="更新" value="update" />
          <el-option label="删除" value="delete" />
          <el-option label="导入" value="import" />
        </el-select>
        <el-select v-model="searchForm.module" placeholder="模块" clearable style="width: 120px">
          <el-option label="文件" value="file" />
          <el-option label="柜子" value="cabinet" />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          @change="handleDateChange"
        />
        <el-button type="primary" @click="fetchList">搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </div>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="操作人" width="120" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-tag :type="actionTypeMap[row.action]" size="small">
              {{ actionMap[row.action] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="模块" width="80">
          <template #default="{ row }">
            {{ moduleMap[row.module] }}
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容" min-width="200" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP" width="140" />
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        @change="fetchList"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { logApi } from '../api'

const loading = ref(false)
const list = ref([])
const dateRange = ref([])

const actionMap = { create: '创建', update: '更新', delete: '删除', import: '导入' }
const actionTypeMap = { create: 'success', update: 'warning', delete: 'danger', import: 'info' }
const moduleMap = { file: '文件', cabinet: '柜子' }

const searchForm = reactive({ action: '', module: '', start_date: '', end_date: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const fetchList = async () => {
  loading.value = true
  try {
    const res = await logApi.getList({
      ...searchForm,
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    if (res.code === 0) {
      list.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const handleDateChange = (val) => {
  if (val) {
    searchForm.start_date = val[0]
    searchForm.end_date = val[1]
  } else {
    searchForm.start_date = ''
    searchForm.end_date = ''
  }
}

const resetSearch = () => {
  Object.assign(searchForm, { action: '', module: '', start_date: '', end_date: '' })
  dateRange.value = []
  pagination.page = 1
  fetchList()
}

const formatDate = (date) => {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(fetchList)
</script>
