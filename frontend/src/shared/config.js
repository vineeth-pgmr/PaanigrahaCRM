const rawApiUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

export const API_URL = (
  rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`
).replace(/\/+$/, '')
export const BACKEND_BASE_URL = API_URL.replace(/\/api$/, '')
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024
export const TODAY = new Date().toISOString().slice(0, 10)

export const ROLE_LABELS = {
  admin: 'Administrator',
  manager: 'Manager',
  team_leader: 'Team leader',
  employee: 'Employee',
}
