App({
  globalData: {
    // 开发环境使用本地地址，生产环境请替换为实际服务器地址
    baseUrl: 'http://localhost:3100/api',
    token: '',
    userInfo: null,
    openid: '',
    highlightCabinet: null,  // 用于柜位图高亮定位
    offlineIndex: []  // 离线搜索索引
  },

  onLaunch() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    const openid = wx.getStorageSync('openid')
    if (token) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
      this.globalData.openid = openid
    }
    // 启动时同步离线索引
    this.syncOfflineIndex()
  },

  // 同步离线搜索索引
  syncOfflineIndex() {
    var that = this
    // 先加载本地缓存
    var cached = wx.getStorageSync('offlineIndex')
    if (cached && cached.data) {
      this.globalData.offlineIndex = cached.data
    }
    
    // 后台静默更新索引
    this.request({
      url: '/files/index',
      method: 'GET'
    }).then(function(res) {
      if (res.code === 0 && res.data) {
        that.globalData.offlineIndex = res.data
        wx.setStorageSync('offlineIndex', {
          data: res.data,
          timestamp: Date.now()
        })
      }
    }).catch(function() {
      // 静默失败，使用本地缓存
    })
  },

  // 离线搜索
  offlineSearch(keyword) {
    if (!keyword || !this.globalData.offlineIndex.length) {
      return []
    }
    var kw = keyword.toLowerCase()
    return this.globalData.offlineIndex.filter(function(item) {
      return (item.file_no && item.file_no.toLowerCase().indexOf(kw) > -1) ||
             (item.name && item.name.toLowerCase().indexOf(kw) > -1) ||
             (item.department && item.department.toLowerCase().indexOf(kw) > -1)
    }).slice(0, 50)
  },

  request(options) {
    const { url, method = 'GET', data, header = {} } = options
    
    return new Promise((resolve, reject) => {
      wx.request({
        url: this.globalData.baseUrl + url,
        method,
        data,
        header: {
          'Content-Type': 'application/json',
          'Authorization': this.globalData.token ? `Bearer ${this.globalData.token}` : '',
          ...header
        },
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data)
          } else if (res.statusCode === 401) {
            // 登录接口的401直接返回后端错误信息，不清token
            if (url.indexOf('/auth/login') > -1) {
              reject(res.data || { message: '用户名或密码错误' })
            } else {
              this.globalData.token = ''
              wx.removeStorageSync('token')
              reject(res.data || { message: '请先登录' })
            }
          } else {
            reject(res.data)
          }
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  },

  login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            this.request({
              url: '/auth/wxlogin',
              method: 'POST',
              data: { code: res.code }
            }).then(result => {
              if (result.code === 0) {
                this.globalData.token = result.data.token
                this.globalData.userInfo = result.data.user
                this.globalData.openid = result.data.openid
                wx.setStorageSync('token', result.data.token)
                wx.setStorageSync('userInfo', result.data.user)
                wx.setStorageSync('openid', result.data.openid)
                resolve(result.data)
              } else {
                reject(result)
              }
            }).catch(reject)
          } else {
            reject({ message: '登录失败' })
          }
        },
        fail: reject
      })
    })
  }
})
