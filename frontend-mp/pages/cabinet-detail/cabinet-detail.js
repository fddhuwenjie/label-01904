const app = getApp()

Page({
  data: {
    loading: true,
    cabinet: null,
    gridLayers: [],
    showPopup: false,
    selectedFile: null,
    statusMap: {
      normal: '正常',
      borrowed: '借阅中',
      archived: '已归档',
      destroyed: '已销毁'
    }
  },

  onLoad(options) {
    if (options.id) {
      this.fetchCabinet(options.id)
    }
  },

  async fetchCabinet(id) {
    try {
      const res = await app.request({ url: `/cabinets/${id}` })
      if (res.code === 0) {
        const cabinet = res.data
        const gridLayers = []
        for (let i = cabinet.layers; i >= 1; i--) {
          gridLayers.push(i)
        }
        
        // 预处理柜内文件映射，key 为 "layer-position"
        const cellMap = {}
        const files = cabinet.files || []
        files.forEach(function(f) {
          const key = f.layer + '-' + f.position
          cellMap[key] = {
            file_no: f.file_no,
            status: f.status,
            id: f.id,
            name: f.name,
            department: f.department,
            category: f.category
          }
        })
        
        // 构建列数组供 wx:for 使用
        const columnsArr = []
        for (let c = 1; c <= (cabinet.columns || 3); c++) {
          columnsArr.push(c)
        }
        
        this.setData({ cabinet, gridLayers, cellMap, columnsArr })
      }
    } catch (err) {
      wx.showToast({ title: '获取失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  getCellFile(layer, position) {
    const files = this.data.cabinet?.files || []
    return files.find(f => f.layer === layer && f.position === position)
  },

  getCellFileNo(layer, position) {
    const file = this.getCellFile(layer, position)
    return file ? file.file_no : ''
  },

  getCellStatus(layer, position) {
    const file = this.getCellFile(layer, position)
    return file ? file.status : ''
  },

  showFilePopup(e) {
    const { layer, position } = e.currentTarget.dataset
    const key = layer + '-' + position
    const cellData = this.data.cellMap[key]
    // 如果 cellMap 有数据，从完整 files 列表中找到对应文件
    let file = null
    if (cellData) {
      const files = this.data.cabinet?.files || []
      file = files.find(f => f.layer == layer && f.position == position) || cellData
    }
    this.setData({
      showPopup: true,
      selectedFile: file
    })
  },

  closePopup() {
    this.setData({ showPopup: false })
  },

  goFileDetail(e) {
    const id = e.currentTarget.dataset.id
    if (id) {
      this.closePopup()
      wx.navigateTo({ url: `/pages/file-detail/file-detail?id=${id}` })
    }
  }
})
