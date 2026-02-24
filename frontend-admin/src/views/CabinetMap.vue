<template>
  <div class="cabinet-map-page">
    <div class="card">
      <div class="card-header">
        <span class="card-title">柜位图</span>
        <el-select v-model="selectedRoom" placeholder="选择房间" clearable @change="fetchLayout" style="width: 200px">
          <el-option v-for="r in rooms" :key="r.room" :label="`${r.building} ${r.floor} ${r.room}`" :value="r.room" />
        </el-select>
      </div>

      <div class="legend">
        <span class="legend-item"><span class="dot normal"></span>正常</span>
        <span class="legend-item"><span class="dot borrowed"></span>有借出</span>
        <span class="legend-item"><span class="dot empty"></span>空柜</span>
      </div>

      <div class="map-container" v-loading="loading">
        <div v-for="(row, rowIndex) in layoutRows" :key="rowIndex" class="cabinet-row">
          <div
            v-for="cabinet in row"
            :key="cabinet.id"
            class="cabinet-item"
            :style="{ borderColor: cabinet.color }"
            :class="{ 'has-borrowed': cabinet.stats?.borrowed > 0, 'is-empty': cabinet.stats?.total === 0 }"
            @click="showCabinetDetail(cabinet)"
          >
            <div class="cabinet-header" :style="{ background: cabinet.color }">
              {{ cabinet.cabinet_no }}
            </div>
            <div class="cabinet-body">
              <div class="cabinet-name">{{ cabinet.name }}</div>
              <div class="cabinet-stats">
                <span>总: {{ cabinet.stats?.total || 0 }}</span>
                <span v-if="cabinet.stats?.borrowed" class="borrowed">借: {{ cabinet.stats.borrowed }}</span>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-if="!loading && layoutRows.length === 0" description="暂无柜子数据" />
      </div>
    </div>

    <el-drawer v-model="drawerVisible" :title="currentCabinet?.name" size="500px">
      <div v-if="currentCabinet" class="cabinet-detail">
        <div class="detail-info">
          <p><strong>编号:</strong> {{ currentCabinet.cabinet_no }}</p>
          <p><strong>位置:</strong> {{ currentCabinet.building }} {{ currentCabinet.floor }} {{ currentCabinet.room }}</p>
          <p><strong>规格:</strong> {{ currentCabinet.layers }}层 × {{ currentCabinet.columns }}列</p>
        </div>

        <div class="cabinet-grid">
          <div v-for="layer in currentCabinet.layers" :key="layer" class="grid-row">
            <div class="layer-label">第{{ currentCabinet.layers - layer + 1 }}层</div>
            <div
              v-for="col in currentCabinet.columns"
              :key="col"
              class="grid-cell"
              :class="getCellClass(currentCabinet.layers - layer + 1, col)"
              @click="showFileDetail(currentCabinet.layers - layer + 1, col)"
            >
              {{ getCellFile(currentCabinet.layers - layer + 1, col)?.file_no || '-' }}
            </div>
          </div>
        </div>

        <div class="file-list">
          <h4>柜内文件列表</h4>
          <el-table :data="currentCabinet.files" size="small" max-height="300">
            <el-table-column prop="file_no" label="编号" width="120" />
            <el-table-column prop="name" label="名称" show-overflow-tooltip />
            <el-table-column label="位置" width="100">
              <template #default="{ row }">
                {{ row.layer }}层{{ row.position }}位
              </template>
            </el-table-column>
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <span :class="['status-tag', `status-${row.status}`]">
                  {{ statusMap[row.status] }}
                </span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { cabinetApi } from '../api'

const loading = ref(false)
const rooms = ref([])
const cabinets = ref([])
const selectedRoom = ref('')
const drawerVisible = ref(false)
const currentCabinet = ref(null)

const statusMap = { normal: '正常', borrowed: '借阅中', archived: '已归档' }

const layoutRows = computed(() => {
  const rows = {}
  cabinets.value.forEach(c => {
    if (!rows[c.row_index]) rows[c.row_index] = []
    rows[c.row_index].push(c)
  })
  return Object.values(rows).map(row => row.sort((a, b) => a.col_index - b.col_index))
})

const fetchRooms = async () => {
  const res = await cabinetApi.getRooms()
  rooms.value = res.data || []
}

const fetchLayout = async () => {
  loading.value = true
  try {
    const res = await cabinetApi.getLayout({ room: selectedRoom.value })
    if (res.code === 0) {
      cabinets.value = res.data.cabinets
    }
  } finally {
    loading.value = false
  }
}

const showCabinetDetail = async (cabinet) => {
  const res = await cabinetApi.getById(cabinet.id)
  if (res.code === 0) {
    currentCabinet.value = res.data
    drawerVisible.value = true
  }
}

const getCellFile = (layer, position) => {
  return currentCabinet.value?.files?.find(f => f.layer === layer && f.position === position)
}

const getCellClass = (layer, position) => {
  const file = getCellFile(layer, position)
  if (!file) return 'empty'
  return file.status
}

const showFileDetail = (layer, position) => {
  const file = getCellFile(layer, position)
  if (file) {
    console.log('File:', file)
  }
}

onMounted(() => {
  fetchRooms()
  fetchLayout()
})
</script>

<style scoped>
.legend {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  padding: 12px 16px;
  background: #f9fafb;
  border-radius: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #6b7280;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.dot.normal { background: #10b981; }
.dot.borrowed { background: #f59e0b; }
.dot.empty { background: #d1d5db; }

.map-container {
  min-height: 400px;
  padding: 20px;
  background: #f9fafb;
  border-radius: 12px;
}

.cabinet-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.cabinet-item {
  width: 160px;
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s;
  background: white;
}

.cabinet-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
}

.cabinet-item.has-borrowed {
  border-color: #f59e0b;
}

.cabinet-item.is-empty {
  opacity: 0.6;
}

.cabinet-header {
  padding: 8px 12px;
  color: white;
  font-weight: 600;
  text-align: center;
}

.cabinet-body {
  padding: 12px;
}

.cabinet-name {
  font-size: 14px;
  color: #374151;
  margin-bottom: 8px;
}

.cabinet-stats {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: #6b7280;
}

.cabinet-stats .borrowed {
  color: #f59e0b;
}

.detail-info {
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
  margin-bottom: 20px;
}

.detail-info p {
  margin: 8px 0;
  color: #374151;
}

.cabinet-grid {
  margin-bottom: 20px;
}

.grid-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.layer-label {
  width: 60px;
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #6b7280;
}

.grid-cell {
  flex: 1;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.grid-cell.empty {
  background: #f3f4f6;
  color: #9ca3af;
}

.grid-cell.normal {
  background: #dcfce7;
  color: #166534;
}

.grid-cell.borrowed {
  background: #fef3c7;
  color: #92400e;
}

.grid-cell.archived {
  background: #e0e7ff;
  color: #3730a3;
}

.grid-cell:hover {
  transform: scale(1.05);
}

.file-list h4 {
  margin-bottom: 12px;
  color: #374151;
}
</style>
