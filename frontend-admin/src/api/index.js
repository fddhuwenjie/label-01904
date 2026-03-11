import axios from 'axios'
import { useUserStore } from '../stores/user'
import router from '../router'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

api.interceptors.request.use(config => {
  const userStore = useUserStore()
  if (userStore.token) {
    config.headers.Authorization = `Bearer ${userStore.token}`
  }
  return config
})

api.interceptors.response.use(
  response => response.data,
  error => {
    const url = error.config?.url || ''
    // 登录接口的 401 不触发自动登出，由页面自行处理错误提示
    if (error.response?.status === 401 && !url.includes('/auth/login')) {
      const userStore = useUserStore()
      userStore.logout()
      router.push('/login')
    }
    return Promise.reject(error.response?.data || error)
  }
)

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  getUsers: (params) => api.get('/auth/users', { params })
}

export const fileApi = {
  getList: (params) => api.get('/files', { params }),
  search: (params) => api.get('/files/search', { params }),
  getById: (id) => api.get(`/files/${id}`),
  create: (data) => api.post('/files', data),
  update: (id, data) => api.put(`/files/${id}`, data),
  delete: (id) => api.delete(`/files/${id}`),
  generateQrcode: (id) => api.post(`/files/${id}/qrcode`),
  getDepartments: () => api.get('/files/meta/departments'),
  getCategories: () => api.get('/files/meta/categories')
}

export const cabinetApi = {
  getList: (params) => api.get('/cabinets', { params }),
  getLayout: (params) => api.get('/cabinets/layout', { params }),
  getById: (id) => api.get(`/cabinets/${id}`),
  create: (data) => api.post('/cabinets', data),
  update: (id, data) => api.put(`/cabinets/${id}`, data),
  delete: (id) => api.delete(`/cabinets/${id}`),
  generateQrcode: (id) => api.post(`/cabinets/${id}/qrcode`),
  getRooms: () => api.get('/cabinets/meta/rooms')
}

export const statisticsApi = {
  get: () => api.get('/statistics'),
  getCabinetUsage: () => api.get('/statistics/cabinet-usage'),
  getCategoryStats: () => api.get('/statistics/category-stats')
}

export const logApi = {
  getList: (params) => api.get('/logs', { params })
}

export const uploadApi = {
  importFiles: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/upload/import-files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  exportFiles: (params) => api.get('/upload/export-files', { params, responseType: 'blob' }),
  downloadTemplate: () => api.get('/upload/template', { responseType: 'blob' }),
  backup: () => api.get('/upload/backup', { responseType: 'blob' })
}

export default api
