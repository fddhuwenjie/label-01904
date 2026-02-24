const app = getApp()

Page({
  data: {
    userInfo: null,
    showAboutPopup: false,
    stats: {
      searchCount: 0,
      scanCount: 0,
      viewCount: 0
    },
    roleMap: {
      admin: '管理员',
      manager: '管理者',
      user: '普通用户'
    }
  },

  onLoad: function() {
    this.checkLogin()
  },

  onShow: function() {
    this.checkLogin()
    this.loadStats()
  },

  checkLogin: function() {
    var userInfo = wx.getStorageSync('userInfo')
    this.setData({ userInfo: userInfo || null })
  },

  loadStats: function() {
    var searchHistory = wx.getStorageSync('searchHistory') || []
    var scanHistory = wx.getStorageSync('scanHistory') || []
    var viewHistory = wx.getStorageSync('viewHistory') || []
    
    this.setData({
      stats: {
        searchCount: searchHistory.length,
        scanCount: scanHistory.length,
        viewCount: viewHistory.length
      }
    })
  },

  login: function() {
    var that = this
    wx.showLoading({ title: '登录中...' })
    app.login().then(function() {
      that.checkLogin()
      wx.showToast({ title: '登录成功', icon: 'success' })
    }).catch(function(err) {
      wx.showToast({ title: err.message || '登录失败', icon: 'none' })
    }).finally(function() {
      wx.hideLoading()
    })
  },

  goSearchHistory: function() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

  goScanHistory: function() {
    wx.switchTab({ url: '/pages/scan/scan' })
  },

  clearCache: function() {
    var that = this
    wx.showModal({
      title: '提示',
      content: '确定要清除所有缓存数据吗？',
      success: function(res) {
        if (res.confirm) {
          wx.clearStorageSync()
          that.setData({ userInfo: null })
          app.globalData.token = ''
          app.globalData.userInfo = null
          wx.showToast({ title: '已清除', icon: 'success' })
        }
      }
    })
  },

  showAbout: function() {
    this.setData({ showAboutPopup: true })
  },

  closeAbout: function() {
    this.setData({ showAboutPopup: false })
  }
})
