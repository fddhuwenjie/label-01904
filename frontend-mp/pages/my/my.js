const app = getApp()

Page({
  data: {
    userInfo: null,
    isAdmin: false,
    showAboutPopup: false,
    showAdminLoginPopup: false,
    adminUsername: '',
    adminPassword: '',
    loginLoading: false,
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
    var isAdmin = userInfo && (userInfo.role === 'admin' || userInfo.role === 'manager')
    this.setData({ 
      userInfo: userInfo || null,
      isAdmin: isAdmin
    })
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

  // 管理功能入口
  goFileManage: function() {
    wx.navigateTo({ url: '/pages/file-manage/file-manage' })
  },

  goBatchImport: function() {
    wx.navigateTo({ url: '/pages/batch-import/batch-import' })
  },

  goDataBackup: function() {
    wx.navigateTo({ url: '/pages/data-backup/data-backup' })
  },

  goCabinetManage: function() {
    wx.navigateTo({ url: '/pages/cabinet-manage/cabinet-manage' })
  },

  goOperationLogs: function() {
    wx.navigateTo({ url: '/pages/operation-logs/operation-logs' })
  },

  clearCache: function() {
    var that = this
    wx.showModal({
      title: '提示',
      content: '确定要清除所有缓存数据吗？',
      success: function(res) {
        if (res.confirm) {
          wx.clearStorageSync()
          that.setData({ userInfo: null, isAdmin: false })
          app.globalData.token = ''
          app.globalData.userInfo = null
          wx.showToast({ title: '已清除', icon: 'success' })
        }
      }
    })
  },

  logout: function() {
    var that = this
    wx.showModal({
      title: '退出登录',
      content: '确定要退出当前账号吗？',
      success: function(res) {
        if (res.confirm) {
          wx.removeStorageSync('token')
          wx.removeStorageSync('userInfo')
          app.globalData.token = ''
          app.globalData.userInfo = null
          that.setData({ userInfo: null, isAdmin: false })
          wx.showToast({ title: '已退出', icon: 'success' })
        }
      }
    })
  },

  showAbout: function() {
    this.setData({ showAboutPopup: true })
  },

  closeAbout: function() {
    this.setData({ showAboutPopup: false })
  },

  // 管理员登录相关
  showAdminLogin: function() {
    this.setData({ 
      showAdminLoginPopup: true,
      adminUsername: '',
      adminPassword: ''
    })
  },

  closeAdminLogin: function() {
    this.setData({ showAdminLoginPopup: false })
  },

  onUsernameInput: function(e) {
    this.setData({ adminUsername: e.detail.value })
  },

  onPasswordInput: function(e) {
    this.setData({ adminPassword: e.detail.value })
  },

  doAdminLogin: function() {
    var that = this
    var username = this.data.adminUsername
    var password = this.data.adminPassword

    if (!username || !password) {
      wx.showToast({ title: '请输入账号和密码', icon: 'none' })
      return
    }

    this.setData({ loginLoading: true })

    app.request({
      url: '/auth/login',
      method: 'POST',
      data: { username: username, password: password }
    }).then(function(res) {
      if (res.code === 0) {
        app.globalData.token = res.data.token
        app.globalData.userInfo = res.data.user
        wx.setStorageSync('token', res.data.token)
        wx.setStorageSync('userInfo', res.data.user)
        that.setData({ showAdminLoginPopup: false })
        that.checkLogin()
        wx.showToast({ title: '登录成功', icon: 'success' })
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' })
      }
    }).catch(function(err) {
      wx.showToast({ title: err.message || '登录失败', icon: 'none' })
    }).finally(function() {
      that.setData({ loginLoading: false })
    })
  }
})
