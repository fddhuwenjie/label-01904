const app = getApp()
import Toast from '@vant/weapp/toast/toast'

// 离线缓存配置
var CACHE_KEY = 'searchResultCache'
var CACHE_EXPIRE = 30 * 60 * 1000 // 30分钟过期

Page({
  data: {
    keyword: '',
    loading: false,
    list: [],
    total: 0,
    page: 1,
    pageSize: 20,
    departments: ['全部'],
    selectedDepartment: '',
    statusList: [
      { label: '全部', value: '' },
      { label: '正常', value: 'normal' },
      { label: '借阅中', value: 'borrowed' },
      { label: '已归档', value: 'archived' }
    ],
    statusColumns: ['全部', '正常', '借阅中', '已归档'],
    selectedStatus: '',
    selectedStatusLabel: '',
    statusMap: {
      normal: '正常',
      borrowed: '借阅中',
      archived: '已归档',
      destroyed: '已销毁'
    },
    searchHistory: [],
    showHistory: true,
    showDeptPicker: false,
    showStatusPicker: false,
    isOfflineResult: false
  },

  onLoad: function(options) {
    this.fetchDepartments()
    this.loadSearchHistory()
    if (options.keyword) {
      this.setData({ keyword: options.keyword, showHistory: false })
      this.search()
    }
  },

  onShow: function() {
    this.loadSearchHistory()
  },

  // 生成缓存key
  getCacheKey: function() {
    return this.data.keyword + '_' + this.data.selectedDepartment + '_' + this.data.selectedStatus
  },

  // 保存搜索结果到缓存
  saveToCache: function(list, total) {
    var cacheKey = this.getCacheKey()
    if (!cacheKey) return
    
    var cache = wx.getStorageSync(CACHE_KEY) || {}
    cache[cacheKey] = {
      list: list,
      total: total,
      timestamp: Date.now()
    }
    // 只保留最近10条缓存
    var keys = Object.keys(cache)
    if (keys.length > 10) {
      var oldest = keys.sort(function(a, b) {
        return cache[a].timestamp - cache[b].timestamp
      })[0]
      delete cache[oldest]
    }
    wx.setStorageSync(CACHE_KEY, cache)
  },

  // 从缓存获取搜索结果
  getFromCache: function() {
    var cacheKey = this.getCacheKey()
    if (!cacheKey) return null
    
    var cache = wx.getStorageSync(CACHE_KEY) || {}
    var cached = cache[cacheKey]
    if (cached && (Date.now() - cached.timestamp < CACHE_EXPIRE)) {
      return cached
    }
    return null
  },

  loadSearchHistory: function() {
    var that = this
    var openid = wx.getStorageSync('openid') || 'default'
    app.request({
      url: '/files/search-history',
      data: { openid: openid }
    }).then(function(res) {
      if (res.code === 0) {
        that.setData({ searchHistory: res.data || [] })
      }
    }).catch(function(err) {
      console.error(err)
    })
  },

  onHistoryTap: function(e) {
    var item = e.currentTarget.dataset.item
    if (item.file_id) {
      wx.navigateTo({ url: '/pages/file-detail/file-detail?id=' + item.file_id })
    } else {
      this.setData({ keyword: item.keyword, showHistory: false })
      this.search()
    }
  },

  clearHistory: function() {
    var that = this
    var openid = wx.getStorageSync('openid') || 'default'
    wx.showModal({
      title: '提示',
      content: '确定要清除搜索历史吗？',
      success: function(res) {
        if (res.confirm) {
          app.request({
            url: '/files/search-history',
            method: 'DELETE',
            data: { openid: openid }
          }).then(function() {
            that.setData({ searchHistory: [] })
            Toast.success('已清除')
          })
        }
      }
    })
  },

  fetchDepartments: function() {
    var that = this
    app.request({ url: '/files/meta/departments' }).then(function(res) {
      if (res.code === 0) {
        that.setData({ departments: ['全部'].concat(res.data || []) })
      }
    }).catch(function(err) {
      console.error(err)
    })
  },

  onKeywordChange: function(e) {
    var keyword = e.detail
    this.setData({ 
      keyword: keyword,
      showHistory: !keyword
    })
  },

  onSearch: function() {
    this.setData({ page: 1, list: [], showHistory: false })
    this.search()
  },

  onCancel: function() {
    wx.navigateBack()
  },

  showDepartmentPicker: function() {
    this.setData({ showDeptPicker: true })
  },

  closeDeptPicker: function() {
    this.setData({ showDeptPicker: false })
  },

  onDepartmentConfirm: function(e) {
    var value = e.detail.value
    var department = value === '全部' ? '' : value
    this.setData({ 
      selectedDepartment: department,
      showDeptPicker: false,
      page: 1,
      list: []
    })
    this.search()
  },

  showStatusPicker: function() {
    this.setData({ showStatusPicker: true })
  },

  closeStatusPicker: function() {
    this.setData({ showStatusPicker: false })
  },

  onStatusConfirm: function(e) {
    var value = e.detail.value
    var statusMap = { '全部': '', '正常': 'normal', '借阅中': 'borrowed', '已归档': 'archived' }
    this.setData({ 
      selectedStatus: statusMap[value] || '',
      selectedStatusLabel: value === '全部' ? '' : value,
      showStatusPicker: false,
      page: 1,
      list: []
    })
    this.search()
  },

  search: function() {
    var that = this
    if (!this.data.keyword && !this.data.selectedDepartment && !this.data.selectedStatus) {
      return
    }

    // 先尝试从缓存获取
    if (this.data.page === 1) {
      var cached = this.getFromCache()
      if (cached) {
        this.setData({
          list: cached.list,
          total: cached.total,
          isOfflineResult: true,
          loading: false
        })
        // 后台静默刷新
        this.silentRefresh()
        return
      }
    }

    this.setData({ loading: true, isOfflineResult: false })
    
    var openid = wx.getStorageSync('openid') || 'default'
    app.request({
      url: '/files/search',
      data: {
        keyword: this.data.keyword,
        department: this.data.selectedDepartment,
        status: this.data.selectedStatus,
        page: this.data.page,
        pageSize: this.data.pageSize
      },
      header: { openid: openid }
    }).then(function(res) {
      if (res.code === 0) {
        var newList = that.data.page === 1 ? res.data.list : that.data.list.concat(res.data.list)
        that.setData({
          list: newList,
          total: res.data.total
        })
        // 缓存第一页结果
        if (that.data.page === 1) {
          that.saveToCache(newList, res.data.total)
        }
      }
    }).catch(function(err) {
      // 网络失败时尝试离线索引搜索
      var offlineResults = app.offlineSearch(that.data.keyword)
      if (offlineResults.length > 0) {
        that.setData({
          list: offlineResults,
          total: offlineResults.length,
          isOfflineResult: true
        })
        Toast('离线模式，显示本地数据')
      } else {
        // 再尝试使用历史缓存
        var cached = that.getFromCache()
        if (cached) {
          that.setData({
            list: cached.list,
            total: cached.total,
            isOfflineResult: true
          })
          Toast('网络不佳，显示缓存结果')
        } else {
          Toast.fail('搜索失败')
        }
      }
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  // 静默刷新缓存
  silentRefresh: function() {
    var that = this
    var openid = wx.getStorageSync('openid') || 'default'
    app.request({
      url: '/files/search',
      data: {
        keyword: this.data.keyword,
        department: this.data.selectedDepartment,
        status: this.data.selectedStatus,
        page: 1,
        pageSize: this.data.pageSize
      },
      header: { openid: openid }
    }).then(function(res) {
      if (res.code === 0) {
        that.setData({
          list: res.data.list,
          total: res.data.total,
          isOfflineResult: false
        })
        that.saveToCache(res.data.list, res.data.total)
      }
    }).catch(function() {
      // 静默刷新失败不提示
    })
  },

  goDetail: function(e) {
    var id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/file-detail/file-detail?id=' + id })
  },

  copyFileLocation: function(e) {
    var item = e.currentTarget.dataset.item
    if (!item.cabinet_no) {
      Toast('暂无位置信息')
      return
    }
    var text = item.file_no + ' - ' + item.name + '\n位置: ' + item.cabinet_no + ' 第' + item.layer + '层 第' + item.position + '位'
    wx.setClipboardData({
      data: text,
      success: function() {
        Toast.success('已复制')
      }
    })
  },

  setShareFile: function(e) {
    var id = e.currentTarget.dataset.id
    this.shareFileId = id
  },

  onShareAppMessage: function() {
    var id = this.shareFileId
    var item = this.data.list.find(function(f) { return f.id === id })
    if (item) {
      return {
        title: item.file_no + ' - ' + item.name,
        path: '/pages/file-detail/file-detail?id=' + item.id
      }
    }
    return {
      title: '文件柜位置检索系统',
      path: '/pages/index/index'
    }
  },

  onReachBottom: function() {
    if (this.data.list.length < this.data.total) {
      this.setData({ page: this.data.page + 1 })
      this.search()
    }
  },

  goToCabinetMap: function(e) {
    var item = e.currentTarget.dataset.item
    if (!item.cabinet_id) {
      wx.showToast({ title: '暂无柜位信息', icon: 'none' })
      return
    }
    // 跳转到柜位图并高亮该柜子
    wx.switchTab({
      url: '/pages/cabinet-map/cabinet-map',
      success: function() {
        // 通过全局变量传递高亮信息
        var app = getApp()
        app.globalData.highlightCabinet = {
          cabinetId: item.cabinet_id,
          cabinetNo: item.cabinet_no,
          layer: item.layer,
          position: item.position,
          fileNo: item.file_no
        }
      }
    })
  }
})
