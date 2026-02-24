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
        this.setData({ cabinet, gridLayers })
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
    const file = this.getCellFile(layer, position)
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
