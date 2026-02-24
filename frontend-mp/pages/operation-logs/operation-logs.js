const app = getApp()

Page({
  data: {
    logs: [],
    loading: false,
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    actionMap: {
      create: '创建',
      update: '更新',
      delete: '删除',
      import: '导入',
      export: '导出',
      login: '登录',
      reminder: '提醒'
    },
    moduleMap: {
      file: '文件',
      cabinet: '柜子',
      user: '用户',
      system: '系统'
    }
  },

  onLoad: function() {
    this.loadLogs()
  },

  onPullDownRefresh: function() {
    this.setData({ page: 1, logs: [], hasMore: true })
    this.loadLogs().then(function() {
      wx.stopPullDownRefresh()
    })
  },

  onReachBottom: function() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({ page: this.data.page + 1 })
      this.loadLogs()
    }
  },

  loadLogs: function() {
    var that = this
    this.setData({ loading: true })

    return app.request({
      url: '/logs',
      data: {
        page: this.data.page,
        pageSize: this.data.pageSize
      }
    }).then(function(res) {
      if (res.code === 0) {
        var newLogs = that.data.page === 1 ? res.data.list : that.data.logs.concat(res.data.list)
        that.setData({
          logs: newLogs,
          total: res.data.total,
          hasMore: newLogs.length < res.data.total
        })
      }
    }).catch(function(err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  formatTime: function(dateStr) {
    if (!dateStr) return ''
    var date = new Date(dateStr)
    var month = (date.getMonth() + 1).toString().padStart(2, '0')
    var day = date.getDate().toString().padStart(2, '0')
    var hours = date.getHours().toString().padStart(2, '0')
    var minutes = date.getMinutes().toString().padStart(2, '0')
    return month + '-' + day + ' ' + hours + ':' + minutes
  }
})
