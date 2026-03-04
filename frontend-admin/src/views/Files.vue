<template>
  <div class="files-page">
    <div class="card">
      <div class="card-header">
        <span class="card-title">文件管理</span>
        <div class="header-actions">
          <el-button @click="downloadTemplate">下载模板</el-button>
          <el-upload
            :show-file-list="false"
            :before-upload="handleImport"
            accept=".xlsx,.xls"
          >
            <el-button type="success">批量导入</el-button>
          </el-upload>
          <el-button type="warning" @click="handleExport">导出数据</el-button>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>新增文件
          </el-button>
        </div>
      </div>

      <div class="search-bar">
        <el-input
          v-model="searchForm.keyword"
          placeholder="搜索编号/名称/部门"
          clearable
          style="width: 240px"
          @keyup.enter="fetchList"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-select v-model="searchForm.department" placeholder="部门" clearable style="width: 150px">
          <el-option v-for="d in departments" :key="d" :label="d" :value="d" />
        </el-select>
        <el-select v-model="searchForm.status" placeholder="状态" clearable style="width: 120px">
          <el-option label="正常" value="normal" />
          <el-option label="借阅中" value="borrowed" />
          <el-option label="已归档" value="archived" />
        </el-select>
        <el-button type="primary" @click="fetchList">搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </div>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="file_no" label="文件编号" width="140" />
        <el-table-column prop="name" label="文件名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="department" label="部门" width="120" />
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column label="位置" width="180">
          <template #default="{ row }">
            <span v-if="row.cabinet_no">
              {{ row.cabinet_no }} / 第{{ row.layer }}层 / 第{{ row.position }}位
            </span>
            <span v-else class="text-gray">未分配</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span :class="['status-tag', `status-${row.status}`]">
              {{ statusMap[row.status] }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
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
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        @change="fetchList"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑文件' : '新增文件'" width="640px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="文件编号" prop="file_no">
              <el-input v-model="form.file_no" :disabled="!!editingId" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="文件名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="部门">
              <el-select v-model="form.department" filterable allow-create placeholder="请选择" style="width: 100%">
                <el-option v-for="d in departments" :key="d" :label="d" :value="d" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="分类">
              <el-select v-model="form.category" filterable allow-create placeholder="请选择" style="width: 100%">
                <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="柜子">
              <el-select v-model="form.cabinet_id" placeholder="请选择" clearable style="width: 100%">
                <el-option v-for="c in cabinets" :key="c.id" :label="`${c.cabinet_no} - ${c.name}`" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="盒号">
              <el-input v-model="form.box_no" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="层数">
              <el-input-number v-model="form.layer" :min="1" :max="10" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="位置">
              <el-input-number v-model="form.position" :min="1" :max="10" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="状态">
              <el-select v-model="form.status" style="width: 100%">
                <el-option label="正常" value="normal" />
                <el-option label="借阅中" value="borrowed" />
                <el-option label="已归档" value="archived" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="描述">
              <el-input v-model="form.description" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="qrcodeVisible" title="文件二维码" width="400px">
      <div class="qrcode-container">
        <img :src="qrcodeUrl" alt="二维码" ref="qrcodeImg" />
        <p>{{ currentFile?.file_no }}</p>
        <p>{{ currentFile?.name }}</p>
        <el-button type="primary" @click="downloadQrcode">下载二维码</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { fileApi, cabinetApi, uploadApi } from '../api'

const loading = ref(false)
const submitting = ref(false)
const list = ref([])
const departments = ref([])
const categories = ref([])
const cabinets = ref([])
const dialogVisible = ref(false)
const qrcodeVisible = ref(false)
const qrcodeUrl = ref('')
const currentFile = ref(null)
const editingId = ref(null)
const formRef = ref()

const statusMap = { normal: '正常', borrowed: '借阅中', archived: '已归档', destroyed: '已销毁' }

const searchForm = reactive({ keyword: '', department: '', status: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const form = reactive({
  file_no: '', name: '', department: '', category: '',
  cabinet_id: null, layer: 1, position: 1, box_no: '',
  status: 'normal', description: '', tags: ''
})

const rules = {
  file_no: [{ required: true, message: '请输入文件编号', trigger: 'blur' }],
  name: [{ required: true, message: '请输入文件名称', trigger: 'blur' }]
}

const fetchList = async () => {
  loading.value = true
  try {
    const res = await fileApi.search({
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

const fetchMeta = async () => {
  const [deptRes, catRes, cabRes] = await Promise.all([
    fileApi.getDepartments(),
    fileApi.getCategories(),
    cabinetApi.getList({ pageSize: 100 })
  ])
  departments.value = deptRes.data || []
  categories.value = catRes.data || []
  cabinets.value = cabRes.data?.list || []
}

const resetSearch = () => {
  Object.assign(searchForm, { keyword: '', department: '', status: '' })
  pagination.page = 1
  fetchList()
}

const handleAdd = () => {
  editingId.value = null
  Object.assign(form, {
    file_no: '', name: '', department: '', category: '',
    cabinet_id: null, layer: 1, position: 1, box_no: '',
    status: 'normal', description: '', tags: ''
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
    const payload = {
      file_no: String(form.file_no || '').trim(),
      name: String(form.name || '').trim(),
      department: form.department || undefined,
      category: form.category || undefined,
      cabinet_id: form.cabinet_id || undefined,
      layer: form.layer ?? 1,
      position: form.position ?? 1,
      box_no: form.box_no || undefined,
      status: form.status || 'normal',
      description: form.description || undefined,
      tags: form.tags || undefined
    }
    const api = editingId.value ? fileApi.update(editingId.value, payload) : fileApi.create(payload)
    const res = await api
    if (res.code === 0) {
      ElMessage.success(editingId.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      fetchList()
    }
  } catch (error) {
    ElMessage.error(error?.message || error?.msg || '操作失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id) => {
  try {
    const res = await fileApi.delete(id)
    if (res.code === 0) {
      ElMessage.success('删除成功')
      fetchList()
    }
  } catch (error) {
    ElMessage.error(error.message)
  }
}

const handleQrcode = async (row) => {
  currentFile.value = row
  const res = await fileApi.generateQrcode(row.id)
  if (res.code === 0) {
    qrcodeUrl.value = res.data.qrcode
    qrcodeVisible.value = true
  }
}

const downloadQrcode = () => {
  if (!qrcodeUrl.value || !currentFile.value) return
  
  const link = document.createElement('a')
  link.href = qrcodeUrl.value
  link.download = `${currentFile.value.file_no}_qrcode.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  ElMessage.success('下载成功')
}

const handleImport = async (file) => {
  try {
    const res = await uploadApi.importFiles(file)
    ElMessage.success(res.message)
    fetchList()
  } catch (error) {
    ElMessage.error(error.message)
  }
  return false
}

const downloadTemplate = async () => {
  const res = await uploadApi.downloadTemplate()
  const url = URL.createObjectURL(res)
  const a = document.createElement('a')
  a.href = url
  a.download = 'import_template.xlsx'
  a.click()
}

const handleExport = async () => {
  try {
    const res = await uploadApi.exportFiles(searchForm)
    const url = URL.createObjectURL(res)
    const a = document.createElement('a')
    a.href = url
    a.download = `files_${Date.now()}.xlsx`
    a.click()
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  fetchList()
  fetchMeta()
})
</script>

<style scoped>
.header-actions {
  display: flex;
  gap: 12px;
}

.text-gray {
  color: #9ca3af;
}

.qrcode-container {
  text-align: center;
}

.qrcode-container img {
  width: 200px;
  height: 200px;
  margin-bottom: 16px;
}

.qrcode-container p {
  margin: 8px 0;
  color: #374151;
}

.qrcode-container .el-button {
  margin-top: 16px;
}
</style>
