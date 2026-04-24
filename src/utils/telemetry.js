function nowIso() {
  return new Date().toISOString()
}

function safePayload(payload) {
  try {
    return JSON.parse(JSON.stringify(payload || {}))
  } catch (_e) {
    return {}
  }
}

export function trackEvent(eventName, payload = {}) {
  const normalizedPayload = {
    sessionId: payload.sessionId ?? null,
    stage: payload.stage ?? null,
    result: payload.result ?? null,
    errorCode: payload.errorCode ?? null,
    latencyMs: payload.latencyMs ?? null,
    ...safePayload(payload),
  }
  const event = {
    eventName,
    timestamp: nowIso(),
    payload: normalizedPayload,
  }
  console.info('[geo-telemetry]', event)
  const base = import.meta.env.VITE_API_BASE_URL || '/api/geo'
  const endpoint = `${base}/metrics/events`
  try {
    const body = JSON.stringify(event)
    const headers = { 'Content-Type': 'application/json' }
    const key = import.meta.env.VITE_GEO_API_KEY
    if (key) {
      const headerName = import.meta.env.VITE_GEO_API_KEY_HEADER || 'X-API-Key'
      headers[headerName] = key
    }
    fetch(endpoint, {
      method: 'POST',
      headers,
      body,
      keepalive: true,
    }).catch(() => {})
  } catch (_e) {
    // 埋点不上报不应影响主流程
  }
}
