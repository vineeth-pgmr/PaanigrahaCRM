import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Snackbar,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined'
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Groups2OutlinedIcon from '@mui/icons-material/Groups2Outlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined'
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded'
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined'
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import './App.css'

const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api')
  .replace(/\/$/, '')
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const TODAY = new Date().toISOString().slice(0, 10)
const ROLE_LABELS = {
  admin: 'Administrator',
  manager: 'Manager',
  team_leader: 'Team leader',
  employee: 'Employee',
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return ''
  const [year, month, day] = dateOfBirth.split('-').map(Number)
  const today = new Date()
  return today.getFullYear() - year
    - (today.getMonth() + 1 < month
      || (today.getMonth() + 1 === month && today.getDate() < day)
      ? 1
      : 0)
}

function formatSessionDateTime(value, format) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, format)
}

function getErrorMessage(payload) {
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

function getStoredEmployee() {
  try {
    return JSON.parse(sessionStorage.getItem('employeeProfile') || 'null')
  } catch {
    return null
  }
}

let tokenRefreshRequest

async function authenticatedFetch(url, options, { onTokenRefreshed, onSessionExpired }) {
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

function App() {
  const isAdminLogin = window.location.pathname === '/admin'
    || window.location.pathname === '/admin-login'
  const [token, setToken] = useState(() => sessionStorage.getItem('employeeAccess'))
  const [currentEmployee, setCurrentEmployee] = useState(getStoredEmployee)
  const [employees, setEmployees] = useState([])
  const [disabledEmployees, setDisabledEmployees] = useState([])
  const [deletedEmployees, setDeletedEmployees] = useState([])
  const [officeLocationFilter, setOfficeLocationFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [loginHistoryFromDate, setLoginHistoryFromDate] = useState('')
  const [loginHistoryToDate, setLoginHistoryToDate] = useState('')
  const [loginHistory, setLoginHistory] = useState([])
  const [loginHistoryLoading, setLoginHistoryLoading] = useState(false)
  const [employeeActivityFromDate, setEmployeeActivityFromDate] = useState('')
  const [employeeActivityToDate, setEmployeeActivityToDate] = useState('')
  const [employeeActivity, setEmployeeActivity] = useState([])
  const [employeeActivityLoading, setEmployeeActivityLoading] = useState(false)
  const [directoryAscending, setDirectoryAscending] = useState(true)
  const [organizationOptions, setOrganizationOptions] = useState({
    office_locations: [],
    departments: [],
  })
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeWorkspaceSection, setActiveWorkspaceSection] = useState('dashboard')
  const [employeeBeingEdited, setEmployeeBeingEdited] = useState(null)
  const [employeeBeingViewed, setEmployeeBeingViewed] = useState(null)
  const [employeeBeingPasswordReset, setEmployeeBeingPasswordReset] = useState(null)
  const [employeeBeingDeleted, setEmployeeBeingDeleted] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const imagePreviewUrl = useRef('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState({ open: false, message: '', severity: 'success' })
  const [showPassword, setShowPassword] = useState(false)
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [createDateOfBirth, setCreateDateOfBirth] = useState('')
  const [createDateOfJoining, setCreateDateOfJoining] = useState('')
  const [createDateOfLeaving, setCreateDateOfLeaving] = useState('')
  const [profileMenuAnchor, setProfileMenuAnchor] = useState(null)
  const [employeeManagementMenuAnchor, setEmployeeManagementMenuAnchor] = useState(null)
  const [createEmployeeOpen, setCreateEmployeeOpen] = useState(false)
  const [organizationOptionsOpen, setOrganizationOptionsOpen] = useState(false)
  const [optionCategory, setOptionCategory] = useState('office_location')
  const [newOptionName, setNewOptionName] = useState('')

  useEffect(() => () => {
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
  }, [])

  useEffect(() => {
    if (window.location.pathname === '/admin-login') {
      window.history.replaceState(null, '', `/admin${window.location.search}${window.location.hash}`)
    }
  }, [])

  useEffect(() => {
    if (!token) return undefined
    let cancelled = false

    apiFetch(`${API_URL}/auth/me/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) {
          const error = new Error(getErrorMessage(data))
          error.status = response.status
          throw error
        }
        return data
      })
      .then((employee) => {
        if (!cancelled) {
          sessionStorage.setItem('employeeProfile', JSON.stringify(employee))
          setCurrentEmployee(employee)
          if (
            employee.role === 'admin'
            || employee.can_manage_employee_directory
          ) {
            return apiFetch(`${API_URL}/employees/`, {
              headers: { Authorization: `Bearer ${token}` },
            }).then(async (response) => {
              const data = await response.json()
              if (!response.ok) {
                const error = new Error(getErrorMessage(data))
                error.status = response.status
                throw error
              }
              if (!cancelled) setEmployees(data)
            })
          }
          setEmployees([])
        }
        return undefined
      })
      .catch((error) => {
        if (cancelled) return
        if (error.status === 401) {
          clearSession()
        }
        setNotice({
          open: true,
          message: error.status === 401
            ? 'Your session expired. Please sign in again.'
            : error.message || 'Unable to load your profile.',
          severity: 'error',
        })
      })

    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    if (
      !token
      || (
        currentEmployee?.role !== 'admin'
        && !currentEmployee?.can_manage_employee_directory
      )
    ) return undefined
    let cancelled = false
    Promise.all(['disabled', 'deleted'].map((status) =>
      apiFetch(`${API_URL}/employees/?status=${status}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(getErrorMessage(data))
        return data
      }),
    ))
      .then(([disabled, deleted]) => {
        if (cancelled) return
        setDisabledEmployees(disabled)
        setDeletedEmployees(deleted)
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice({
            open: true,
            message: error.message || 'Unable to load employee archives.',
            severity: 'error',
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [token, currentEmployee?.role, currentEmployee?.can_manage_employee_directory])

  useEffect(() => {
    if (!token) {
      return undefined
    }
    let cancelled = false
    apiFetch(`${API_URL}/organization-options/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(getErrorMessage(data))
        if (!cancelled) setOrganizationOptions(data)
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice({
            open: true,
            message: error.message || 'Unable to load organization options.',
            severity: 'error',
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [token])

  function clearSession() {
    sessionStorage.removeItem('employeeAccess')
    sessionStorage.removeItem('employeeRefresh')
    sessionStorage.removeItem('employeeProfile')
    sessionStorage.removeItem('employeeUsername')
    setCurrentEmployee(null)
    setToken(null)
    setEmployees([])
    setDisabledEmployees([])
    setDeletedEmployees([])
    setLoginHistory([])
    setLoginHistoryLoading(false)
    setEmployeeActivity([])
    setEmployeeActivityLoading(false)
    setOrganizationOptions({ office_locations: [], departments: [] })
  }

  const apiFetch = (url, options) => authenticatedFetch(url, options, {
    onTokenRefreshed: setToken,
    onSessionExpired: clearSession,
  })

  useEffect(() => {
    if (
      currentEmployee?.role !== 'admin'
      || activeWorkspaceSection !== 'login-history'
    ) return undefined
    let cancelled = false
    const query = new URLSearchParams()
    if (loginHistoryFromDate) query.set('from_date', loginHistoryFromDate)
    if (loginHistoryToDate) query.set('to_date', loginHistoryToDate)
    apiFetch(`${API_URL}/admin/login-sessions/?${query.toString()}`)
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(getErrorMessage(data))
        return data
      })
      .then((data) => {
        if (!cancelled) setLoginHistory(data)
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice({
            open: true,
            message: error.message || 'Unable to load login history.',
            severity: 'error',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setLoginHistoryLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    currentEmployee?.role,
    activeWorkspaceSection,
    loginHistoryFromDate,
    loginHistoryToDate,
  ])

  useEffect(() => {
    if (
      currentEmployee?.role !== 'admin'
      || activeWorkspaceSection !== 'employee-activity'
    ) return undefined
    let cancelled = false
    const query = new URLSearchParams()
    if (employeeActivityFromDate) query.set('from_date', employeeActivityFromDate)
    if (employeeActivityToDate) query.set('to_date', employeeActivityToDate)
    apiFetch(`${API_URL}/admin/employee-management-events/?${query.toString()}`)
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(getErrorMessage(data))
        return data
      })
      .then((data) => {
        if (!cancelled) setEmployeeActivity(data)
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice({
            open: true,
            message: error.message || 'Unable to load employee activity.',
            severity: 'error',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setEmployeeActivityLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    currentEmployee?.role,
    activeWorkspaceSection,
    employeeActivityFromDate,
    employeeActivityToDate,
  ])

  const showNotice = (message, severity = 'success') => {
    setNotice({ open: true, message, severity })
  }

  const saveToken = (access, refresh, username) => {
    sessionStorage.setItem('employeeAccess', access)
    sessionStorage.setItem('employeeRefresh', refresh)
    sessionStorage.setItem('employeeUsername', username)
    sessionStorage.removeItem('employeeProfile')
    setCurrentEmployee(null)
    setToken(access)
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const endpoint = isAdminLogin ? 'auth/admin/token/' : 'auth/token/'
    setLoading(true)
    try {
      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(formData)),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(data))
      saveToken(data.access, data.refresh, formData.get('username'))
      showNotice(isAdminLogin ? 'Administrator signed in.' : 'You are signed in.')
    } catch (error) {
      showNotice(error.message || 'Unable to sign in.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const closeCreateEmployeeDialog = () => {
    setCreateEmployeeOpen(false)
    setCreateDateOfBirth('')
    setCreateDateOfJoining('')
    setCreateDateOfLeaving('')
  }

  const openCreateEmployeeDialog = () => {
    setCreateDateOfBirth('')
    setCreateDateOfJoining('')
    setCreateDateOfLeaving('')
    setCreateEmployeeOpen(true)
  }

  const handleCreateEmployee = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    if (!selectedImage) formData.delete('profile_picture')
    for (const field of ['date_of_joining', 'date_of_leaving', 'basic_salary']) {
      if (!formData.get(field)) formData.delete(field)
    }
    if (formData.get('password') !== formData.get('confirm_password')) {
      showNotice('Passwords do not match.', 'error')
      return
    }
    if (selectedImage && selectedImage.size > MAX_IMAGE_SIZE) {
      showNotice('Choose an image that is 5 MB or smaller.', 'error')
      return
    }

    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/employees/create/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      const employee = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(employee))

      setEmployees((current) => [
        employee,
        ...current.filter((item) => item.id !== employee.id),
      ])
      form.reset()
      setSelectedImage(null)
      if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
      imagePreviewUrl.current = ''
      setImagePreview('')
      setCreateDateOfBirth('')
      setCreateDateOfJoining('')
      setCreateDateOfLeaving('')
      setCreateEmployeeOpen(false)
      showNotice(`${ROLE_LABELS[employee.role]} ${employee.full_name} created successfully.`)
    } catch (error) {
      showNotice(error.message || 'Unable to create this account.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateEmployee = async (event) => {
    event.preventDefault()
    if (!employeeBeingEdited) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (isAdministrator && employeeBeingEdited) {
      data.can_manage_employee_directory = employeeBeingEdited.can_manage_employee_directory
    }
    if (data.office_location_id === '') data.office_location_id = null
    if (data.department_id === '') data.department_id = null
    if (!data.date_of_leaving) delete data.date_of_leaving
    for (const field of ['date_of_joining', 'basic_salary']) {
      if (data[field] === '') data[field] = null
    }
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/employees/${employeeBeingEdited.id}/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })
      const employee = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(employee))
      setEmployees((current) => current.map((item) =>
        item.id === employee.id ? employee : item,
      ))
      if (employee.username === currentEmployee?.username) {
        sessionStorage.setItem('employeeProfile', JSON.stringify(employee))
        setCurrentEmployee((current) => ({ ...current, ...employee }))
      }
      setEmployeeBeingEdited(null)
      showNotice(`${employee.full_name}'s account was updated.`)
    } catch (error) {
      showNotice(error.message || 'Unable to update this account.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteEmployee = async () => {
    if (!employeeBeingDeleted) return
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/employees/${employeeBeingDeleted.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(getErrorMessage(errorData))
      }
      setEmployees((current) => current.filter(
        (employee) => employee.id !== employeeBeingDeleted.id,
      ))
      setDisabledEmployees((current) => current.filter(
        (employee) => employee.id !== employeeBeingDeleted.id,
      ))
      setDeletedEmployees((current) => [
        ...current.filter((employee) => employee.id !== employeeBeingDeleted.id),
        { ...employeeBeingDeleted, is_active: false, is_deleted: true },
      ])
      showNotice(`${employeeBeingDeleted.full_name}'s account was deleted.`)
      setEmployeeBeingDeleted(null)
    } catch (error) {
      showNotice(error.message || 'Unable to delete this account.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleEmployeeLogin = async (employee) => {
    const isActive = !employee.is_active
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/employees/${employee.id}/login-access/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_active: isActive }),
      })
      const updatedEmployee = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(updatedEmployee))
      if (isActive) {
        setDisabledEmployees((current) => current.filter(
          (item) => item.id !== updatedEmployee.id,
        ))
        setEmployees((current) => [...current, updatedEmployee])
      } else {
        setEmployees((current) => current.filter(
          (item) => item.id !== updatedEmployee.id,
        ))
        setDisabledEmployees((current) => [...current, updatedEmployee])
      }
      showNotice(
        `${employee.full_name}'s login is now ${isActive ? 'enabled' : 'disabled'}.`,
      )
    } catch (error) {
      showNotice(error.message || 'Unable to update login access.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleRestoreEmployee = async (employee) => {
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/employees/${employee.id}/restore/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const restoredEmployee = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(restoredEmployee))
      setDeletedEmployees((current) => current.filter((item) => item.id !== employee.id))
      setEmployees((current) => [...current, restoredEmployee])
      showNotice(`${employee.full_name}'s account was restored and login enabled.`)
    } catch (error) {
      showNotice(error.message || 'Unable to restore this account.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleResetEmployeePassword = async (event) => {
    event.preventDefault()
    if (!employeeBeingPasswordReset) return
    const formData = new FormData(event.currentTarget)
    setLoading(true)
    try {
      const response = await apiFetch(
        `${API_URL}/employees/${employeeBeingPasswordReset.id}/reset-password/`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(Object.fromEntries(formData)),
        },
      )
      const data = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(data))
      setEmployeeBeingPasswordReset(null)
      setShowResetPassword(false)
      showNotice(`Password reset for ${employeeBeingPasswordReset.full_name}.`)
    } catch (error) {
      showNotice(error.message || 'Unable to reset this password.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    setProfileMenuAnchor(null)
    const refresh = sessionStorage.getItem('employeeRefresh')
    let logoutError = null
    if (refresh) {
      try {
        const response = await apiFetch(`${API_URL}/auth/logout/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        })
        if (!response.ok) {
          const data = await response.json()
          throw new Error(getErrorMessage(data))
        }
      } catch (error) {
        logoutError = error
      }
    }
    clearSession()
    setSidebarOpen(false)
    showNotice(
      logoutError
        ? `You have been signed out, but the logout time could not be recorded: ${logoutError.message}`
        : 'You have been signed out.',
      logoutError ? 'error' : 'success',
    )
  }

  const navigateWorkspace = (section) => {
    setActiveWorkspaceSection(section)
    if (section === 'login-history') setLoginHistoryLoading(true)
    if (section === 'employee-activity') setEmployeeActivityLoading(true)
    if (section === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      document.getElementById(
        section === 'login-history'
          ? 'login-history'
          : section === 'employee-activity'
            ? 'employee-activity'
            : 'employees-directory',
      )?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
    if (window.innerWidth <= 720) setSidebarOpen(false)
  }

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
    imagePreviewUrl.current = file ? URL.createObjectURL(file) : ''
    setSelectedImage(file)
    setImagePreview(imagePreviewUrl.current)
  }

  const refreshOrganizationOptions = async () => {
    const response = await apiFetch(`${API_URL}/organization-options/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await response.json()
    if (!response.ok) throw new Error(getErrorMessage(data))
    setOrganizationOptions(data)
  }

  const handleCreateOrganizationOption = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/organization-options/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ category: optionCategory, name: newOptionName }),
      })
      const option = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(option))
      setNewOptionName('')
      await refreshOrganizationOptions()
      showNotice(`${option.name} added.`)
    } catch (error) {
      showNotice(error.message || 'Unable to add this option.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteOrganizationOption = async (option) => {
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/organization-options/${option.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const data = await response.json()
        throw new Error(getErrorMessage(data))
      }
      await refreshOrganizationOptions()
      showNotice(`${option.name} removed.`)
    } catch (error) {
      showNotice(error.message || 'Unable to remove this option.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const allowedRoles = currentEmployee?.can_create_roles || []
  const canManageAccounts = allowedRoles.length > 0
  const isAdministrator = currentEmployee?.role === 'admin'
  const canManageEmployeeDirectory = Boolean(
    isAdministrator || currentEmployee?.can_manage_employee_directory,
  )
  const profileName = currentEmployee?.full_name
    || currentEmployee?.username
    || 'Workspace'
  const profileInitial = profileName.charAt(0).toUpperCase()
  const CreateFormContainer = isAdministrator ? Dialog : Box
  const officeLocationSummaries = organizationOptions.office_locations.map((location) => {
    const locationEmployees = employees.filter(
      (employee) => String(employee.office_location_id || '') === String(location.id),
    )
    return {
      id: location.id,
      name: location.name,
      employeeCount: locationEmployees.length,
      totalSalary: locationEmployees.reduce(
        (total, employee) => total + Number(employee.basic_salary || 0),
        0,
      ),
      departmentCounts: organizationOptions.departments.map((department) => ({
        id: department.id,
        name: department.name,
        count: locationEmployees.filter(
          (employee) => String(employee.department_id || '') === String(department.id),
        ).length,
      })),
      unassignedDepartmentCount: locationEmployees.filter(
        (employee) => !employee.department_id,
      ).length,
    }
  })
  const allLocationsEmployeeCount = officeLocationSummaries.reduce(
    (total, location) => total + location.employeeCount,
    0,
  )
  const allLocationsSalary = officeLocationSummaries.reduce(
    (total, location) => total + location.totalSalary,
    0,
  )
  const formatSalary = (amount) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
  const isAllEmployeesDirectory = (
    activeWorkspaceSection === 'employees' || activeWorkspaceSection === 'dashboard'
  )
  const directorySource = activeWorkspaceSection === 'disabled'
    ? disabledEmployees
    : activeWorkspaceSection === 'deleted'
      ? deletedEmployees
      : employees
  const directoryEmployees = directorySource.filter((employee) => (
    (!isAllEmployeesDirectory
      || !officeLocationFilter
      || String(employee.office_location_id || '') === officeLocationFilter)
    && (!isAllEmployeesDirectory
      || !departmentFilter
      || String(employee.department_id || '') === departmentFilter)
  ))
  const displayedDirectoryEmployees = directoryAscending
    ? directoryEmployees
    : [...directoryEmployees].reverse()
  const directoryTitle = activeWorkspaceSection === 'disabled'
    ? 'Disabled users'
    : activeWorkspaceSection === 'deleted'
      ? 'Deleted employees'
      : 'All employees'
  const directoryDescription = activeWorkspaceSection === 'disabled'
    ? 'Accounts with login access disabled. Enable access to return them to All employees.'
    : activeWorkspaceSection === 'deleted'
      ? 'Deleted accounts are retained here until restored.'
      : 'Manage employee profiles, roles, and access.'

  return (
    <Box className="app-shell">
      <Box component="header" className="topbar">
        {token && (
          <IconButton
            className="workspace-menu-toggle navbar-logo-toggle-button"
            aria-label={sidebarOpen ? 'Hide side navigation' : 'Show side navigation'}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <img
              className="navbar-logo-toggle"
              src="/paanigraha-logo.png"
              alt=""
              aria-hidden="true"
            />
          </IconButton>
        )}
        <a
          className={`brand${token && canManageEmployeeDirectory ? ' brand-with-employee-menu' : ''}`}
          href="/"
          aria-label="Paanigraha CRM home"
        >
          {!token && (
            <img
              className="brand-logo"
              src="/paanigraha-logo.png"
              alt=""
              aria-hidden="true"
            />
          )}
          <span>Paanigraha CRM</span>
        </a>
        {token && canManageEmployeeDirectory && (
          <Box className="navbar-employee-management-container">
            <Button
              className="navbar-employee-management"
              aria-haspopup="menu"
              aria-expanded={Boolean(employeeManagementMenuAnchor)}
              onClick={(event) => setEmployeeManagementMenuAnchor(event.currentTarget)}
              startIcon={<Groups2OutlinedIcon />}
            >
              Employee Mgmt
            </Button>
            <Menu
              anchorEl={employeeManagementMenuAnchor}
              open={Boolean(employeeManagementMenuAnchor)}
              onClose={() => setEmployeeManagementMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            >
              {[
                ['employees', 'All employees'],
                ['disabled', 'Disabled users'],
                ['deleted', 'Deleted Employees'],
              ].map(([section, label]) => (
                <MenuItem
                  key={section}
                  selected={activeWorkspaceSection === section}
                  onClick={() => {
                    setEmployeeManagementMenuAnchor(null)
                    navigateWorkspace(section)
                  }}
                >
                  {label}
                </MenuItem>
              ))}
            </Menu>
          </Box>
        )}
        {token ? (
          <Box className="navbar-actions">
            <Box className="navbar-profile-capsule">
              <Box className="navbar-profile-copy">
                <Typography className="navbar-profile-name">{profileName}</Typography>
                <Typography className="navbar-profile-meta">
                  {[currentEmployee?.designation, currentEmployee?.employee_id]
                    .filter(Boolean)
                    .join(' · ')
                    || ROLE_LABELS[currentEmployee?.role]
                    || 'Team member'}
                </Typography>
              </Box>
              <IconButton
                className="navbar-profile-trigger"
                aria-label="Open profile menu"
                aria-haspopup="menu"
                aria-expanded={Boolean(profileMenuAnchor)}
                onClick={(event) => setProfileMenuAnchor(event.currentTarget)}
              >
                <Avatar
                  src={currentEmployee?.profile_picture || undefined}
                  className="navbar-avatar"
                  alt={profileName}
                >
                  {profileInitial}
                </Avatar>
              </IconButton>
            </Box>
            <Menu
              anchorEl={profileMenuAnchor}
              open={Boolean(profileMenuAnchor)}
              onClose={() => setProfileMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem onClick={handleLogout} className="profile-menu-signout">
                <LogoutRoundedIcon fontSize="small" />
                Sign out
              </MenuItem>
            </Menu>
          </Box>
        ) : (
          <Typography className="topbar-caption">Your team, together.</Typography>
        )}
      </Box>

      {token && sidebarOpen && (
        <>
          <Box
            className="workspace-sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
          <Box component="aside" className="workspace-sidebar" aria-label="Workspace navigation">
            <Box className="sidebar-user">
              <Avatar
                src={currentEmployee?.profile_picture || undefined}
                className="sidebar-avatar"
              >
                {(currentEmployee?.full_name || currentEmployee?.username || 'U')
                  .charAt(0)
                  .toUpperCase()}
              </Avatar>
              <Box className="sidebar-user-copy">
                <Typography>{currentEmployee?.full_name || currentEmployee?.username || 'Workspace'}</Typography>
                <Typography>
                  {currentEmployee?.designation || ROLE_LABELS[currentEmployee?.role] || 'Team member'}
                </Typography>
              </Box>
            </Box>
            <Typography className="sidebar-section-label">WORKSPACE</Typography>
            <Button
              className={`sidebar-nav-item${activeWorkspaceSection === 'dashboard' ? ' active' : ''}`}
              onClick={() => navigateWorkspace('dashboard')}
              startIcon={<DashboardOutlinedIcon />}
            >
              Dashboard
            </Button>
            {canManageAccounts && !isAdministrator && (
              <Button
                className="sidebar-nav-item"
                onClick={() => {
                  document.getElementById('account-creation')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  })
                  if (window.innerWidth <= 720) setSidebarOpen(false)
                }}
                startIcon={<PersonAddAlt1OutlinedIcon />}
              >
                Create account
              </Button>
            )}
            {canManageEmployeeDirectory && (
              <>
                <Typography className="sidebar-section-label sidebar-directory-label">
                  DIRECTORY
                </Typography>
                <Button
                  className={`sidebar-nav-item${activeWorkspaceSection === 'employees' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('employees')}
                  startIcon={<Groups2OutlinedIcon />}
                >
                  All employees
                  <span className="sidebar-count">{employees.length}</span>
                </Button>
                <Button
                  className={`sidebar-nav-item${activeWorkspaceSection === 'disabled' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('disabled')}
                  startIcon={<PersonOutlineRoundedIcon />}
                >
                  Disabled users
                  <span className="sidebar-count">{disabledEmployees.length}</span>
                </Button>
                <Button
                  className={`sidebar-nav-item${activeWorkspaceSection === 'deleted' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('deleted')}
                  startIcon={<DeleteOutlineRoundedIcon />}
                >
                  Deleted employees
                  <span className="sidebar-count">{deletedEmployees.length}</span>
                </Button>
                {isAdministrator && (
                  <Button
                    className={`sidebar-nav-item${activeWorkspaceSection === 'login-history' ? ' active' : ''}`}
                    onClick={() => navigateWorkspace('login-history')}
                    startIcon={<HistoryOutlinedIcon />}
                  >
                    Login history
                  </Button>
                )}
                {isAdministrator && (
                  <Button
                    className={`sidebar-nav-item${activeWorkspaceSection === 'employee-activity' ? ' active' : ''}`}
                    onClick={() => navigateWorkspace('employee-activity')}
                    startIcon={<HistoryOutlinedIcon />}
                  >
                    Employee activity
                  </Button>
                )}
              </>
            )}
            <Box className="sidebar-footer">
              <LockOutlinedIcon />
              <Typography>Secure team workspace</Typography>
            </Box>
          </Box>
        </>
      )}

      {token ? (
        <Box
          component="main"
          className={`${canManageAccounts || canManageEmployeeDirectory ? 'workspace-page' : 'workspace-empty'}${sidebarOpen ? ' sidebar-visible' : ''}`}
        >
          {(canManageAccounts || canManageEmployeeDirectory) && (
            <Box className={`management-layout${canManageEmployeeDirectory ? ' admin-dashboard' : ''}`}>
              <Box className="management-intro" id="dashboard">
                <span className="auth-kicker">
                  {currentEmployee?.role === 'admin' ? 'ADMINISTRATION' : 'TEAM MANAGEMENT'}
                </span>
                <Typography component="h1">
                  Build a team<br />that <span>belongs.</span>
                </Typography>
                <Typography className="management-description">
                  {canManageAccounts
                    ? 'Create an account with the right role and make it easy for your team to get started.'
                    : 'Browse employee records and manage account access from one place.'}
                </Typography>
                {canManageAccounts && (
                  <Box className="management-role-note">
                    <span className="role-note-icon"><Groups2OutlinedIcon /></span>
                    <span>
                      <b>{ROLE_LABELS[currentEmployee?.role] || 'Team manager'}</b>
                      <small>
                        {currentEmployee?.role === 'admin'
                          ? 'You can create administrator, manager, team leader and employee accounts.'
                          : 'You can create employee and team leader accounts.'}
                      </small>
                    </span>
                  </Box>
                )}
              </Box>

              {canManageAccounts
                && !['login-history', 'employee-activity'].includes(activeWorkspaceSection) && (
                <CreateFormContainer
                  {...(isAdministrator ? {
                    open: createEmployeeOpen,
                    onClose: closeCreateEmployeeDialog,
                    fullWidth: true,
                    maxWidth: 'md',
                    'aria-labelledby': 'create-account-dialog-title',
                  } : {})}
                  className={isAdministrator ? 'employee-create-dialog' : 'create-card'}
                  id="account-creation"
                >
                {isAdministrator
                  && !['login-history', 'employee-activity'].includes(activeWorkspaceSection) && (
                  <>
                    <DialogTitle id="create-account-dialog-title">
                      Create employee account
                    </DialogTitle>
                    <IconButton
                      className="create-dialog-close"
                      aria-label="Close create account dialog"
                      onClick={closeCreateEmployeeDialog}
                    >
                      <CloseRoundedIcon />
                    </IconButton>
                  </>
                )}
                <Box className="auth-heading">
                  <span className="auth-kicker">NEW TEAM MEMBER</span>
                  <Typography component="h2">Create an account</Typography>
                  <Typography>Add a team member and set their workspace access.</Typography>
                </Box>
                <Box component="form" onSubmit={handleCreateEmployee} className="auth-form create-form">
                  <Box className="register-grid">
                    <TextField
                      name="employee_id"
                      label="Employee ID"
                      placeholder="e.g. EMP-001"
                      required
                      inputProps={{ maxLength: 32 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><BadgeOutlinedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      name="username"
                      label="Username"
                      placeholder="e.g. alexmorgan"
                      required
                      autoComplete="username"
                      inputProps={{ maxLength: 150 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><PersonOutlineRoundedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      name="full_name"
                      label="Full name"
                      placeholder="e.g. Alex Morgan"
                      required
                      autoComplete="name"
                      inputProps={{ maxLength: 150 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><PersonOutlineRoundedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      name="designation"
                      label="Designation"
                      placeholder="e.g. Product designer"
                      required
                      inputProps={{ maxLength: 100 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><BadgeOutlinedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      name="office_location_id"
                      label="Office location"
                      select
                      InputLabelProps={{ shrink: true }}
                      required
                      defaultValue=""
                      helperText={organizationOptions.office_locations.length
                        ? ''
                        : 'Ask an administrator to add office locations.'}
                    >
                      {organizationOptions.office_locations.map((option) => (
                        <MenuItem value={option.id} key={option.id}>{option.name}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      name="department_id"
                      label="Department"
                      select
                      InputLabelProps={{ shrink: true }}
                      required
                      defaultValue=""
                      helperText={organizationOptions.departments.length
                        ? ''
                        : 'Ask an administrator to add departments.'}
                    >
                      {organizationOptions.departments.map((option) => (
                        <MenuItem value={option.id} key={option.id}>{option.name}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      name="role"
                      label="Role"
                      select
                      InputLabelProps={{ shrink: true }}
                      required
                      defaultValue={allowedRoles[0] || ''}
                    >
                      {allowedRoles.map((role) => (
                        <MenuItem value={role} key={role}>{ROLE_LABELS[role]}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      name="date_of_birth"
                      label="Date of birth"
                      type="date"
                      required
                      value={createDateOfBirth}
                      onChange={(event) => setCreateDateOfBirth(event.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                      inputProps={{ max: TODAY }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><CalendarMonthOutlinedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      label="Age"
                      value={calculateAge(createDateOfBirth)}
                      InputProps={{ readOnly: true }}
                      helperText="Calculated automatically from date of birth."
                    />
                    <TextField
                      name="office_phone"
                      label="Office phone"
                      placeholder="+1 (555) 555-1234"
                      inputProps={{ maxLength: 20 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PhoneIphoneOutlinedIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      name="personal_email"
                      label="Personal email"
                      type="email"
                      placeholder="name@example.com"
                      inputProps={{ maxLength: 254 }}
                    />
                    <TextField
                      name="date_of_joining"
                      label="Date of joining"
                      type="date"
                      value={createDateOfJoining}
                      onChange={(event) => setCreateDateOfJoining(event.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <TextField
                      name="date_of_leaving"
                      label="Date of leaving"
                      type="date"
                      value={createDateOfLeaving}
                      onChange={(event) => setCreateDateOfLeaving(event.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <TextField
                      name="basic_salary"
                      label="Basic salary"
                      type="number"
                      inputProps={{ min: 0, step: '0.01' }}
                    />
                    <TextField
                      name="phone_number"
                      label="Phone number"
                      placeholder="+1 (555) 555-1234"
                      required
                      autoComplete="tel"
                      inputProps={{ maxLength: 20 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><PhoneIphoneOutlinedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <Typography component="h3" className="register-section-title">
                      Additional contact
                    </Typography>
                    <TextField
                      name="additional_contact_number"
                      label="Additional contact number"
                      placeholder="+91 98765 43210"
                      inputProps={{ maxLength: 20 }}
                    />
                    <TextField
                      name="additional_contact_relation"
                      label="Relation to additional contact"
                      placeholder="e.g. Parent, spouse"
                      inputProps={{ maxLength: 100 }}
                    />
                    <Typography component="h3" className="register-section-title">
                      Qualification
                    </Typography>
                    <TextField
                      name="basic_qualification"
                      label="Basic qualification"
                      select
                      InputLabelProps={{ shrink: true }}
                      defaultValue=""
                    >
                      <MenuItem value="below_10th">Below 10th</MenuItem>
                      <MenuItem value="sslc">SSLC</MenuItem>
                      <MenuItem value="plus_two">+2</MenuItem>
                      <MenuItem value="graduate">Graduate</MenuItem>
                      <MenuItem value="post_graduate">Post Graduate</MenuItem>
                    </TextField>
                    <TextField
                      name="qualification_details"
                      label="Qualification details"
                      placeholder="Course, institution, year, etc."
                      multiline
                      minRows={2}
                      className="register-field-full"
                    />
                    <Typography component="h3" className="register-section-title">
                      Address
                    </Typography>
                    <TextField
                      name="address"
                      label="Address"
                      placeholder="Enter the employee's address"
                      multiline
                      minRows={3}
                      className="register-field-full"
                    />
                    <Typography component="h3" className="register-section-title">
                      Identity and bank details
                    </Typography>
                    <TextField
                      name="aadhaar_number"
                      label="Aadhaar number"
                      inputProps={{ maxLength: 12, inputMode: 'numeric' }}
                      autoComplete="off"
                    />
                    <TextField
                      name="bank_name"
                      label="Bank name"
                      inputProps={{ maxLength: 100 }}
                    />
                    <TextField
                      name="account_number"
                      label="Account number"
                      inputProps={{ maxLength: 34, inputMode: 'numeric' }}
                      autoComplete="off"
                    />
                    <TextField
                      name="ifsc_code"
                      label="IFSC code"
                      inputProps={{ maxLength: 11 }}
                      autoComplete="off"
                    />
                    <TextField
                      name="password"
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      helperText="Use at least 8 characters."
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><LockOutlinedIcon /></InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      name="confirm_password"
                      label="Confirm password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start"><LockOutlinedIcon /></InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              aria-label="Toggle password visibility"
                              onClick={() => setShowPassword((visible) => !visible)}
                              edge="end"
                              size="small"
                            >
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    {isAdministrator && (
                      <FormControlLabel
                        className="register-field-full employee-management-access-control"
                        control={
                          <Checkbox
                            name="can_manage_employee_directory"
                            value="true"
                            color="primary"
                          />
                        }
                        label="Allow Employee Mgmt access"
                      />
                    )}
                  </Box>

                  <Box className={`upload-box${imagePreview ? ' has-image' : ''}`}>
                    <input
                      id="profile-picture"
                      name="profile_picture"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      hidden
                    />
                    <label htmlFor="profile-picture" className="upload-label">
                      {imagePreview
                        ? <Avatar src={imagePreview} className="upload-avatar" />
                        : <span className="upload-icon"><AddAPhotoOutlinedIcon /></span>}
                      <span className="upload-copy">
                        <b>{selectedImage ? selectedImage.name : 'Add a profile photo'}</b>
                        <small>{selectedImage ? 'Choose a different image' : 'PNG or JPG, up to 5 MB'}</small>
                      </span>
                      <Button component="span" variant="outlined" size="small">Browse</Button>
                    </label>
                  </Box>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={loading}
                    endIcon={!loading && <ArrowForwardRoundedIcon />}
                    className="auth-submit"
                  >
                    {loading
                      ? <CircularProgress size={23} color="inherit" />
                      : 'Create account'}
                  </Button>
                </Box>
                </CreateFormContainer>
              )}

              {isAdministrator && activeWorkspaceSection === 'login-history' && (
                <Box className="employee-table-card login-history-card" id="login-history">
                  <Box className="employee-table-heading">
                    <Box>
                      <span className="auth-kicker">ACCOUNT ACTIVITY</span>
                      <Typography component="h2">Employee login history</Typography>
                      <Typography>
                        Login and logout dates and times. Filter the table by login date.
                      </Typography>
                    </Box>
                    <Box className="employee-table-actions login-history-filters">
                      <span className="employee-total">
                        {loginHistory.length} {loginHistory.length === 1 ? 'session' : 'sessions'}
                      </span>
                      <TextField
                        label="From date"
                        type="date"
                        size="small"
                        value={loginHistoryFromDate}
                        onChange={(event) => {
                          setLoginHistoryLoading(true)
                          setLoginHistoryFromDate(event.target.value)
                        }}
                        slotProps={{ inputLabel: { shrink: true } }}
                      />
                      <TextField
                        label="To date"
                        type="date"
                        size="small"
                        value={loginHistoryToDate}
                        onChange={(event) => {
                          setLoginHistoryLoading(true)
                          setLoginHistoryToDate(event.target.value)
                        }}
                        slotProps={{ inputLabel: { shrink: true } }}
                      />
                      <Button
                        variant="outlined"
                        onClick={() => {
                          setLoginHistoryLoading(true)
                          setLoginHistoryFromDate('')
                          setLoginHistoryToDate('')
                        }}
                        disabled={!loginHistoryFromDate && !loginHistoryToDate}
                      >
                        Clear dates
                      </Button>
                    </Box>
                  </Box>
                  <Box className="employee-table-scroll">
                    <Table size="small" aria-label="Employee login history">
                      <TableHead>
                        <TableRow>
                          <TableCell>Employee</TableCell>
                          <TableCell>Employee ID</TableCell>
                          <TableCell>Username</TableCell>
                          <TableCell>Role</TableCell>
                          <TableCell>Login date</TableCell>
                          <TableCell>Login time</TableCell>
                          <TableCell>Logout date</TableCell>
                          <TableCell>Logout time</TableCell>
                          <TableCell>Session</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {loginHistory.map((session) => (
                          <TableRow key={session.id} hover>
                            <TableCell>
                              <Box>
                                <Typography className="table-person-name">
                                  {session.employee_name}
                                </Typography>
                                <Typography className="table-username">
                                  @{session.username}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>{session.employee_id}</TableCell>
                            <TableCell>{session.username}</TableCell>
                            <TableCell>{session.role}</TableCell>
                            <TableCell>
                              {formatSessionDateTime(session.login_at, { dateStyle: 'medium' })}
                            </TableCell>
                            <TableCell>
                              {formatSessionDateTime(session.login_at, { timeStyle: 'medium' })}
                            </TableCell>
                            <TableCell>
                              {formatSessionDateTime(session.logout_at, { dateStyle: 'medium' })}
                            </TableCell>
                            <TableCell>
                              {formatSessionDateTime(session.logout_at, { timeStyle: 'medium' })}
                            </TableCell>
                            <TableCell>
                              <span className={`role-chip${session.is_active ? ' role-team_leader' : ''}`}>
                                {session.is_active ? 'Active' : 'Ended'}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                        {!loginHistoryLoading && !loginHistory.length && (
                          <TableRow>
                            <TableCell colSpan={9} align="center" className="table-empty">
                              No login sessions found for the selected date range.
                            </TableCell>
                          </TableRow>
                        )}
                        {loginHistoryLoading && (
                          <TableRow>
                            <TableCell colSpan={9} align="center" className="table-empty">
                              Loading login history…
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                </Box>
              )}

              {isAdministrator && activeWorkspaceSection === 'employee-activity' && (
                <Box className="employee-table-card login-history-card" id="employee-activity">
                  <Box className="employee-table-heading">
                    <Box>
                      <span className="auth-kicker">ADMIN ACTIVITY LOG</span>
                      <Typography component="h2">Employee activity</Typography>
                      <Typography>
                        Employee creation, login disabling, and deletion actions with the
                        administrator or manager who performed each action.
                      </Typography>
                    </Box>
                    <Box className="employee-table-actions login-history-filters">
                      <span className="employee-total">
                        {employeeActivity.length} {employeeActivity.length === 1 ? 'event' : 'events'}
                      </span>
                      <TextField
                        label="From date"
                        type="date"
                        size="small"
                        value={employeeActivityFromDate}
                        onChange={(event) => {
                          setEmployeeActivityLoading(true)
                          setEmployeeActivityFromDate(event.target.value)
                        }}
                        slotProps={{ inputLabel: { shrink: true } }}
                      />
                      <TextField
                        label="To date"
                        type="date"
                        size="small"
                        value={employeeActivityToDate}
                        onChange={(event) => {
                          setEmployeeActivityLoading(true)
                          setEmployeeActivityToDate(event.target.value)
                        }}
                        slotProps={{ inputLabel: { shrink: true } }}
                      />
                      <Button
                        variant="outlined"
                        onClick={() => {
                          setEmployeeActivityLoading(true)
                          setEmployeeActivityFromDate('')
                          setEmployeeActivityToDate('')
                        }}
                        disabled={!employeeActivityFromDate && !employeeActivityToDate}
                      >
                        Clear dates
                      </Button>
                    </Box>
                  </Box>
                  <Box className="employee-table-scroll">
                    <Table size="small" aria-label="Employee management activity">
                      <TableHead>
                        <TableRow>
                          <TableCell>Employee ID</TableCell>
                          <TableCell>Employee name</TableCell>
                          <TableCell>Activity</TableCell>
                          <TableCell>Performed by ID</TableCell>
                          <TableCell>Performed by name</TableCell>
                          <TableCell>Date</TableCell>
                          <TableCell>Time</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {employeeActivity.map((event) => (
                          <TableRow key={event.id} hover>
                            <TableCell>{event.employee_identifier}</TableCell>
                            <TableCell>{event.employee_name}</TableCell>
                            <TableCell>
                              <span className={`role-chip role-${event.action}`}>
                                {event.action.charAt(0).toUpperCase() + event.action.slice(1)}
                              </span>
                            </TableCell>
                            <TableCell>{event.performed_by_employee_id || '—'}</TableCell>
                            <TableCell>{event.performed_by_name}</TableCell>
                            <TableCell>
                              {formatSessionDateTime(event.created_at, { dateStyle: 'medium' })}
                            </TableCell>
                            <TableCell>
                              {formatSessionDateTime(event.created_at, { timeStyle: 'medium' })}
                            </TableCell>
                          </TableRow>
                        ))}
                        {!employeeActivityLoading && !employeeActivity.length && (
                          <TableRow>
                            <TableCell colSpan={7} align="center" className="table-empty">
                              No employee activity found for the selected date range.
                            </TableCell>
                          </TableRow>
                        )}
                        {employeeActivityLoading && (
                          <TableRow>
                            <TableCell colSpan={7} align="center" className="table-empty">
                              Loading employee activity…
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                </Box>
              )}

              {canManageEmployeeDirectory
                && !['login-history', 'employee-activity'].includes(activeWorkspaceSection) && (
                <>
                {canManageEmployeeDirectory && activeWorkspaceSection === 'dashboard' && (
                <Box className="admin-summary-grid" aria-label="Employee statistics">
                  <Box className="admin-summary-card admin-all-locations-card">
                    <span className="admin-summary-eyebrow">ALL OFFICE LOCATIONS</span>
                    <Typography component="h2" className="admin-location-name">
                      Total employees
                    </Typography>
                    <Box className="admin-all-locations-totals">
                      <Box>
                        <Typography component="p" className="admin-summary-number">
                          {allLocationsEmployeeCount}
                        </Typography>
                        <Typography className="admin-summary-caption">
                          {allLocationsEmployeeCount === 1 ? 'employee' : 'employees'}
                        </Typography>
                      </Box>
                      <Box className="admin-all-locations-salary">
                        <Typography className="admin-location-section-title">
                          Total current salary
                        </Typography>
                        <Typography component="p" className="admin-location-salary">
                          {formatSalary(allLocationsSalary)}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  {officeLocationSummaries.map((location) => (
                    <Box className="admin-summary-card" key={location.id}>
                      <Box className="admin-location-card-heading">
                        <Box>
                          <span className="admin-summary-eyebrow">OFFICE LOCATION</span>
                          <Typography component="h2" className="admin-location-name">
                            {location.name}
                          </Typography>
                        </Box>
                        <Box className="admin-location-salary-block">
                          <Typography className="admin-location-section-title">
                            Current total salary
                          </Typography>
                          <Typography component="p" className="admin-location-salary">
                            {formatSalary(location.totalSalary)}
                          </Typography>
                        </Box>
                      </Box>
                      <Box className="admin-location-total">
                        <Typography component="p" className="admin-summary-number">
                          {location.employeeCount}
                        </Typography>
                        <Typography className="admin-summary-caption">
                          {location.employeeCount === 1 ? 'employee' : 'employees'}
                        </Typography>
                      </Box>
                      <Typography className="admin-location-section-title">
                        Employees by department
                      </Typography>
                      <Box className="admin-summary-list">
                        {!location.departmentCounts.length && (
                          <Typography className="admin-summary-empty">
                            No departments configured.
                          </Typography>
                        )}
                        {location.departmentCounts
                          .filter((department) => department.count > 0)
                          .map((department) => (
                          <Box className="admin-summary-row" key={department.id}>
                            <Typography>{department.name}</Typography>
                            <span>{department.count}</span>
                          </Box>
                          ))}
                        {location.unassignedDepartmentCount > 0 && (
                          <Box className="admin-summary-row">
                            <Typography>Not assigned</Typography>
                            <span>{location.unassignedDepartmentCount}</span>
                          </Box>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
                )}
                <Box className="employee-table-card" id="employees-directory">
                  <Box className="employee-table-heading">
                    <Box>
                      <span className="auth-kicker">WORKSPACE ACCOUNTS</span>
                      <Typography component="h2">{directoryTitle}</Typography>
                      <Typography>{directoryDescription}</Typography>
                    </Box>
                    <Box className="employee-table-actions">
                      <span className="employee-total">
                        {directoryEmployees.length} {directoryEmployees.length === 1 ? 'account' : 'accounts'}
                      </span>
                      {isAllEmployeesDirectory && (
                        <>
                          <TextField
                            label="Office location"
                            select
                            InputLabelProps={{ shrink: true }}
                            size="small"
                            value={officeLocationFilter}
                            onChange={(event) => setOfficeLocationFilter(event.target.value)}
                            className="directory-filter"
                          >
                            <MenuItem value="" className="directory-filter-option">
                              All locations
                            </MenuItem>
                            {organizationOptions.office_locations.map((option) => (
                              <MenuItem
                                key={option.id}
                                value={String(option.id)}
                                className="directory-filter-option"
                              >
                                {option.name}
                              </MenuItem>
                            ))}
                          </TextField>
                          <TextField
                            label="Department"
                            select
                            InputLabelProps={{ shrink: true }}
                            size="small"
                            value={departmentFilter}
                            onChange={(event) => setDepartmentFilter(event.target.value)}
                            className="directory-filter"
                          >
                            <MenuItem value="" className="directory-filter-option">
                              All departments
                            </MenuItem>
                            {organizationOptions.departments.map((option) => (
                              <MenuItem
                                key={option.id}
                                value={String(option.id)}
                                className="directory-filter-option"
                              >
                                {option.name}
                              </MenuItem>
                            ))}
                          </TextField>
                          {isAdministrator && (
                            <>
                              <Button
                                variant="outlined"
                                onClick={() => setOrganizationOptionsOpen(true)}
                              >
                                Manage dropdowns
                              </Button>
                              <Button
                                variant="contained"
                                startIcon={<PersonAddAlt1OutlinedIcon />}
                                onClick={openCreateEmployeeDialog}
                              >
                                Create employee
                              </Button>
                            </>
                          )}
                        </>
                      )}
                    </Box>
                  </Box>
                  <Box className="employee-table-scroll">
                    <Table size="small" aria-label="Employee accounts">
                      <TableHead>
                        <TableRow>
                          <TableCell>
                            <Box className="directory-index-heading">
                              <span>Index</span>
                              <IconButton
                                size="small"
                                aria-label={directoryAscending
                                  ? 'Show employees from last to first'
                                  : 'Show employees from first to last'}
                                title={directoryAscending
                                  ? 'Show last to first'
                                  : 'Show first to last'}
                                onClick={() => setDirectoryAscending((ascending) => !ascending)}
                              >
                                {directoryAscending
                                  ? <ArrowUpwardRoundedIcon fontSize="small" />
                                  : <ArrowDownwardRoundedIcon fontSize="small" />}
                              </IconButton>
                            </Box>
                          </TableCell>
                          <TableCell>Employee</TableCell>
                          <TableCell>Employee ID</TableCell>
                          <TableCell>Designation</TableCell>
                          <TableCell>Office location</TableCell>
                          <TableCell>Department</TableCell>
                          <TableCell>Role</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {displayedDirectoryEmployees.map((employee, index) => (
                          <TableRow key={employee.id} hover>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>
                              <Box className="table-employee">
                                <Avatar
                                  src={employee.profile_picture || undefined}
                                  className="table-avatar"
                                >
                                  {employee.full_name.charAt(0).toUpperCase()}
                                </Avatar>
                                <Box>
                                  <Typography className="table-person-name">{employee.full_name}</Typography>
                                  <Typography className="table-username">@{employee.username}</Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>{employee.employee_id}</TableCell>
                            <TableCell>{employee.designation}</TableCell>
                            <TableCell>{employee.office_location || '—'}</TableCell>
                            <TableCell>{employee.department || '—'}</TableCell>
                            <TableCell>
                              <span className={`role-chip role-${employee.role}`}>
                                {ROLE_LABELS[employee.role] || employee.role}
                              </span>
                            </TableCell>
                            <TableCell align="right">
                              <IconButton
                                aria-label={`View ${employee.full_name}`}
                                title="View employee"
                                onClick={() => setEmployeeBeingViewed(employee)}
                                size="small"
                              >
                                <VisibilityOutlinedIcon fontSize="small" />
                              </IconButton>
                              {activeWorkspaceSection !== 'deleted' && (
                                <>
                                  {isAllEmployeesDirectory && (
                                    <IconButton
                                      aria-label={`Reset password for ${employee.full_name}`}
                                      title="Reset password"
                                      onClick={() => setEmployeeBeingPasswordReset(employee)}
                                      size="small"
                                    >
                                      <LockResetOutlinedIcon fontSize="small" />
                                    </IconButton>
                                  )}
                                  <span className="login-access-toggle">
                                    <Switch
                                      checked={employee.is_active}
                                      onChange={() => handleToggleEmployeeLogin(employee)}
                                      disabled={
                                        loading
                                        || employee.username === currentEmployee?.username
                                      }
                                      size="small"
                                      inputProps={{
                                        'aria-label': `${employee.is_active ? 'Disable' : 'Enable'} login for ${employee.full_name}`,
                                      }}
                                    />
                                    <span>{employee.is_active ? 'Enabled' : 'Disabled'}</span>
                                  </span>
                                  {isAllEmployeesDirectory && (
                                    <IconButton
                                      aria-label={`Edit ${employee.full_name}`}
                                      onClick={() => setEmployeeBeingEdited(employee)}
                                      size="small"
                                    >
                                      <EditOutlinedIcon fontSize="small" />
                                    </IconButton>
                                  )}
                                  <IconButton
                                    aria-label={`Delete ${employee.full_name}`}
                                    onClick={() => setEmployeeBeingDeleted(employee)}
                                    size="small"
                                    disabled={employee.username === currentEmployee?.username}
                                  >
                                    <DeleteOutlineRoundedIcon fontSize="small" />
                                  </IconButton>
                                </>
                              )}
                              {activeWorkspaceSection === 'deleted' && (
                                <Button
                                  size="small"
                                  startIcon={<RestoreOutlinedIcon />}
                                  disabled={loading}
                                  onClick={() => handleRestoreEmployee(employee)}
                                >
                                  Restore
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        {!directoryEmployees.length && (
                          <TableRow>
                            <TableCell colSpan={8} align="center" className="table-empty">
                              No {directoryTitle.toLocaleLowerCase()} found.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                </Box>
                </>
              )}
            </Box>
          )}
        </Box>
      ) : (
        <Box component="main" className={`auth-page${isAdminLogin ? ' admin-auth-page' : ''}`}>
          <Box className="auth-story">
            <Box className="story-copy">
              <span className="story-eyebrow">
                <span className="story-eyebrow-dot" />
                PEOPLEWISE WORKSPACE
              </span>
              <Typography component="h1">
                Good things<br />happen <span>together.</span>
              </Typography>
              <Typography className="story-description">
                A calmer place to bring your team together. Sign in and pick up where
                your people are.
              </Typography>
              <Box className="story-people">
                <Box className="story-avatars" aria-hidden="true">
                  <Avatar className="story-avatar story-avatar-one">A</Avatar>
                  <Avatar className="story-avatar story-avatar-two">J</Avatar>
                  <Avatar className="story-avatar story-avatar-three">M</Avatar>
                  <span className="story-avatar-more">+</span>
                </Box>
                <Typography>Better together, every day.</Typography>
              </Box>
            </Box>
            <Box className="story-art" aria-hidden="true">
              <span className="story-ring ring-one" />
              <span className="story-ring ring-two" />
              <span className="story-star star-one">✳</span>
              <span className="story-star star-two">✦</span>
              <span className="story-disc"><Groups2OutlinedIcon /></span>
              <Box className="floating-note note-one">
                <span className="note-icon note-icon-purple"><Groups2OutlinedIcon /></span>
                <span><b>One good team</b><small>Many brilliant people</small></span>
                <i />
              </Box>
              <Box className="floating-note note-two">
                <span className="note-check">✓</span>
                <span><b>You're in the right place</b><small>Welcome to your workspace</small></span>
              </Box>
            </Box>
            <Typography className="story-footer">People first. Always.</Typography>
          </Box>

          <Box className="auth-side">
            <Box className="auth-card">
              <Box className="auth-heading">
                <span className="auth-kicker">{isAdminLogin ? 'ADMINISTRATOR ACCESS' : 'WELCOME BACK'}</span>
                <Typography component="h2">
                  {isAdminLogin ? 'Administrator sign in' : 'Sign in to your account'}
                </Typography>
                <Typography>
                  {isAdminLogin
                    ? 'Sign in with your administrator account to manage your team.'
                    : 'Enter your details below to access your workspace.'}
                </Typography>
              </Box>

              <Box component="form" onSubmit={handleLogin} className="auth-form login-form">
                <TextField
                  name="username"
                  label="Username"
                  placeholder="Enter your username"
                  required
                  autoComplete="username"
                  autoFocus
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><PersonOutlineRoundedIcon /></InputAdornment>
                    ),
                  }}
                />
                <TextField
                  name="password"
                  label="Password"
                  placeholder="Enter your password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><LockOutlinedIcon /></InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="Toggle password visibility"
                          onClick={() => setShowPassword((visible) => !visible)}
                          edge="end"
                          size="small"
                        >
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={loading}
                  endIcon={!loading && <ArrowForwardRoundedIcon />}
                  className="auth-submit"
                >
                  {loading
                    ? <CircularProgress size={23} color="inherit" />
                    : isAdminLogin ? 'Sign in as administrator' : 'Sign in'}
                </Button>
              </Box>

              <Box className="auth-route-switch">
                <Typography>
                  {isAdminLogin ? 'Signing in as a team member?' : 'Administrator?'}
                </Typography>
                <Button
                  component="a"
                  href={isAdminLogin ? '/login' : '/admin'}
                  size="small"
                >
                  {isAdminLogin ? 'Go to team login' : 'Admin login'}
                </Button>
              </Box>
              <Box className="secure-note">
                <LockOutlinedIcon />
                <Typography>Your information is kept safe and secure.</Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      )}

      <Snackbar
        open={notice.open}
        autoHideDuration={5000}
        onClose={() => setNotice((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setNotice((current) => ({ ...current, open: false }))}
          severity={notice.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {notice.message}
        </Alert>
      </Snackbar>
      <Dialog
        open={organizationOptionsOpen}
        onClose={() => setOrganizationOptionsOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleCreateOrganizationOption}>
          <DialogTitle>Manage dropdown options</DialogTitle>
          <DialogContent className="edit-employee-fields">
            <Typography color="text.secondary">
              Add office locations and departments for employee profiles.
            </Typography>
            <Box className="organization-option-create">
              <TextField
                name="category"
                label="Option type"
                select
                InputLabelProps={{ shrink: true }}
                value={optionCategory}
                onChange={(event) => setOptionCategory(event.target.value)}
                fullWidth
              >
                <MenuItem value="office_location">Office location</MenuItem>
                <MenuItem value="department">Department</MenuItem>
              </TextField>
              <TextField
                label="Option name"
                value={newOptionName}
                onChange={(event) => setNewOptionName(event.target.value)}
                inputProps={{ maxLength: 100 }}
                required
                fullWidth
              />
              <Button type="submit" variant="contained" disabled={loading}>
                Add
              </Button>
            </Box>
            {[
              ['Office locations', organizationOptions.office_locations],
              ['Departments', organizationOptions.departments],
            ].map(([label, options]) => (
              <Box className="organization-option-group" key={label}>
                <Typography component="h3">{label}</Typography>
                {!options.length && (
                  <Typography className="organization-option-empty">No options added.</Typography>
                )}
                {options.map((option) => (
                  <Box className="organization-option-row" key={option.id}>
                    <Typography>{option.name}</Typography>
                    <IconButton
                      aria-label={`Remove ${option.name}`}
                      onClick={() => handleDeleteOrganizationOption(option)}
                      disabled={loading}
                      size="small"
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            ))}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOrganizationOptionsOpen(false)}>Done</Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog
        open={Boolean(employeeBeingViewed)}
        onClose={() => setEmployeeBeingViewed(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Employee details</DialogTitle>
        <DialogContent className="employee-view-content">
          {employeeBeingViewed && (
            <>
              <Box className="employee-view-heading">
                <Avatar
                  src={employeeBeingViewed.profile_picture || undefined}
                  className="employee-view-avatar"
                  alt={employeeBeingViewed.full_name}
                >
                  {employeeBeingViewed.full_name.charAt(0).toUpperCase()}
                </Avatar>
                <Box>
                  <Typography className="employee-view-name">
                    {employeeBeingViewed.full_name}
                  </Typography>
                  <Typography className="employee-view-username">
                    @{employeeBeingViewed.username}
                  </Typography>
                </Box>
                <span
                  className={`login-status-chip${employeeBeingViewed.is_active ? ' enabled' : ' disabled'}`}
                >
                  Login {employeeBeingViewed.is_active ? 'enabled' : 'disabled'}
                </span>
              </Box>
              <Box className="employee-view-grid">
                {[
                  ['Employee ID', employeeBeingViewed.employee_id],
                  ['Designation', employeeBeingViewed.designation],
                  ['Role', ROLE_LABELS[employeeBeingViewed.role] || employeeBeingViewed.role],
                  ['Date of birth', employeeBeingViewed.date_of_birth || '—'],
                  ['Age', employeeBeingViewed.age ?? '—'],
                  ['Phone number', employeeBeingViewed.phone_number || '—'],
                  ['Additional contact number', employeeBeingViewed.additional_contact_number || '—'],
                  ['Relation to additional contact', employeeBeingViewed.additional_contact_relation || '—'],
                  ['Office phone', employeeBeingViewed.office_phone || '—'],
                  ['Personal email', employeeBeingViewed.personal_email || '—'],
                  ['Basic qualification', employeeBeingViewed.basic_qualification
                    ? ({
                      below_10th: 'Below 10th',
                      sslc: 'SSLC',
                      plus_two: '+2',
                      graduate: 'Graduate',
                      post_graduate: 'Post Graduate',
                    }[employeeBeingViewed.basic_qualification] || employeeBeingViewed.basic_qualification)
                    : '—'],
                  ['Qualification details', employeeBeingViewed.qualification_details || '—'],
                  ['Address', employeeBeingViewed.address || '—'],
                  ['Aadhaar number', employeeBeingViewed.aadhaar_number || '—'],
                  ['Bank name', employeeBeingViewed.bank_name || '—'],
                  ['Account number', employeeBeingViewed.account_number || '—'],
                  ['IFSC code', employeeBeingViewed.ifsc_code || '—'],
                  ['Date of joining', employeeBeingViewed.date_of_joining || '—'],
                  ['Date of leaving', employeeBeingViewed.date_of_leaving || '—'],
                  ['Basic salary', employeeBeingViewed.basic_salary ?? '—'],
                  ['Office location', employeeBeingViewed.office_location || '—'],
                  ['Department', employeeBeingViewed.department || '—'],
                ].map(([label, value]) => (
                  <Box
                    className={`employee-view-field${[
                      'Qualification details',
                      'Address',
                    ].includes(label) ? ' employee-view-field-wide' : ''}`}
                    key={label}
                  >
                    <Typography>{label}</Typography>
                    <Typography>{value}</Typography>
                  </Box>
                ))}
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmployeeBeingViewed(null)}>Close</Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(employeeBeingPasswordReset)}
        onClose={() => {
          setEmployeeBeingPasswordReset(null)
          setShowResetPassword(false)
        }}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleResetEmployeePassword}>
          <DialogTitle>Reset employee password</DialogTitle>
          <DialogContent className="edit-employee-fields">
            <Typography color="text.secondary">
              Set a new password for {employeeBeingPasswordReset?.full_name}.
            </Typography>
            <TextField
              name="password"
              label="New password"
              type={showResetPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              fullWidth
              helperText="The password must meet the configured password requirements."
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowResetPassword((visible) => !visible)}
                      edge="end"
                      size="small"
                    >
                      <VisibilityOutlinedIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              name="confirm_password"
              label="Confirm new password"
              type={showResetPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              fullWidth
            />
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setEmployeeBeingPasswordReset(null)
                setShowResetPassword(false)
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Resetting…' : 'Reset password'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog
        open={Boolean(employeeBeingEdited)}
        onClose={() => setEmployeeBeingEdited(null)}
        fullWidth
        maxWidth="md"
      >
        <Box component="form" onSubmit={handleUpdateEmployee}>
          <DialogTitle>Edit employee account</DialogTitle>
          <DialogContent className="edit-employee-fields">
            {employeeBeingEdited && (
              <>
                <TextField
                  name="employee_id"
                  label="Employee ID"
                  defaultValue={employeeBeingEdited.employee_id}
                  required
                  fullWidth
                />
                <TextField
                  name="username"
                  label="Username"
                  defaultValue={employeeBeingEdited.username}
                  required
                  fullWidth
                />
                <TextField
                  name="full_name"
                  label="Full name"
                  defaultValue={employeeBeingEdited.full_name}
                  required
                  fullWidth
                />
                <TextField
                  name="designation"
                  label="Designation"
                  defaultValue={employeeBeingEdited.designation}
                  required
                  fullWidth
                />
                <TextField
                  name="office_location_id"
                  label="Office location"
                  select
                  InputLabelProps={{ shrink: true }}
                  defaultValue={employeeBeingEdited.office_location_id || ''}
                  fullWidth
                >
                  <MenuItem value="">—</MenuItem>
                  {organizationOptions.office_locations.map((option) => (
                    <MenuItem value={option.id} key={option.id}>{option.name}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  name="department_id"
                  label="Department"
                  select
                  InputLabelProps={{ shrink: true }}
                  defaultValue={employeeBeingEdited.department_id || ''}
                  fullWidth
                >
                  <MenuItem value="">—</MenuItem>
                  {organizationOptions.departments.map((option) => (
                    <MenuItem value={option.id} key={option.id}>{option.name}</MenuItem>
                  ))}
                </TextField>
                {isAdministrator && (
                  <TextField
                    name="role"
                    label="Role"
                    select
                    InputLabelProps={{ shrink: true }}
                    defaultValue={employeeBeingEdited.role}
                    required
                    fullWidth
                  >
                    {Object.entries(ROLE_LABELS).map(([role, label]) => (
                      <MenuItem key={role} value={role}>{label}</MenuItem>
                    ))}
                  </TextField>
                )}
                {isAdministrator && (
                  <FormControlLabel
                    className="employee-management-access-control"
                    control={
                      <Checkbox
                        checked={Boolean(employeeBeingEdited.can_manage_employee_directory)}
                        onChange={(event) => setEmployeeBeingEdited((current) => (
                          current
                            ? {
                              ...current,
                              can_manage_employee_directory: event.target.checked,
                            }
                            : current
                        ))}
                        color="primary"
                      />
                    }
                    label="Allow Employee Mgmt access"
                  />
                )}
                <TextField
                  name="date_of_birth"
                  label="Date of birth"
                  type="date"
                  defaultValue={employeeBeingEdited.date_of_birth}
                  onChange={(event) => setEmployeeBeingEdited((current) => (
                    current ? { ...current, date_of_birth: event.target.value } : current
                  ))}
                  slotProps={{ inputLabel: { shrink: true } }}
                  required
                  fullWidth
                />
                <TextField
                  label="Age"
                  value={calculateAge(employeeBeingEdited.date_of_birth)}
                  InputProps={{ readOnly: true }}
                  helperText="Calculated automatically from date of birth."
                  fullWidth
                />
                <TextField
                  name="phone_number"
                  label="Phone number"
                  defaultValue={employeeBeingEdited.phone_number}
                  required
                  fullWidth
                />
                <Typography component="h3" className="edit-section-title">
                  Additional contact
                </Typography>
                <TextField
                  name="additional_contact_number"
                  label="Additional contact number"
                  defaultValue={employeeBeingEdited.additional_contact_number || ''}
                  fullWidth
                />
                <TextField
                  name="additional_contact_relation"
                  label="Relation to additional contact"
                  defaultValue={employeeBeingEdited.additional_contact_relation || ''}
                  fullWidth
                />
                <TextField
                  name="office_phone"
                  label="Office phone"
                  defaultValue={employeeBeingEdited.office_phone}
                  fullWidth
                />
                <TextField
                  name="personal_email"
                  label="Personal email"
                  type="email"
                  defaultValue={employeeBeingEdited.personal_email}
                  fullWidth
                />
                <Typography component="h3" className="edit-section-title">
                  Qualification and address
                </Typography>
                <TextField
                  name="basic_qualification"
                  label="Basic qualification"
                  select
                  InputLabelProps={{ shrink: true }}
                  defaultValue={employeeBeingEdited.basic_qualification || ''}
                  fullWidth
                >
                  <MenuItem value="below_10th">Below 10th</MenuItem>
                  <MenuItem value="sslc">SSLC</MenuItem>
                  <MenuItem value="plus_two">+2</MenuItem>
                  <MenuItem value="graduate">Graduate</MenuItem>
                  <MenuItem value="post_graduate">Post Graduate</MenuItem>
                </TextField>
                <TextField
                  name="qualification_details"
                  label="Qualification details"
                  defaultValue={employeeBeingEdited.qualification_details || ''}
                  multiline
                  minRows={2}
                  fullWidth
                />
                <TextField
                  name="address"
                  label="Address"
                  defaultValue={employeeBeingEdited.address || ''}
                  multiline
                  minRows={3}
                  fullWidth
                />
                {isAdministrator && (
                <Typography component="h3" className="edit-section-title">
                  Identity and bank details
                </Typography>
                )}
                {isAdministrator && (
                <TextField
                  name="aadhaar_number"
                  label="Aadhaar number"
                  defaultValue={employeeBeingEdited.aadhaar_number || ''}
                  inputProps={{ maxLength: 12, inputMode: 'numeric' }}
                  autoComplete="off"
                  fullWidth
                />
                )}
                {isAdministrator && (
                <TextField
                  name="bank_name"
                  label="Bank name"
                  defaultValue={employeeBeingEdited.bank_name || ''}
                  fullWidth
                />
                )}
                {isAdministrator && (
                <TextField
                  name="account_number"
                  label="Account number"
                  defaultValue={employeeBeingEdited.account_number || ''}
                  inputProps={{ maxLength: 34, inputMode: 'numeric' }}
                  autoComplete="off"
                  fullWidth
                />
                )}
                {isAdministrator && (
                <TextField
                  name="ifsc_code"
                  label="IFSC code"
                  defaultValue={employeeBeingEdited.ifsc_code || ''}
                  inputProps={{ maxLength: 11 }}
                  autoComplete="off"
                  fullWidth
                />
                )}
                <TextField
                  name="date_of_joining"
                  label="Date of joining"
                  type="date"
                  defaultValue={employeeBeingEdited.date_of_joining || ''}
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />
                <TextField
                  name="date_of_leaving"
                  label="Date of leaving"
                  type="date"
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />
                <TextField
                  name="basic_salary"
                  label="Basic salary"
                  type="number"
                  defaultValue={employeeBeingEdited.basic_salary ?? ''}
                  inputProps={{ min: 0, step: '0.01' }}
                  fullWidth
                />
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEmployeeBeingEdited(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog
        open={Boolean(employeeBeingDeleted)}
        onClose={() => setEmployeeBeingDeleted(null)}
      >
        <DialogTitle>Delete this account?</DialogTitle>
        <DialogContent>
          <Typography>
            {employeeBeingDeleted?.full_name}&apos;s account will move to Deleted employees,
            where an administrator can restore it later.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmployeeBeingDeleted(null)}>Cancel</Button>
          <Button
            color="error"
            onClick={handleDeleteEmployee}
            disabled={loading}
          >
            {loading ? 'Deleting…' : 'Delete account'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default App
