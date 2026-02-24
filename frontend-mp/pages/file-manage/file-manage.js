const app = getApp()
import Toast from '@vant/weapp/toast/toast'
import Dialog from '@vant/weapp/dialog/dialog'

Page({
  data: {
    keyword: '',
    loading: false,
    list: [],
    showEditPopup: false,
    showCabinetPopup: false,
    editMode: 'add',
    editForm: {},
    cabinets: [],
    cabinetColumns: [],
    saving: false
  },

  onLoad: function() {
    this.fetchList()
    this.fetchCabinets()
  },

  fetchList: function() {
    var that = this
    this.setData({ loading: true })
    app.request({
      url: '/files',
      data: { keyword: this.data.keyword, pageSize: 100 }
    }).then(function(res) {
      if (res.code === 0) {
        that.setData({ list: res.data.list || [] })
      }
    }).finally(function() {
      that.setData({ loading: false })
    })
  },

  fetchCabinets: function() {
    var that = this
    app.request({ url: '/cabinets' }).then(function(res) {
      if (res.code === 0) {
        var cabinets = res.data.list || []
        that.setData({
          cabinets: cabinets,
          cabinetColumns: cabinets.map(function(c) { return c.cabinet_no })
        })
      }
    })
  },

  onKeywordChange: function(e) {
    this.setData({ keyword: e.detail })
  },

  onSearch: function() {
    this.fetchList()
  },

  viewFile: function(e) {
    var id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/file-detail/file-detail?id=' + id })
  },

  addFile: function() {
    this.setData({
      editMode: 'add',
      editForm: { status: 'normal' },
      showEditPopup: true
    })
  },

  editFile: function(e) {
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

  showCabinetPicker: function() {
    this.setData({ showCabinetPopup: true })
  },

  closeCabinetPicker: function() {
    this.setData({ showCabinetPopup: false })
  },

  onCabinetConfirm: function(e) {
    var value = e.detail.value
    var cabinet = this.data.cabinets.find(function(c) { return c.cabinet_no === value })
    var editForm = this.data.editForm
    editForm.cabinet_id = cabinet ? cabinet.id : null
    editForm.cabinet_no = value
    this.setData({ editForm: editForm, showCabinetPopup: false })
  },

  saveFile: function() {
    var that = this
    var form = this.data.editForm
    if (!form.file_no || !form.name) {
      Toast('请填写必填项')
      return
    }

    this.setData({ saving: true })
    var url = this.data.editMode === 'add' ? '/files' : '/files/' + form.id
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

  deleteFile: function(e) {
    var that = this
    var item = e.currentTarget.dataset.item
    Dialog.confirm({
      title: '确认删除',
      message: '确定要删除文件 ' + item.file_no + ' 吗？'
    }).then(function() {
      app.request({ url: '/files/' + item.id, method: 'DELETE' }).then(function(res) {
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
