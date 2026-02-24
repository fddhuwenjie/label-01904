App({
  globalData: {
    // 开发环境使用本地地址，生产环境请替换为实际服务器地址
    baseUrl: 'http://localhost:3100/api',
    token: '',
    userInfo: null
  },

  onLaunch() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    if (token) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
    }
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
            this.globalData.token = ''
            wx.removeStorageSync('token')
            reject({ message: '请先登录' })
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
                wx.setStorageSync('token', result.data.token)
                wx.setStorageSync('userInfo', result.data.user)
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
