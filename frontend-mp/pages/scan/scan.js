const app = getApp()

Page({
  data: {
    showInput: false,
    inputCode: '',
    scanHistory: []
  },

  onLoad: function() {
    this.loadHistory()
  },

  onShow: function() {
    this.loadHistory()
  },

  loadHistory: function() {
    var history = wx.getStorageSync('scanHistory') || []
    this.setData({ scanHistory: history.slice(0, 10) })
  },

  saveHistory: function(type, no) {
    var history = wx.getStorageSync('scanHistory') || []
    var item = {
      type: type,
      no: no,
      time: new Date().toLocaleString('zh-CN')
    }
    // 去重
    var newHistory = []
    for (var i = 0; i < history.length; i++) {
      if (history[i].no !== no) {
        newHistory.push(history[i])
      }
    }
    newHistory.unshift(item)
    newHistory = newHistory.slice(0, 20)
    wx.setStorageSync('scanHistory', newHistory)
    this.loadHistory()
  },

  startScan: function() {
    var that = this
    wx.scanCode({
      onlyFromCamera: false,
      scanType: ['qrCode'],
      success: function(res) {
        try {
          var data = JSON.parse(res.result)
          if (data.type === 'file' && data.file_no) {
            that.saveHistory('file', data.file_no)
            wx.navigateTo({ url: '/pages/file-detail/file-detail?fileNo=' + data.file_no })
          } else if (data.type === 'cabinet' && data.cabinet_no) {
            that.saveHistory('cabinet', data.cabinet_no)
            that.goToCabinet(data.cabinet_no)
          } else {
            wx.showToast({ title: '无效的二维码', icon: 'none' })
          }
        } catch (e) {
          // 尝试作为编号直接搜索
          that.searchCode(res.result)
        }
      },
      fail: function() {
        wx.showToast({ title: '扫码取消', icon: 'none' })
      }
    })
  },

  inputCode: function() {
    this.setData({ showInput: true, inputCode: '' })
  },

  closeInput: function() {
    this.setData({ showInput: false })
  },

  onInputChange: function(e) {
    this.setData({ inputCode: e.detail.value })
  },

  searchByCode: function() {
    var code = this.data.inputCode.trim()
    if (!code) {
      wx.showToast({ title: '请输入编号', icon: 'none' })
      return
    }
    this.closeInput()
    this.searchCode(code)
  },

  searchCode: function(code) {
    var that = this
    wx.showLoading({ title: '查询中...' })
    
    // 先尝试作为文件编号查询
    app.request({ url: '/files/no/' + code }).then(function(res) {
      if (res.code === 0) {
        that.saveHistory('file', code)
        wx.hideLoading()
        wx.navigateTo({ url: '/pages/file-detail/file-detail?fileNo=' + code })
      } else {
        // 文件未找到，再尝试作为柜子编号查询
        app.request({ url: '/cabinets/no/' + code }).then(function(res2) {
          wx.hideLoading()
          if (res2.code === 0) {
            that.saveHistory('cabinet', code)
            wx.navigateTo({ url: '/pages/cabinet-detail/cabinet-detail?id=' + res2.data.id })
          } else {
            wx.showToast({ title: '未找到相关记录', icon: 'none' })
          }
        }).catch(function() {
          wx.hideLoading()
          wx.showToast({ title: '查询失败，请重试', icon: 'none' })
        })
      }
    }).catch(function() {
      wx.hideLoading()
      wx.showToast({ title: '网络异常，请重试', icon: 'none' })
    })
  },

  goToCabinet: function(cabinetNo) {
    var that = this
    app.request({ url: '/cabinets/no/' + cabinetNo }).then(function(res) {
      if (res.code === 0) {
        wx.navigateTo({ url: '/pages/cabinet-detail/cabinet-detail?id=' + res.data.id })
      }
    }).catch(function() {
      wx.showToast({ title: '柜子不存在', icon: 'none' })
    })
  },

  goDetail: function(e) {
    var type = e.currentTarget.dataset.type
    var no = e.currentTarget.dataset.no
    if (type === 'file') {
      wx.navigateTo({ url: '/pages/file-detail/file-detail?fileNo=' + no })
    } else {
      this.goToCabinet(no)
    }
  }
})
