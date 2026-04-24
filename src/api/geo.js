import http from './http'

export const chatApi = {
  send: (payload) => http.post('/chat', payload),
  action: (payload) => http.post('/chat/action', payload),
}

export const analyzeApi = {
  analyze: (payload) => http.post('/analyze', payload),
}

export const optimizeApi = {
  generate: (payload) => http.post('/optimize', payload),
}

export const reportApi = {
  export: (sessionId) => http.post(`/report/${sessionId}`),
  updateTask: (sessionId, payload) => http.post(`/report/${sessionId}/task`, payload),
}

export const sessionApi = {
  get: (sessionId) => http.get(`/session/${sessionId}`),
}

export const documentApi = {
  extract: (file) => {
    const form = new FormData()
    form.append('file', file)
    return http.post('/document/extract', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export const metricsApi = {
  getEvents: () => http.get('/metrics/events'),
  getKpi: () => http.get('/metrics/kpi'),
}
