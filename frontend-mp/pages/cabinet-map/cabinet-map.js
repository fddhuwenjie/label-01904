const app = getApp()

Page({
  data: {
    loading: true,
    rooms: [{ label: '全部房间', value: '' }],
    selectedRoom: '',
    selectedRoomLabel: '全部房间',
    cabinets: [],
    layoutRows: [],
    highlightCabinetId: null,
    highlightInfo: null
  },

  onLoad: function() {
    this.fetchRooms()
    this.fetchLayout()
  },

  onShow: function() {
    // 检查是否有高亮信息
    var highlight = app.globalData.highlightCabinet
    if (highlight) {
      this.setData({
        highlightCabinetId: highlight.cabinetId,
        highlightInfo: highlight
      })
      // 清除全局变量
      app.globalData.highlightCabinet = null
      
      // 显示提示
      wx.showToast({
        title: '已定位到 ' + highlight.cabinetNo,
        icon: 'none',
        duration: 2000
      })
    }
    this.fetchLayout()
  },

  fetchRooms: function() {
    var that = this
    app.request({ url: '/cabinets/meta/rooms' }).then(function(res) {
      if (res.code === 0) {
        var rooms = [{ label: '全部房间', value: '' }]
        var data = res.data || []
        for (var i = 0; i < data.length; i++) {
          var r = data[i]
          rooms.push({
            label: (r.building || '') + ' ' + (r.floor || '') + ' ' + (r.room || ''),
            value: r.room
          })
        }
        that.setData({ rooms: rooms })
      }
    }).catch(function(err) {
      console.error(err)
    })
  },

  fetchLayout: function() {
    var that = this
    this.setData({ loading: true })
    
    app.request({
      url: '/cabinets/layout',
      data: { room: this.data.selectedRoom }
    }).then(function(res) {
      if (res.code === 0) {
        var cabinets = res.data.cabinets || []
        var highlightId = that.data.highlightCabinetId
        
        // 标记高亮柜子
        for (var i = 0; i < cabinets.length; i++) {
          cabinets[i].isHighlight = (cabinets[i].id === highlightId)
        }
        
        // 按行分组
        var rowsMap = {}
        for (var i = 0; i < cabinets.length; i++) {
          var c = cabinets[i]
          if (!rowsMap[c.row_index]) {
            rowsMap[c.row_index] = []
          }
          rowsMap[c.row_index].push(c)
        }
        
        var layoutRows = []
        for (var key in rowsMap) {
          var row = rowsMap[key]
          row.sort(function(a, b) { return a.col_index - b.col_index })
          layoutRows.push(row)
        }

        that.setData({ cabinets: cabinets, layoutRows: layoutRows })
      }
    }).catch(function(err) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  onRoomChange: function(e) {
    var index = e.detail.value
    var room = this.data.rooms[index]
    this.setData({
      selectedRoom: room.value,
      selectedRoomLabel: room.label
    })
    this.fetchLayout()
  },

  goCabinetDetail: function(e) {
    var id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/cabinet-detail/cabinet-detail?id=' + id })
  },

  clearHighlight: function() {
    this.setData({
      highlightCabinetId: null,
      highlightInfo: null
    })
    this.fetchLayout()
  }
})
