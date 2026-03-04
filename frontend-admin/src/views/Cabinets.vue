<template>
  <div class="cabinets-page">
    <div class="card">
      <div class="card-header">
        <span class="card-title">柜子管理</span>
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>新增柜子
        </el-button>
      </div>

      <div class="search-bar">
        <el-select v-model="searchForm.room" placeholder="房间" clearable style="width: 150px" @change="fetchList">
          <el-option v-for="r in rooms" :key="r.room" :label="`${r.building} ${r.floor} ${r.room}`" :value="r.room" />
        </el-select>
      </div>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="cabinet_no" label="柜子编号" width="120" />
        <el-table-column prop="name" label="名称" width="150" />
        <el-table-column label="位置" min-width="200">
          <template #default="{ row }">
            {{ row.building }} {{ row.floor }} {{ row.room }} - {{ row.location }}
          </template>
        </el-table-column>
        <el-table-column label="规格" width="100">
          <template #default="{ row }">
            {{ row.layers }}层 × {{ row.columns }}列
          </template>
        </el-table-column>
        <el-table-column label="文件数" width="100">
          <template #default="{ row }">
            <el-tag>{{ row.file_count || 0 }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="借出" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.borrowed_count" type="warning">{{ row.borrowed_count }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="颜色" width="80">
          <template #default="{ row }">
            <div class="color-block" :style="{ background: row.color }"></div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '正常' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="primary" link @click="handleQrcode(row)">二维码</el-button>
            <el-popconfirm title="确定删除?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="danger" link>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        layout="total, prev, pager, next"
        @change="fetchList"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑柜子' : '新增柜子'" width="640px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="柜子编号" prop="cabinet_no">
              <el-input v-model="form.cabinet_no" :disabled="!!editingId" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="建筑">
              <el-input v-model="form.building" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="楼层">
              <el-input v-model="form.floor" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="房间">
              <el-input v-model="form.room" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="位置描述">
              <el-input v-model="form.location" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="层数">
              <el-input-number v-model="form.layers" :min="1" :max="20" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="每层列数">
              <el-input-number v-model="form.columns" :min="1" :max="10" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="布局行">
              <el-input-number v-model="form.row_index" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="布局列">
              <el-input-number v-model="form.col_index" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="显示颜色">
              <el-color-picker v-model="form.color" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="描述">
          <el-input v-model="form.description" placeholder="请输入描述信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="qrcodeVisible" title="柜子二维码" width="400px">
      <div class="qrcode-container">
        <img :src="qrcodeUrl" alt="二维码" />
        <p>{{ currentCabinet?.cabinet_no }}</p>
        <p>{{ currentCabinet?.name }}</p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { cabinetApi } from '../api'

const loading = ref(false)
const submitting = ref(false)
const list = ref([])
const rooms = ref([])
const dialogVisible = ref(false)
const qrcodeVisible = ref(false)
const qrcodeUrl = ref('')
const currentCabinet = ref(null)
const editingId = ref(null)
const formRef = ref()

const searchForm = reactive({ room: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const form = reactive({
  cabinet_no: '', name: '', location: '', room: '', floor: '', building: '',
  layers: 5, columns: 3, row_index: 0, col_index: 0, color: '#409EFF',
  description: '', status: 1
})

const rules = {
  cabinet_no: [{ required: true, message: '请输入柜子编号', trigger: 'blur' }],
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }]
}

const fetchList = async () => {
  loading.value = true
  try {
    const res = await cabinetApi.getList({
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

const fetchRooms = async () => {
  const res = await cabinetApi.getRooms()
  rooms.value = res.data || []
}

const handleAdd = () => {
  editingId.value = null
  Object.assign(form, {
    cabinet_no: '', name: '', location: '', room: '', floor: '', building: '',
    layers: 5, columns: 3, row_index: 0, col_index: 0, color: '#409EFF',
    description: '', status: 1
  })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  editingId.value = row.id
  Object.assign(form, row)
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const api = editingId.value ? cabinetApi.update(editingId.value, form) : cabinetApi.create(form)
    const res = await api
    if (res.code === 0) {
      ElMessage.success(editingId.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      fetchList()
      fetchRooms()
    }
  } catch (error) {
    ElMessage.error(error?.message || error?.msg || '操作失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id) => {
  try {
    const res = await cabinetApi.delete(id)
    if (res.code === 0) {
      ElMessage.success('删除成功')
      fetchList()
    }
  } catch (error) {
    ElMessage.error(error.message)
  }
}

const handleQrcode = async (row) => {
  currentCabinet.value = row
  const res = await cabinetApi.generateQrcode(row.id)
  if (res.code === 0) {
    qrcodeUrl.value = res.data.qrcode
    qrcodeVisible.value = true
  }
}

onMounted(() => {
  fetchList()
  fetchRooms()
})
</script>

<style scoped>
.color-block {
  width: 24px;
  height: 24px;
  border-radius: 4px;
}

.qrcode-container {
  text-align: center;
}

.qrcode-container img {
  width: 200px;
  height: 200px;
}

.qrcode-container p {
  margin: 8px 0;
  color: #374151;
}
</style>
