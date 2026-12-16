import { API_URL, BACKEND_BASE_URL } from './config'

export function getMediaUrl(url) {
  if (!url) return undefined
  if (
    url.startsWith('blob:')
    || url.startsWith('data:')
    || url.startsWith('http://')
    || url.startsWith('https://')
  ) {
    return url
  }
  const cleanUrl = url.startsWith('/') ? url : `/${url}`
  return BACKEND_BASE_URL ? `${BACKEND_BASE_URL}${cleanUrl}` : cleanUrl
}

export function getErrorMessage(payload) {
  const format = (value) => {
    if (typeof value === 'string') return value
    if (Array.isArray(value)) return value.map(format).filter(Boolean).join(' ')
    if (value && typeof value === 'object') {
      return Object.entries(value)
        .map(([field, message]) => {
          const label = field === 'non_field_errors' ? '' : `${field.replaceAll('_', ' ')}: `
          return `${label}${format(message)}`
        })
        .filter((message) => message.trim())
        .join(' ')
    }
    return value == null ? '' : String(value)
  }
  return format(payload) || 'Something went wrong. Please try again.'
}

export async function parseJsonResponse(response) {
  const text = await response.text()
  if (!text) {
    if (!response.ok) {
      throw new Error(`Server returned error ${response.status} with empty response. Please verify the backend server is running.`)
    }
    return {}
  }
  try {
    return JSON.parse(text)
  } catch {
    if (!response.ok) {
      throw new Error(`Server returned error ${response.status}. Please check the backend console.`)
    }
    throw new Error('Invalid JSON response from server.')
  }
}

export function getStoredEmployee() {
  try {
    return JSON.parse(sessionStorage.getItem('employeeProfile') || 'null')
  } catch {
    return null
  }
}

let tokenRefreshRequest

export async function authenticatedFetch(url, options, { onTokenRefreshed, onSessionExpired }) {
  const request = async (accessToken) => {
    const headers = new Headers(options?.headers || {})
    headers.set('Authorization', `Bearer ${accessToken}`)
    return fetch(url, { ...options, headers })
  }

  const currentAccessToken = sessionStorage.getItem('employeeAccess')
  if (!currentAccessToken) {
    onSessionExpired()
    throw new Error('Your session expired. Please sign in again.')
  }

  const response = await request(currentAccessToken)
  if (response.status !== 401) return response

  const refreshToken = sessionStorage.getItem('employeeRefresh')
  if (!refreshToken) {
    onSessionExpired()
    throw new Error('Your session expired. Please sign in again.')
  }

  if (!tokenRefreshRequest) {
    tokenRefreshRequest = fetch(`${API_URL}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken }),
    }).then(async (refreshResponse) => {
      const data = await refreshResponse.json()
      if (!refreshResponse.ok || !data.access) {
        throw new Error(getErrorMessage(data))
      }
      sessionStorage.setItem('employeeAccess', data.access)
      if (data.refresh) sessionStorage.setItem('employeeRefresh', data.refresh)
      return data.access
    }).finally(() => {
      tokenRefreshRequest = null
    })
  }

  try {
    const refreshedAccessToken = await tokenRefreshRequest
    onTokenRefreshed(refreshedAccessToken)
    return request(refreshedAccessToken)
  } catch {
    onSessionExpired()
    throw new Error('Your session expired. Please sign in again.')
  }
}
