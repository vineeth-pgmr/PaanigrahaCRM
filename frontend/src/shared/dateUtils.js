export const formatSalesDate = (isoDate) => {
  if (!isoDate) return ''
  const [year, month, day] = isoDate.split('-')
  return `${day}-${month}-${year}`
}

export const formatSalesDateTime = (isoDateTime) => {
  if (!isoDateTime) return '—'
  const date = new Date(isoDateTime)
  if (Number.isNaN(date.getTime())) return '—'
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const time = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
  return `${day}-${month}-${year} ${time}`
}

export const formatSalesMonth = (yearMonth) => {
  const [year, month] = yearMonth.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export const parseSalesDate = (displayDate) => {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(displayDate)
  if (!match) return ''
  const [, day, month, year] = match
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  if (
    parsed.getUTCFullYear() !== Number(year)
    || parsed.getUTCMonth() !== Number(month) - 1
    || parsed.getUTCDate() !== Number(day)
  ) return ''
  return `${year}-${month}-${day}`
}

export const calculatePlanExpiry = (saleDate, durationMonths) => {
  if (!saleDate || !durationMonths) return ''
  const [year, month, day] = saleDate.split('-').map(Number)
  const targetMonth = month - 1 + Number(durationMonths)
  const targetYear = year + Math.floor(targetMonth / 12)
  const monthIndex = targetMonth % 12
  const lastDay = new Date(Date.UTC(targetYear, monthIndex + 1, 0)).getUTCDate()
  const expiry = new Date(Date.UTC(targetYear, monthIndex, Math.min(day, lastDay)))
  return expiry.toISOString().slice(0, 10)
}

export function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return ''
  const [year, month, day] = dateOfBirth.split('-').map(Number)
  const today = new Date()
  return today.getFullYear() - year
    - (today.getMonth() + 1 < month
      || (today.getMonth() + 1 === month && today.getDate() < day)
      ? 1
      : 0)
}

export function formatSessionDateTime(value, format) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, format)
}

