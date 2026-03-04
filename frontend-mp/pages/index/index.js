const app = getApp()
import Toast from '@vant/weapp/toast/toast'

Page({
  data: {
    keyword: '',
    loading: false,
    searchHistory: [],
    stats: {
      totalFiles: 0,
      totalCabinets: 0,
      statusStats: {
        normal: 0,
        borrowed: 0,
        archived: 0
      }
    },
    borrowedFiles: []
  },

  onLoad: function() {
    this.fetchStats()
    this.fetchSearchHistory()
  },

  onShow: function() {
    this.fetchSearchHistory()
  },

  fetchStats: function() {
    var that = this
    that.setData({ loading: true })
    app.request({ url: '/statistics' }).then(function(res) {
      if (res.code === 0) {
        that.setData({
          stats: res.data || that.data.stats,
          borrowedFiles: res.data.borrowedFiles || []
        })
      }
    }).catch(function(err) {
      console.error('获取统计失败:', err)
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  fetchSearchHistory: function() {
    var that = this
    var openid = wx.getStorageSync('openid') || app.globalData.openid
    if (!openid) {
      return
    }
    app.request({
      url: '/files/search-history',
      header: { openid: openid }
    }).then(function(res) {
      if (res.code === 0) {
        that.setData({ searchHistory: (res.data || []).slice(0, 8) })
      }
    }).catch(function(err) {
      console.error('获取搜索历史失败:', err)
    })
  },

  clearHistory: function() {
    var that = this
    var openid = wx.getStorageSync('openid') || app.globalData.openid
    if (!openid) {
      return
    }
    app.request({
      url: '/files/search-history',
      method: 'DELETE',
      header: { openid: openid }
    }).then(function() {
      that.setData({ searchHistory: [] })
      wx.showToast({ title: '已清除', icon: 'success' })
    }).catch(function(err) {
      console.error(err)
    })
  },

  goSearch: function() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

  goScan: function() {
    wx.switchTab({ url: '/pages/scan/scan' })
  },

  goCabinetMap: function() {
    wx.switchTab({ url: '/pages/cabinet-map/cabinet-map' })
  },

  searchByKeyword: function(e) {
    var keyword = e.currentTarget.dataset.keyword
    var fileId = e.currentTarget.dataset.id
    // 如果有文件ID，直接跳转到文件详情
    if (fileId) {
      wx.navigateTo({ url: '/pages/file-detail/file-detail?id=' + fileId })
    } else {
      wx.navigateTo({ url: '/pages/search/search?keyword=' + keyword })
    }
  },

  goFileDetail: function(e) {
    var id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/file-detail/file-detail?id=' + id })
  },

  goBatchImport: function() {
    // 检查权限
    var userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || (userInfo.role !== 'admin' && userInfo.role !== 'manager')) {
      wx.showToast({ title: '需要管理员权限', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/batch-import/batch-import' })
  }
})
