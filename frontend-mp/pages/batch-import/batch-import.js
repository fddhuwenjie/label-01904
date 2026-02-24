const app = getApp()
import Toast from '@vant/weapp/toast/toast'

Page({
  data: {
    selectedFile: null,
    uploading: false,
    importResult: null
  },

  downloadTemplate: function() {
    var baseUrl = app.globalData.baseUrl
    wx.showLoading({ title: '下载中...' })
    wx.downloadFile({
      url: baseUrl + '/files/template',
      success: function(res) {
        wx.hideLoading()
        if (res.statusCode === 200) {
          var filePath = res.tempFilePath
          // 保存到本地并打开
          wx.openDocument({
            filePath: filePath,
            fileType: 'xlsx',
            showMenu: true,
            success: function() {
              Toast.success('模板已打开')
            },
            fail: function(err) {
              console.log('openDocument fail:', err)
              // 如果打开失败，尝试保存到本地
              wx.saveFile({
                tempFilePath: filePath,
                success: function(saveRes) {
                  Toast.success('已保存到本地')
                },
                fail: function() {
                  Toast.fail('打开失败')
                }
              })
            }
          })
        } else {
          Toast.fail('下载失败')
        }
      },
      fail: function(err) {
        wx.hideLoading()
        console.log('downloadFile fail:', err)
        Toast.fail('下载失败')
      }
    })
  },

  chooseFile: function() {
    var that = this
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['xlsx', 'xls'],
      success: function(res) {
        that.setData({
          selectedFile: res.tempFiles[0],
          importResult: null
        })
      }
    })
  },

  uploadFile: function() {
    var that = this
    if (!this.data.selectedFile) {
      Toast('请先选择文件')
      return
    }

    this.setData({ uploading: true })
    var baseUrl = app.globalData.baseUrl
    var token = wx.getStorageSync('token')

    wx.uploadFile({
      url: baseUrl + '/files/import',
      filePath: this.data.selectedFile.path,
      name: 'file',
      header: { Authorization: 'Bearer ' + token },
      success: function(res) {
        var data = JSON.parse(res.data)
        if (data.code === 0) {
          that.setData({ importResult: data.data })
          Toast.success('导入完成')
        } else {
          Toast.fail(data.message || '导入失败')
        }
      },
      fail: function() {
        Toast.fail('上传失败')
      },
      complete: function() {
        that.setData({ uploading: false })
      }
    })
  }
})
