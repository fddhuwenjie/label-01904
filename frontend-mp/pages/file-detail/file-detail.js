const app = getApp()

Page({
  data: {
    loading: true,
    file: null,
    showQrcodePopup: false,
    qrcodeUrl: '',
    qrcodeLoading: false,
    statusMap: {
      normal: '正常',
      borrowed: '借阅中',
      archived: '已归档',
      destroyed: '已销毁'
    }
  },

  onLoad: function(options) {
    if (options.id) {
      this.fetchFile(options.id)
    } else if (options.fileNo) {
      this.fetchFileByNo(options.fileNo)
    }
  },

  fetchFile: function(id) {
    var that = this
    app.request({ url: '/files/' + id }).then(function(res) {
      if (res.code === 0) {
        that.setData({ file: res.data })
        that.recordViewHistory(res.data)
      }
    }).catch(function(err) {
      wx.showToast({ title: '获取失败', icon: 'none' })
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  fetchFileByNo: function(fileNo) {
    var that = this
    app.request({ url: '/files/no/' + fileNo }).then(function(res) {
      if (res.code === 0) {
        that.setData({ file: res.data })
        that.recordViewHistory(res.data)
      }
    }).catch(function(err) {
      wx.showToast({ title: '文件不存在', icon: 'none' })
      setTimeout(function() { wx.navigateBack() }, 1500)
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  recordViewHistory: function(file) {
    var viewHistory = wx.getStorageSync('viewHistory') || []
    var exists = viewHistory.some(function(item) { return item.id === file.id })
    if (!exists) {
      viewHistory.unshift({
        id: file.id,
        file_no: file.file_no,
        name: file.name,
        time: new Date().toISOString()
      })
      if (viewHistory.length > 50) {
        viewHistory = viewHistory.slice(0, 50)
      }
      wx.setStorageSync('viewHistory', viewHistory)
    }
  },

  copyLocation: function() {
    var file = this.data.file
    if (!file.cabinet_no) {
      wx.showToast({ title: '暂无位置信息', icon: 'none' })
      return
    }

    var text = file.file_no + ' - ' + file.name + '\n位置: ' + file.cabinet_no + ' 第' + file.layer + '层 第' + file.position + '位'
    if (file.building) {
      text += '\n' + (file.building || '') + ' ' + (file.floor || '') + ' ' + (file.room || '')
    }
    
    wx.setClipboardData({
      data: text,
      success: function() {
        wx.showToast({ title: '已复制', icon: 'success' })
      }
    })
  },

  goCabinetMap: function() {
    var file = this.data.file
    if (file.cabinet_id) {
      wx.navigateTo({ url: '/pages/cabinet-detail/cabinet-detail?id=' + file.cabinet_id })
    } else {
      wx.switchTab({ url: '/pages/cabinet-map/cabinet-map' })
    }
  },

  showQrcode: function() {
    var that = this
    this.setData({ showQrcodePopup: true, qrcodeLoading: true })
    
    // 如果已有二维码直接显示
    if (this.data.file.qrcode) {
      this.setData({ qrcodeUrl: this.data.file.qrcode, qrcodeLoading: false })
      return
    }
    
    // 调用接口生成二维码
    app.request({
      url: '/files/' + this.data.file.id + '/qrcode',
      method: 'POST'
    }).then(function(res) {
      if (res.code === 0) {
        that.setData({ qrcodeUrl: res.data.qrcode })
      }
    }).catch(function() {
      wx.showToast({ title: '生成失败', icon: 'none' })
    }).finally(function() {
      that.setData({ qrcodeLoading: false })
    })
  },

  closeQrcode: function() {
    this.setData({ showQrcodePopup: false })
  },

  saveQrcode: function() {
    var that = this
    if (!this.data.qrcodeUrl) return
    
    // base64转临时文件
    var base64Data = this.data.qrcodeUrl.replace(/^data:image\/\w+;base64,/, '')
    var filePath = wx.env.USER_DATA_PATH + '/qrcode_' + Date.now() + '.png'
    
    var fs = wx.getFileSystemManager()
    fs.writeFile({
      filePath: filePath,
      data: base64Data,
      encoding: 'base64',
      success: function() {
        wx.saveImageToPhotosAlbum({
          filePath: filePath,
          success: function() {
            wx.showToast({ title: '已保存到相册', icon: 'success' })
          },
          fail: function(err) {
            if (err.errMsg.indexOf('auth deny') > -1) {
              wx.showModal({
                title: '提示',
                content: '需要授权保存图片到相册',
                success: function(res) {
                  if (res.confirm) {
                    wx.openSetting()
                  }
                }
              })
            } else {
              wx.showToast({ title: '保存失败', icon: 'none' })
            }
          }
        })
      },
      fail: function() {
        wx.showToast({ title: '保存失败', icon: 'none' })
      }
    })
  },

  onShareAppMessage: function() {
    var file = this.data.file
    return {
      title: file.file_no + ' - ' + file.name,
      path: '/pages/file-detail/file-detail?id=' + file.id
    }
  }
})
