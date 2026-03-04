const app = getApp()
import Toast from '@vant/weapp/toast/toast'

Page({
  data: {
    exportFiles: true,
    exportCabinets: true,
    exportLogs: false,
    exportFormat: 'xlsx',
    exporting: false,
    exportHistory: []
  },

  onLoad: function() {
    this.loadExportHistory()
  },

  loadExportHistory: function() {
    var history = wx.getStorageSync('exportHistory') || []
    this.setData({ exportHistory: history })
  },

  onFilesChange: function(e) {
    this.setData({ exportFiles: e.detail })
  },

  onCabinetsChange: function(e) {
    this.setData({ exportCabinets: e.detail })
  },

  onLogsChange: function(e) {
    this.setData({ exportLogs: e.detail })
  },

  onFormatChange: function(e) {
    this.setData({ exportFormat: e.detail })
  },

  onFormatClick: function(e) {
    var name = e.currentTarget.dataset.name
    this.setData({ exportFormat: name })
  },

  startExport: function() {
    var that = this
    if (!this.data.exportFiles && !this.data.exportCabinets && !this.data.exportLogs) {
      Toast('请至少选择一项导出内容')
      return
    }

    this.setData({ exporting: true })
    var baseUrl = app.globalData.baseUrl
    var token = wx.getStorageSync('token')

    var params = [
      'files=' + (this.data.exportFiles ? '1' : '0'),
      'cabinets=' + (this.data.exportCabinets ? '1' : '0'),
      'logs=' + (this.data.exportLogs ? '1' : '0'),
      'format=' + this.data.exportFormat
    ].join('&')

    wx.downloadFile({
      url: baseUrl + '/files/export?' + params,
      header: { Authorization: 'Bearer ' + token },
      success: function(res) {
        if (res.statusCode === 200) {
          // 保存到导出历史
          var history = wx.getStorageSync('exportHistory') || []
          var now = new Date()
          var ext = that.data.exportFormat === 'xlsx' ? 'xlsx' : that.data.exportFormat
          var filename = 'backup_' + now.getFullYear() + (now.getMonth() + 1) + now.getDate() + '.' + ext
          history.unshift({
            id: Date.now(),
            filename: filename,
            time: now.toLocaleString(),
            url: res.tempFilePath
          })
          if (history.length > 10) history = history.slice(0, 10)
          wx.setStorageSync('exportHistory', history)
          that.loadExportHistory()

          wx.openDocument({
            filePath: res.tempFilePath,
            showMenu: true,
            success: function() {
              Toast.success('导出成功')
            }
          })
        } else {
          Toast.fail('导出失败')
        }
      },
      fail: function() {
        Toast.fail('导出失败')
      },
      complete: function() {
        that.setData({ exporting: false })
      }
    })
  },

  redownload: function(e) {
    var url = e.currentTarget.dataset.url
    wx.openDocument({
      filePath: url,
      showMenu: true,
      fail: function() {
        Toast('文件已过期，请重新导出')
      }
    })
  }
})
