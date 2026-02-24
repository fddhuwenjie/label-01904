const app = getApp()
import Toast from '@vant/weapp/toast/toast'
import Dialog from '@vant/weapp/dialog/dialog'

Page({
  data: {
    loading: false,
    list: [],
    showEditPopup: false,
    editMode: 'add',
    editForm: {},
    saving: false
  },

  onLoad: function() {
    this.fetchList()
  },

  fetchList: function() {
    var that = this
    this.setData({ loading: true })
    app.request({ url: '/cabinets' }).then(function(res) {
      if (res.code === 0) {
        that.setData({ list: res.data.list || [] })
      }
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  viewCabinet: function(e) {
    var id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/cabinet-detail/cabinet-detail?id=' + id })
  },

  addCabinet: function() {
    this.setData({
      editMode: 'add',
      editForm: { layers: 5 },
      showEditPopup: true
    })
  },

  editCabinet: function(e) {
    var item = e.currentTarget.dataset.item
    this.setData({
      editMode: 'edit',
      editForm: Object.assign({}, item),
      showEditPopup: true
    })
  },

  closeEditPopup: function() {
    this.setData({ showEditPopup: false })
  },

  onFieldChange: function(e) {
    var field = e.currentTarget.dataset.field
    var value = e.detail
    var editForm = this.data.editForm
    editForm[field] = value
    this.setData({ editForm: editForm })
  },

  saveCabinet: function() {
    var that = this
    var form = this.data.editForm
    if (!form.cabinet_no || !form.layers) {
      Toast('请填写必填项')
      return
    }

    this.setData({ saving: true })
    var url = this.data.editMode === 'add' ? '/cabinets' : '/cabinets/' + form.id
    var method = this.data.editMode === 'add' ? 'POST' : 'PUT'

    app.request({ url: url, method: method, data: form }).then(function(res) {
      if (res.code === 0) {
        Toast.success('保存成功')
        that.setData({ showEditPopup: false })
        that.fetchList()
      } else {
        Toast.fail(res.message || '保存失败')
      }
    }).finally(function() {
      that.setData({ saving: false })
    })
  },

  deleteCabinet: function(e) {
    var that = this
    var item = e.currentTarget.dataset.item
    Dialog.confirm({
      title: '确认删除',
      message: '确定要删除柜子 ' + item.cabinet_no + ' 吗？'
    }).then(function() {
      app.request({ url: '/cabinets/' + item.id, method: 'DELETE' }).then(function(res) {
        if (res.code === 0) {
          Toast.success('删除成功')
          that.fetchList()
        } else {
          Toast.fail(res.message || '删除失败')
        }
      })
    }).catch(function() {})
  }
})
