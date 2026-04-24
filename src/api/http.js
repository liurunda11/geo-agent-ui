import axios from 'axios'
import { ElMessage } from 'element-plus'

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/geo'

function normalizeHttpError(error, fallbackMessage = '网络错误') {
  const status = error?.response?.status
  const responseBody = error?.response?.data
  const apiMessage = error?.response?.data?.message
  const defaultMap = {
    401: '未认证或认证已过期，请检查 API Key。',
    403: '无权限执行该操作，请联系管理员开通权限。',
    404: '请求资源不存在，请刷新后重试。',
    409: '数据已被他人更新，请先刷新后再重试。',
    429: '请求过于频繁，请稍后再试。',
    500: '服务端异常，请稍后重试。',
    502: '网关异常，请稍后重试。',
    503: '服务暂不可用，请稍后重试。',
    504: '服务响应超时，请稍后重试。',
  }
  const message = apiMessage || defaultMap[status] || error?.message || fallbackMessage
  const normalized = new Error(message)
  normalized.status = status
  normalized.code = responseBody?.code
  normalized.data = responseBody?.data
  normalized.raw = error
  return normalized
}

// 创建axios实例
const http = axios.create({
  baseURL,
  timeout: 60000, // 60秒超时，AI调用需要更长时间
})

// 请求拦截器 - 添加统一的loading或token等
http.interceptors.request.use(
  (config) => {
    const key = import.meta.env.VITE_GEO_API_KEY
    if (key) {
      const headerName = import.meta.env.VITE_GEO_API_KEY_HEADER || 'X-API-Key'
      config.headers[headerName] = key
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器 - 统一错误处理
http.interceptors.response.use(
  (response) => {
    const payload = response.data
    if (payload && typeof payload.code !== 'undefined') {
      if (payload.code === 0) {
        return payload.data
      }
      const message = payload.message || '请求失败'
      ElMessage.error(message)
      const appError = new Error(message)
      appError.code = payload.code
      return Promise.reject(appError)
    }
    return payload
  },
  (error) => {
    const normalized = normalizeHttpError(error)
    ElMessage.error(normalized.message)
    return Promise.reject(normalized)
  }
)

export default http