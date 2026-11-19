import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Chip,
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
  Paper,
  Snackbar,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField as MuiTextField,
  Typography,
  Popover,
  Tooltip,
  Radio,
  RadioGroup,
  FormControl,
  FormLabel,
} from '@mui/material'
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined'
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Groups2OutlinedIcon from '@mui/icons-material/Groups2Outlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined'
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined'
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded'
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined'
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined'
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined'
import PriceChangeOutlinedIcon from '@mui/icons-material/PriceChangeOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import SendOutlinedIcon from '@mui/icons-material/SendOutlined'
import ViewColumnOutlinedIcon from '@mui/icons-material/ViewColumnOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined'
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined'
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded'
import ClearAllRoundedIcon from '@mui/icons-material/ClearAllRounded'
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined'
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined'
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded'
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined'
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined'
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined'
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import './App.css'

const rawApiUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const API_URL = (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`).replace(/\/+$/, '')
const BACKEND_BASE_URL = API_URL.replace(/\/api$/, '')

function getMediaUrl(url) {
  if (!url) return undefined
  if (url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  const cleanUrl = url.startsWith('/') ? url : `/${url}`
  return BACKEND_BASE_URL ? `${BACKEND_BASE_URL}${cleanUrl}` : cleanUrl
}
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const TODAY = new Date().toISOString().slice(0, 10)

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'other', label: 'Other' },
]

const SALES_COLUMNS_CONFIG = [
  { key: 'sl_no', label: 'Sl. no.' },
  { key: 'date', label: 'Date' },
  { key: 'receipt_number', label: 'Receipt no.' },
  { key: 'payor_name', label: 'Payor name' },
  { key: 'client_name', label: 'Client name' },
  { key: 'mobile_number', label: 'Mobile number' },
  { key: 'address', label: 'Address' },
  { key: 'office_location', label: 'Office location' },
  { key: 'plan', label: 'Plan' },
  { key: 'payment_method', label: 'Payment method' },
  { key: 'plan_expiry', label: 'Plan expiry' },
  { key: 'amount', label: 'Amount' },
  { key: 'received', label: 'Received' },
  { key: 'refunded', label: 'Refunded' },
  { key: 'cre', label: 'CRE' },
  { key: 'assigned_to', label: 'Assigned to' },
  { key: 'created_by', label: 'Created by' },
  { key: 'created_at', label: 'Created date & time' },
  { key: 'payment_status', label: 'Payment status' },
  { key: 'actions', label: 'Actions' },
]

const DEFAULT_SALES_VISIBLE_COLUMNS = {
  sl_no: true,
  date: true,
  receipt_number: true,
  payor_name: true,
  client_name: true,
  mobile_number: true,
  address: true,
  office_location: true,
  plan: true,
  payment_method: true,
  plan_expiry: true,
  amount: true,
  received: true,
  refunded: true,
  cre: true,
  assigned_to: true,
  created_by: true,
  created_at: true,
  payment_status: true,
  actions: true,
}

const formatSalesDate = (isoDate) => {
  if (!isoDate) return ''
  const [year, month, day] = isoDate.split('-')
  return `${day}-${month}-${year}`
}

const formatSalesDateTime = (isoDateTime) => {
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
const formatSalesMonth = (yearMonth) => {
  const [year, month] = yearMonth.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
const parseSalesDate = (displayDate) => {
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
const calculatePlanExpiry = (saleDate, durationMonths) => {
  if (!saleDate || !durationMonths) return ''
  const [year, month, day] = saleDate.split('-').map(Number)
  const targetMonth = month - 1 + Number(durationMonths)
  const targetYear = year + Math.floor(targetMonth / 12)
  const monthIndex = targetMonth % 12
  const lastDay = new Date(Date.UTC(targetYear, monthIndex + 1, 0)).getUTCDate()
  const expiry = new Date(Date.UTC(targetYear, monthIndex, Math.min(day, lastDay)))
  return expiry.toISOString().slice(0, 10)
}
const ROLE_LABELS = {
  admin: 'Administrator',
  manager: 'Manager',
  team_leader: 'Team leader',
  employee: 'Employee',
}

function TextField({
  InputProps,
  InputLabelProps,
  SelectProps,
  inputProps,
  slotProps,
  ...props
}) {
  return (
    <MuiTextField
      {...props}
      slotProps={{
        ...slotProps,
        input: { ...InputProps, ...slotProps?.input },
        inputLabel: { ...InputLabelProps, ...slotProps?.inputLabel },
        htmlInput: { ...inputProps, ...slotProps?.htmlInput },
        select: { ...SelectProps, ...slotProps?.select },
      }}
    />
  )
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

async function parseJsonResponse(response) {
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
  const isAdminLogin = window.location.pathname === '/pgadmin'
    || window.location.pathname === '/admin-login'
  const [token, setToken] = useState(() => sessionStorage.getItem('employeeAccess'))
  const [currentEmployee, setCurrentEmployee] = useState(getStoredEmployee)
  const isAdministrator = currentEmployee?.role === 'admin'
  const isManager = currentEmployee?.role === 'manager'
  const isTeamLeader = currentEmployee?.role === 'team_leader'
  const isAccountsDepartment = Boolean(
    (currentEmployee?.department || '').trim().toLowerCase() === 'accounts'
    || (currentEmployee?.designation || '').trim().toLowerCase() === 'accountant'
  )
  const [employees, setEmployees] = useState([])
  const [inventoryItems, setInventoryItems] = useState([])
  const [salesEntries, setSalesEntries] = useState([])
  const [deletedSalesEntries, setDeletedSalesEntries] = useState([])
  const [salesEmployees, setSalesEmployees] = useState([])
  const [salesPlans, setSalesPlans] = useState([])
  const [salesLoading, setSalesLoading] = useState(true)
  const [salesCreateOpen, setSalesCreateOpen] = useState(false)
  const [salesPlanDialogOpen, setSalesPlanDialogOpen] = useState(false)
  const [salesPlanBeingEdited, setSalesPlanBeingEdited] = useState(null)
  const [salesPlanBeingDeleted, setSalesPlanBeingDeleted] = useState(null)
  const [salesEntryBeingEdited, setSalesEntryBeingEdited] = useState(null)
  const [salesEntryBeingDeleted, setSalesEntryBeingDeleted] = useState(null)
  const [salesSaleDate, setSalesSaleDate] = useState(formatSalesDate(TODAY))
  const [salesSelectedPlanId, setSalesSelectedPlanId] = useState('')
  const [salesPaymentStatus, setSalesPaymentStatus] = useState('paid')
  const [salesPaymentMethod, setSalesPaymentMethod] = useState('UPI')
  const [salesPaymentMethodFilter, setSalesPaymentMethodFilter] = useState('')
  const [paymentMethodDialogOpen, setPaymentMethodDialogOpen] = useState(false)
  const [newPaymentMethodName, setNewPaymentMethodName] = useState('')
  const [editingPaymentMethodId, setEditingPaymentMethodId] = useState(null)
  const [editingPaymentMethodName, setEditingPaymentMethodName] = useState('')
  const [salesAddress, setSalesAddress] = useState('')
  const [salesAmountReceived, setSalesAmountReceived] = useState('')
  const [salesRefundAmount, setSalesRefundAmount] = useState('')
  const [salesVisibleColumns, setSalesVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('sales_visible_columns_v1')
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          ...DEFAULT_SALES_VISIBLE_COLUMNS,
          ...parsed,
          assigned_to: parsed.assigned_to ?? true,
          created_by: parsed.created_by ?? true,
          created_at: parsed.created_at ?? true,
        }
      }
      return DEFAULT_SALES_VISIBLE_COLUMNS
    } catch {
      return DEFAULT_SALES_VISIBLE_COLUMNS
    }
  })
  const [columnSettingsAnchorEl, setColumnSettingsAnchorEl] = useState(null)
  const [salesMonthFilter, setSalesMonthFilter] = useState(TODAY.slice(0, 7))
  const [salesPaymentStatusFilter, setSalesPaymentStatusFilter] = useState('')
  const [salesPlanFilter, setSalesPlanFilter] = useState('')
  const [salesOfficeLocationFilter, setSalesOfficeLocationFilter] = useState('')
  const [salesSearchQuery, setSalesSearchQuery] = useState('')
  const [inventoryLoading, setInventoryLoading] = useState(true)
  const [inventoryCreateOpen, setInventoryCreateOpen] = useState(false)
  const [inventoryItemBeingEdited, setInventoryItemBeingEdited] = useState(null)
  const [inventoryItemBeingDeleted, setInventoryItemBeingDeleted] = useState(null)
  const [inventoryAssignedEmployeeIds, setInventoryAssignedEmployeeIds] = useState([])
  const [inventoryChargerStatus, setInventoryChargerStatus] = useState('')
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
    item_types: [],
    payment_methods: [],
  })
  const MANAGE_PAYMENT_METHODS_OPTION = '__manage_payment_methods__'
  const salesPaymentMethods = organizationOptions.payment_methods || []
  const salesPaymentMethodFilterOptions = [
    'All payment methods',
    ...Array.from(
      new Set([
        ...salesPaymentMethods.map((pm) => pm.name),
        ...salesEntries.map((e) => e.payment_method).filter(Boolean),
        ...salesEntries.map((e) => e.payment_method_display).filter(Boolean),
      ]),
    )
      .filter((name) => name !== 'All payment methods')
      .sort((a, b) => a.localeCompare(b)),
  ]
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeWorkspaceSection, setActiveWorkspaceSection] = useState('dashboard')
  const [employeeBeingEdited, setEmployeeBeingEdited] = useState(null)
  const [employeeBeingViewed, setEmployeeBeingViewed] = useState(null)
  const [employeeBeingPasswordReset, setEmployeeBeingPasswordReset] = useState(null)
  const [employeeBeingDeleted, setEmployeeBeingDeleted] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const imagePreviewUrl = useRef('')
  const [editSelectedImage, setEditSelectedImage] = useState(null)
  const [editImagePreview, setEditImagePreview] = useState('')
  const [removeEditImage, setRemoveEditImage] = useState(false)
  const editImagePreviewUrl = useRef('')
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

  // Notifications
  const [notifications, setNotifications] = useState([])
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0)
  const [notificationAnchorEl, setNotificationAnchorEl] = useState(null)

  // Leave Management
  const [leaveMatrix, setLeaveMatrix] = useState(null)
  const [leaveMatrixYear, setLeaveMatrixYear] = useState(new Date().getFullYear())
  const [leaveMatrixMonth, setLeaveMatrixMonth] = useState(new Date().getMonth() + 1)
  const [leaveMatrixLoading, setLeaveMatrixLoading] = useState(false)
  const [leaveMatrixSearch, setLeaveMatrixSearch] = useState('')
  const [leaveMatrixOfficeFilter, setLeaveMatrixOfficeFilter] = useState('')
  const [leaveMatrixDeptFilter, setLeaveMatrixDeptFilter] = useState('')
  const [leaveRequests, setLeaveRequests] = useState([])
  const [leaveSummary, setLeaveSummary] = useState(null)
  const [leaveAuthorities, setLeaveAuthorities] = useState(null)
  const [leaveTab, setLeaveTab] = useState('matrix')
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('all')
  const [applyLeaveOpen, setApplyLeaveOpen] = useState(false)
  const [applyLeaveType, setApplyLeaveType] = useState('casual')
  const [applyDurationType, setApplyDurationType] = useState('full')
  const [applyHalfDayPeriod, setApplyHalfDayPeriod] = useState('morning')
  const [applyStartDate, setApplyStartDate] = useState(formatSalesDate(TODAY))
  const [applyEndDate, setApplyEndDate] = useState(formatSalesDate(TODAY))
  const [applyReason, setApplyReason] = useState('')
  const [leaveBeingRecommended, setLeaveBeingRecommended] = useState(null)
  const [recommendRemarks, setRecommendRemarks] = useState('')
  const [leaveBeingApproved, setLeaveBeingApproved] = useState(null)
  const [approveRemarks, setApproveRemarks] = useState('')
  const [leaveBeingRejected, setLeaveBeingRejected] = useState(null)
  const [rejectionReasonInput, setRejectionReasonInput] = useState('')
  const [authorityConfigOpen, setAuthorityConfigOpen] = useState(false)
  const [editingAuthorityConfig, setEditingAuthorityConfig] = useState(null)
  const [selectedAuthorityScope, setSelectedAuthorityScope] = useState('office')
  const [selectedAuthorityOfficeId, setSelectedAuthorityOfficeId] = useState('')
  const [selectedRecommenderId, setSelectedRecommenderId] = useState('')
  const [selectedRecommender2Id, setSelectedRecommender2Id] = useState('')
  const [selectedApproverId, setSelectedApproverId] = useState('')
  const [deletingAuthorityConfig, setDeletingAuthorityConfig] = useState(null)
  const [leaveBeingDeleted, setLeaveBeingDeleted] = useState(null)

  // Monthly Leave Report states
  const [leaveReportOpen, setLeaveReportOpen] = useState(false)
  const [leaveReportYear, setLeaveReportYear] = useState(() => new Date().getFullYear())
  const [leaveReportMonth, setLeaveReportMonth] = useState(() => new Date().getMonth() + 1)
  const [leaveReportOffice, setLeaveReportOffice] = useState('')
  const [leaveReportDept, setLeaveReportDept] = useState('')
  const [leaveReportStatus, setLeaveReportStatus] = useState('all')
  const [leaveReportData, setLeaveReportData] = useState(null)
  const [leaveReportLoading, setLeaveReportLoading] = useState(false)

  const isLeaveAuthority = Boolean(
    currentEmployee?.is_leave_authority
    || leaveSummary?.is_leave_authority
    || (leaveSummary?.my_pending_actions_count && leaveSummary.my_pending_actions_count > 0)
    || (leaveRequests || []).some((r) => r.can_recommend || r.can_approve)
  )
  const canManageLeaves = Boolean(
    isAdministrator || isManager || isTeamLeader || isAccountsDepartment || isLeaveAuthority
  )

  useEffect(() => () => {
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
    if (editImagePreviewUrl.current) URL.revokeObjectURL(editImagePreviewUrl.current)
  }, [])

  useEffect(() => {
    if (window.location.pathname === '/admin-login') {
      window.history.replaceState(null, '', `/pgadmin${window.location.search}${window.location.hash}`)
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
            employee.can_manage_inventory
            && employee.role !== 'admin'
            && !employee.can_manage_employee_directory
            && !employee.can_manage_sales
          ) {
            setActiveWorkspaceSection('inventory')
          }
          if (
            employee.can_manage_sales
            && employee.role !== 'admin'
            && !employee.can_manage_employee_directory
            && !employee.can_manage_inventory
          ) {
            setActiveWorkspaceSection('sales')
          }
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
          if (employee.can_manage_inventory) {
            return apiFetch(`${API_URL}/inventory-assignees/`).then(async (response) => {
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
    setInventoryItems([])
    setInventoryLoading(false)
    setInventoryCreateOpen(false)
    setInventoryItemBeingEdited(null)
    setInventoryItemBeingDeleted(null)
    setInventoryAssignedEmployeeIds([])
    setDisabledEmployees([])
    setDeletedEmployees([])
    setLoginHistory([])
    setLoginHistoryLoading(false)
    setEmployeeActivity([])
    setEmployeeActivityLoading(false)
    setOrganizationOptions({
      office_locations: [],
      departments: [],
      item_types: [],
      payment_methods: [],
    })
    setSalesPaymentMethodFilter('')
    setPaymentMethodDialogOpen(false)
    setSalesEntries([])
    setDeletedSalesEntries([])
    setSalesEmployees([])
    setSalesPlans([])
    setSalesLoading(false)
    setSalesCreateOpen(false)
    setSalesPlanDialogOpen(false)
    setSalesPlanBeingEdited(null)
    setSalesPlanBeingDeleted(null)
    setSalesSaleDate(formatSalesDate(TODAY))
    setSalesSelectedPlanId('')
    setNotifications([])
    setUnreadNotificationsCount(0)
    setNotificationAnchorEl(null)
    setLeaveMatrix(null)
    setLeaveRequests([])
    setLeaveSummary(null)
    setLeaveAuthorities(null)
    setAuthorityConfigOpen(false)
    setEditingAuthorityConfig(null)
    setSelectedAuthorityScope('office')
    setSelectedAuthorityOfficeId('')
    setSelectedRecommenderId('')
    setSelectedApproverId('')
    setDeletingAuthorityConfig(null)
  }

  const apiFetch = (url, options) => authenticatedFetch(url, options, {
    onTokenRefreshed: setToken,
    onSessionExpired: clearSession,
  })

  useEffect(() => {
    if (
      !token
      || (
        currentEmployee?.role !== 'admin'
        && !currentEmployee?.can_manage_employee_directory
        && !currentEmployee?.can_manage_inventory
      )
    ) return undefined
    let cancelled = false
    apiFetch(`${API_URL}/inventory-items/`)
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(getErrorMessage(data))
        return data
      })
      .then((data) => {
        if (!cancelled) setInventoryItems(data)
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice({
            open: true,
            message: error.message || 'Unable to load inventory.',
            severity: 'error',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setInventoryLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    token,
    currentEmployee?.role,
    currentEmployee?.can_manage_employee_directory,
    currentEmployee?.can_manage_inventory,
  ])

  useEffect(() => {
    if (
      !token
      || (
        currentEmployee?.role !== 'admin'
        && !currentEmployee?.can_manage_sales
        && !isAccountsDepartment
      )
    ) return undefined
    let cancelled = false
    Promise.all([
      apiFetch(`${API_URL}/sales/`),
      apiFetch(`${API_URL}/sales/deleted/`),
      apiFetch(`${API_URL}/sales-assignees/`),
      apiFetch(`${API_URL}/sales-plans/`),
    ])
      .then(async ([salesResponse, deletedResponse, employeesResponse, plansResponse]) => {
        const salesData = await salesResponse.json()
        const deletedData = await deletedResponse.json()
        const employeesData = await employeesResponse.json()
        const plansData = await plansResponse.json()
        if (!salesResponse.ok) throw new Error(getErrorMessage(salesData))
        if (!deletedResponse.ok) throw new Error(getErrorMessage(deletedData))
        if (!employeesResponse.ok) throw new Error(getErrorMessage(employeesData))
        if (!plansResponse.ok) throw new Error(getErrorMessage(plansData))
        if (!cancelled) {
          setSalesEntries(salesData)
          setDeletedSalesEntries(deletedData)
          setSalesEmployees(employeesData)
          setSalesPlans(plansData)
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice({
            open: true,
            message: error.message || 'Unable to load sales records.',
            severity: 'error',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setSalesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token, currentEmployee?.role, currentEmployee?.can_manage_sales, isAccountsDepartment, activeWorkspaceSection])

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

  const fetchNotifications = useCallback(() => {
    if (!token) return
    apiFetch(`${API_URL}/notifications/`)
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setNotifications(data.results || [])
        setUnreadNotificationsCount(data.unread_count || 0)
      })
      .catch(() => { })
  }, [token])

  const handleMarkNotificationRead = async (id) => {
    try {
      const res = await apiFetch(`${API_URL}/notifications/${id}/mark-read/`, { method: 'POST' })
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
        setUnreadNotificationsCount((prev) => Math.max(0, prev - 1))
      }
    } catch { }
  }

  const handleMarkAllNotificationsRead = async () => {
    try {
      const res = await apiFetch(`${API_URL}/notifications/mark-all-read/`, { method: 'POST' })
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
        setUnreadNotificationsCount(0)
      }
    } catch { }
  }

  const handleClearNotification = async (id) => {
    try {
      const res = await apiFetch(`${API_URL}/notifications/${id}/clear/`, { method: 'POST' })
      if (res.ok) {
        setNotifications((prev) => {
          const item = prev.find((n) => n.id === id)
          if (item && !item.is_read) {
            setUnreadNotificationsCount((c) => Math.max(0, c - 1))
          }
          return prev.filter((n) => n.id !== id)
        })
      }
    } catch { }
  }

  const handleClearAllNotifications = async () => {
    try {
      const res = await apiFetch(`${API_URL}/notifications/clear-all/`, { method: 'POST' })
      if (res.ok) {
        setNotifications([])
        setUnreadNotificationsCount(0)
      }
    } catch { }
  }

  const fetchLeaveMatrix = useCallback((year, month) => {
    if (!token) return
    setLeaveMatrixLoading(true)
    apiFetch(`${API_URL}/leave-matrix/?year=${year}&month=${month}`)
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setLeaveMatrix(data)
      })
      .catch(() => { })
      .finally(() => setLeaveMatrixLoading(false))
  }, [token])

  const fetchLeaveRequests = useCallback(() => {
    if (!token) return
    apiFetch(`${API_URL}/leave-requests/?scope=all_staff`)
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setLeaveRequests(data)
      })
      .catch(() => { })
  }, [token])

  const fetchLeaveSummary = useCallback(() => {
    if (!token) return
    apiFetch(`${API_URL}/leave-summary/`)
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setLeaveSummary(data)
      })
      .catch(() => { })
  }, [token])

  const fetchLeaveAuthorities = useCallback(() => {
    if (!token) return
    apiFetch(`${API_URL}/leave-authorities/`)
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setLeaveAuthorities(data)
      })
      .catch(() => { })
  }, [token])

  const navigatePreviousMonth = () => {
    if (leaveMatrixMonth === 1) {
      setLeaveMatrixYear((y) => y - 1)
      setLeaveMatrixMonth(12)
    } else {
      setLeaveMatrixMonth((m) => m - 1)
    }
  }

  const navigateNextMonth = () => {
    if (leaveMatrixMonth === 12) {
      setLeaveMatrixYear((y) => y + 1)
      setLeaveMatrixMonth(1)
    } else {
      setLeaveMatrixMonth((m) => m + 1)
    }
  }

  const resetToCurrentMonth = () => {
    const now = new Date()
    setLeaveMatrixYear(now.getFullYear())
    setLeaveMatrixMonth(now.getMonth() + 1)
  }

  useEffect(() => {
    if (!token) return undefined
    fetchNotifications()
    const handleVisibilityChange = () => {
      if (!document.hidden) fetchNotifications()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    const interval = setInterval(() => {
      if (!document.hidden) fetchNotifications()
    }, 45000)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [token, fetchNotifications])

  useEffect(() => {
    if (!token) return undefined
    fetchLeaveSummary()
  }, [token, fetchLeaveSummary])

  useEffect(() => {
    if (!token || activeWorkspaceSection !== 'leaves') return undefined
    if (canManageLeaves) {
      fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      fetchLeaveRequests()
      fetchLeaveAuthorities()
    } else {
      fetchLeaveRequests()
    }
  }, [token, activeWorkspaceSection, canManageLeaves, leaveMatrixYear, leaveMatrixMonth, fetchLeaveMatrix, fetchLeaveRequests, fetchLeaveAuthorities])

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
      let response = await fetch(`${API_URL}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(formData)),
      })
      let data = await parseJsonResponse(response)

      // If user attempted regular login with administrator credentials, seamlessly authenticate via admin endpoint
      if (!response.ok && !isAdminLogin && data?.detail?.includes('administrator sign-in')) {
        const adminResponse = await fetch(`${API_URL}/auth/admin/token/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(formData)),
        })
        const adminData = await parseJsonResponse(adminResponse)
        if (adminResponse.ok) {
          response = adminResponse
          data = adminData
        }
      }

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
      refreshSalesAssignees()
      showNotice(`${ROLE_LABELS[employee.role]} ${employee.full_name} created successfully.`)
    } catch (error) {
      showNotice(error.message || 'Unable to create this account.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenEditEmployee = (employee) => {
    if (editImagePreviewUrl.current) {
      URL.revokeObjectURL(editImagePreviewUrl.current)
      editImagePreviewUrl.current = ''
    }
    setEditSelectedImage(null)
    setRemoveEditImage(false)
    setEditImagePreview(employee.profile_picture || '')
    setEmployeeBeingEdited(employee)
  }

  const handleCloseEditEmployee = () => {
    if (editImagePreviewUrl.current) {
      URL.revokeObjectURL(editImagePreviewUrl.current)
      editImagePreviewUrl.current = ''
    }
    setEditSelectedImage(null)
    setRemoveEditImage(false)
    setEditImagePreview('')
    setEmployeeBeingEdited(null)
  }

  const handleEditImageChange = (event) => {
    const file = event.target.files?.[0] || null
    if (file && file.size > MAX_IMAGE_SIZE) {
      showNotice('Choose an image that is 5 MB or smaller.', 'error')
      return
    }
    if (editImagePreviewUrl.current) URL.revokeObjectURL(editImagePreviewUrl.current)
    editImagePreviewUrl.current = file ? URL.createObjectURL(file) : ''
    setEditSelectedImage(file)
    setRemoveEditImage(false)
    setEditImagePreview(editImagePreviewUrl.current || employeeBeingEdited?.profile_picture || '')
  }

  const handleRemoveEditImage = () => {
    if (editImagePreviewUrl.current) {
      URL.revokeObjectURL(editImagePreviewUrl.current)
      editImagePreviewUrl.current = ''
    }
    setEditSelectedImage(null)
    setRemoveEditImage(true)
    setEditImagePreview('')
  }

  const handleUpdateEmployee = async (event) => {
    event.preventDefault()
    if (!employeeBeingEdited) return
    const form = event.currentTarget
    const formData = new FormData(form)

    if (editSelectedImage) {
      if (editSelectedImage.size > MAX_IMAGE_SIZE) {
        showNotice('Choose an image that is 5 MB or smaller.', 'error')
        return
      }
      formData.set('profile_picture', editSelectedImage)
    } else if (removeEditImage) {
      formData.set('profile_picture', '')
    } else {
      formData.delete('profile_picture')
    }

    if (isAdministrator) {
      formData.set('can_manage_employee_directory', String(Boolean(employeeBeingEdited.can_manage_employee_directory)))
      formData.set('can_manage_inventory', String(Boolean(employeeBeingEdited.can_manage_inventory)))
      formData.set('can_manage_sales', String(Boolean(employeeBeingEdited.can_manage_sales)))
    }

    if (!formData.get('date_of_leaving')) {
      formData.delete('date_of_leaving')
    }
    for (const field of ['date_of_joining', 'basic_salary', 'office_location_id', 'department_id']) {
      if (!formData.get(field)) {
        formData.set(field, '')
      }
    }

    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/employees/${employeeBeingEdited.id}/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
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
      handleCloseEditEmployee()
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
    if (section === 'leaves') {
      if (canManageLeaves) {
        fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
        fetchLeaveAuthorities()
      }
      fetchLeaveRequests()
      fetchLeaveSummary()
    }
    if (section === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      document.getElementById(
        section === 'inventory'
          ? 'inventory-management'
          : ['sales', 'partial-payments', 'refunds', 'sales-deleted'].includes(section)
            ? 'sales-management'
            : section === 'leaves'
              ? 'leave-management'
              : section === 'login-history'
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

  const handleApplyLeave = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      const payload = {
        leave_type: applyLeaveType,
        duration_type: applyDurationType,
        start_date: applyStartDate,
        end_date: applyDurationType === 'half' ? applyStartDate : applyEndDate,
        half_day_period: applyDurationType === 'half' ? applyHalfDayPeriod : null,
        reason: applyReason,
      }
      const res = await apiFetch(`${API_URL}/leave-requests/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice('Leave application submitted successfully!')
      setApplyLeaveOpen(false)
      setApplyReason('')
      fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      fetchLeaveRequests()
      fetchLeaveSummary()
      fetchNotifications()
    } catch (err) {
      showNotice(err.message || 'Unable to apply for leave.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleRecommendLeave = async () => {
    if (!leaveBeingRecommended) return
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/leave-requests/${leaveBeingRecommended.id}/recommend/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remarks: recommendRemarks }),
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice(`Leave request for ${leaveBeingRecommended.employee_name} has been recommended!`)
      setLeaveBeingRecommended(null)
      setRecommendRemarks('')
      fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      fetchLeaveRequests()
      fetchLeaveSummary()
      fetchNotifications()
    } catch (err) {
      showNotice(err.message || 'Unable to recommend leave.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleApproveLeave = async () => {
    if (!leaveBeingApproved) return
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/leave-requests/${leaveBeingApproved.id}/approve/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remarks: approveRemarks }),
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice(`Leave request for ${leaveBeingApproved.employee_name} approved!`)
      setLeaveBeingApproved(null)
      setApproveRemarks('')
      fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      fetchLeaveRequests()
      fetchLeaveSummary()
      fetchNotifications()
    } catch (err) {
      showNotice(err.message || 'Unable to approve leave.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleRejectLeave = async () => {
    if (!leaveBeingRejected) return
    if (!rejectionReasonInput.trim()) {
      showNotice('Please enter a reason for rejection.', 'error')
      return
    }
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/leave-requests/${leaveBeingRejected.id}/reject/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectionReasonInput.trim() }),
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice(`Leave request for ${leaveBeingRejected.employee_name} rejected.`)
      setLeaveBeingRejected(null)
      setRejectionReasonInput('')
      fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      fetchLeaveRequests()
      fetchLeaveSummary()
      fetchNotifications()
    } catch (err) {
      showNotice(err.message || 'Unable to reject leave.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleCancelLeave = async (leave) => {
    if (!window.confirm(`Cancel leave application for ${leave.start_date}?`)) return
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/leave-requests/${leave.id}/cancel/`, {
        method: 'POST',
      })
      if (!res.ok) {
        const data = await parseJsonResponse(res)
        throw new Error(getErrorMessage(data))
      }
      showNotice('Leave request cancelled.')
      fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      fetchLeaveRequests()
      fetchLeaveSummary()
    } catch (err) {
      showNotice(err.message || 'Unable to cancel leave.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenAuthorityDialog = (config = null, defaultScope = 'office') => {
    if (config) {
      setEditingAuthorityConfig(config)
      setSelectedAuthorityScope(config.is_global_default ? 'global' : 'office')
      setSelectedAuthorityOfficeId(config.office_location_id || '')
      setSelectedRecommenderId(config.recommending_authority_id || '')
      setSelectedRecommender2Id(config.recommending_authority_2_id || '')
      setSelectedApproverId(config.approving_authority_id || '')
    } else {
      setEditingAuthorityConfig(null)
      setSelectedAuthorityScope(defaultScope)
      setSelectedAuthorityOfficeId('')
      setSelectedRecommenderId('')
      setSelectedRecommender2Id('')
      setSelectedApproverId('')
    }
    setAuthorityConfigOpen(true)
  }

  const handleSaveAuthorityConfig = async (event) => {
    event.preventDefault()
    if (selectedAuthorityScope === 'office' && !selectedAuthorityOfficeId) {
      showNotice('Please select an office location.', 'error')
      return
    }
    setLoading(true)
    try {
      const payload = {
        recommending_authority_id: selectedRecommenderId || null,
        recommending_authority_2_id: selectedRecommender2Id || null,
        approving_authority_id: selectedApproverId || null,
        is_global_default: selectedAuthorityScope === 'global',
        office_location_id: selectedAuthorityScope === 'office' ? selectedAuthorityOfficeId : null,
      }
      if (editingAuthorityConfig?.id) {
        payload.id = editingAuthorityConfig.id
      }
      const res = await apiFetch(`${API_URL}/leave-authorities/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice('Leave authority configuration saved successfully!')
      setAuthorityConfigOpen(false)
      setEditingAuthorityConfig(null)
      fetchLeaveAuthorities()
    } catch (err) {
      showNotice(err.message || 'Unable to save authorities.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAuthorityConfig = async (config) => {
    if (!config?.id) return
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/leave-authorities/${config.id}/`, {
        method: 'DELETE',
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice(`Authority rule for ${config.office_location_name || 'office'} removed.`)
      setDeletingAuthorityConfig(null)
      fetchLeaveAuthorities()
    } catch (err) {
      showNotice(err.message || 'Unable to delete authority rule.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteLeaveRequest = async () => {
    if (!leaveBeingDeleted?.id) return
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/leave-requests/${leaveBeingDeleted.id}/`, {
        method: 'DELETE',
      })
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))

      showNotice(data.message || `Leave request #${leaveBeingDeleted.id} deleted successfully.`)
      setLeaveBeingDeleted(null)
      fetchLeaveRequests()
      fetchLeaveSummary()
      if (canManageLeaves) {
        fetchLeaveMatrix(leaveMatrixYear, leaveMatrixMonth)
      }
    } catch (err) {
      showNotice(err.message || 'Unable to delete leave request.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const fetchLeaveReport = useCallback(async (year, month, office = '', dept = '', st = 'all') => {
    if (!token) return
    setLeaveReportLoading(true)
    try {
      const params = new URLSearchParams({
        year: String(year),
        month: String(month),
      })
      if (office) params.append('office', office)
      if (dept) params.append('department', dept)
      if (st && st !== 'all') params.append('status', st)

      const res = await apiFetch(`${API_URL}/leave-report/?${params.toString()}`)
      const data = await parseJsonResponse(res)
      if (!res.ok) throw new Error(getErrorMessage(data))
      setLeaveReportData(data)
    } catch (err) {
      showNotice(err.message || 'Unable to load leave report.', 'error')
    } finally {
      setLeaveReportLoading(false)
    }
  }, [token])

  const handleOpenLeaveReportDialog = () => {
    const curYear = new Date().getFullYear()
    const curMonth = new Date().getMonth() + 1
    setLeaveReportYear(curYear)
    setLeaveReportMonth(curMonth)
    setLeaveReportOffice('')
    setLeaveReportDept('')
    setLeaveReportStatus('all')
    setLeaveReportOpen(true)
    fetchLeaveReport(curYear, curMonth, '', '', 'all')
  }

  const downloadLeaveReportExcel = () => {
    const params = new URLSearchParams({
      year: String(leaveReportYear),
      month: String(leaveReportMonth),
      export: 'excel',
    })
    if (leaveReportOffice) params.append('office', leaveReportOffice)
    if (leaveReportDept) params.append('department', leaveReportDept)
    if (leaveReportStatus && leaveReportStatus !== 'all') params.append('status', leaveReportStatus)

    apiFetch(`${API_URL}/leave-report/?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error('Download failed')
        return res.blob()
      })
      .then((blob) => {
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `Leave_Report_${leaveReportData?.period?.month_name?.replace(' ', '_') || 'Month'}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
        showNotice('Excel / CSV report downloaded successfully!')
      })
      .catch((err) => {
        showNotice(err.message || 'Unable to download Excel report.', 'error')
      })
  }

  const downloadLeaveReportPdf = async () => {
    if (!leaveReportData?.records) return
    try {
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const left = 14
      const right = pageWidth - 14

      // Header
      pdf.setFontSize(16)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(20, 30, 70)
      pdf.text('Paanigraha CRM — Monthly Leave & Attendance Report', left, 14)

      pdf.setFontSize(9)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(110, 115, 130)
      pdf.text(
        `Period: ${leaveReportData?.period?.month_name || ''}   ·   Generated on: ${new Date().toLocaleDateString('en-GB')}`,
        left,
        20,
      )

      // Summary Banner
      pdf.setDrawColor(215, 225, 245)
      pdf.setFillColor(246, 249, 255)
      pdf.roundedRect(left, 23, right - left, 14, 2, 2, 'FD')

      pdf.setFontSize(9)
      pdf.setTextColor(30, 45, 95)
      const s = leaveReportData?.summary || {}
      const summaryText = `Total Applications: ${s.total_applications || 0}   |   Approved Leaves: ${s.approved_count || 0} (${s.total_days_approved || 0} Days Taken)   |   Awaiting Action: ${s.pending_count || 0}   |   Rejected: ${s.rejected_count || 0}`
      pdf.text(summaryText, left + 4, 32)

      // Table Setup
      const headers = [
        'Sl', 'Employee Name', 'Emp ID', 'Office', 'Department', 'Type', 'Dur', 'Dates', 'Days', 'Status', 'Recommender(s)', 'Approver', 'Reason'
      ]
      const colWidths = [10, 36, 18, 22, 22, 16, 14, 30, 12, 20, 30, 24, 35]
      const scale = (right - left) / colWidths.reduce((a, b) => a + b, 0)
      const widths = colWidths.map((w) => w * scale)

      let y = 44

      const drawTableHeader = () => {
        pdf.setFillColor(236, 242, 254)
        pdf.rect(left, y - 4, right - left, 7, 'F')
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(8)
        pdf.setTextColor(30, 40, 70)
        let curX = left + 1
        headers.forEach((h, i) => {
          pdf.text(h, curX, y)
          curX += widths[i]
        })
        pdf.setDrawColor(195, 205, 225)
        pdf.line(left, y + 3, right, y + 3)
        y += 7
      }

      drawTableHeader()

      // Rows
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7.5)
      const records = leaveReportData.records || []

      for (let i = 0; i < records.length; i++) {
        const r = records[i]
        if (y > pageHeight - 16) {
          pdf.addPage()
          y = 16
          drawTableHeader()
        }

        if (i % 2 === 1) {
          pdf.setFillColor(252, 253, 255)
          pdf.rect(left, y - 3.5, right - left, 6, 'F')
        }

        let curX = left + 1
        const datesStr = r.start_date === r.end_date ? r.start_date : `${r.start_date} → ${r.end_date}`
        const durStr = r.duration_type === 'half' ? '½ Day' : 'Full'

        const rowValues = [
          String(r.sl_no),
          (r.employee_name || '').slice(0, 22),
          r.employee_code || '',
          (r.office_location || '').slice(0, 14),
          (r.department || '').slice(0, 14),
          (r.leave_type_label || '').replace(' Leave', '').slice(0, 10),
          durStr,
          datesStr,
          `${r.total_days}d`,
          r.status_label,
          (r.recommending_authorities || '').slice(0, 20),
          (r.approving_authority || '').slice(0, 16),
          (r.reason || '').slice(0, 24),
        ]

        rowValues.forEach((val, ci) => {
          if (ci === 9) {
            if (r.status === 'approved') pdf.setTextColor(22, 101, 52)
            else if (r.status === 'recommended') pdf.setTextColor(30, 64, 175)
            else if (r.status === 'pending') pdf.setTextColor(180, 83, 9)
            else if (r.status === 'rejected') pdf.setTextColor(185, 28, 28)
            else pdf.setTextColor(100, 100, 100)
          } else {
            pdf.setTextColor(40, 40, 40)
          }
          pdf.text(val, curX, y)
          curX += widths[ci]
        })

        pdf.setDrawColor(240, 243, 250)
        pdf.line(left, y + 2.5, right, y + 2.5)
        y += 6
      }

      // Page numbers in footer
      const totalPages = pdf.internal.getNumberOfPages()
      for (let p = 1; p <= totalPages; p++) {
        pdf.setPage(p)
        pdf.setFontSize(7)
        pdf.setTextColor(150)
        pdf.text(`Paanigraha CRM Monthly Leave Report · Page ${p} of ${totalPages}`, left, pageHeight - 6)
      }

      pdf.save(`Leave_Report_${leaveReportData?.period?.month_name?.replace(' ', '_') || 'Month'}.pdf`)
      showNotice('PDF report downloaded successfully!')
    } catch (err) {
      showNotice(err.message || 'Unable to download PDF report.', 'error')
    }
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

  const refreshSalesAssignees = async () => {
    try {
      const response = await apiFetch(`${API_URL}/sales-assignees/`)
      if (response.ok) {
        const data = await response.json()
        setSalesEmployees(data)
      }
    } catch {
      // Ignore background refresh failure
    }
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

  const openManageItemTypes = () => {
    setOptionCategory('item_type')
    setOrganizationOptionsOpen(true)
  }

  const openManageSalesPlans = () => {
    setSalesPlanBeingEdited(null)
    setSalesPlanDialogOpen(true)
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

  const handleCreateInventoryItem = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const item = Object.fromEntries(formData)
    item.assigned_employee_ids = inventoryAssignedEmployeeIds
    item.charger_status = inventoryChargerStatus
    const isEditing = Boolean(inventoryItemBeingEdited)
    const endpoint = isEditing
      ? `${API_URL}/inventory-items/${inventoryItemBeingEdited.id}/`
      : `${API_URL}/inventory-items/`
    setLoading(true)
    try {
      const response = await apiFetch(endpoint, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(data))
      setInventoryItems((current) => isEditing
        ? current.map((currentItem) => (
          currentItem.id === data.id ? data : currentItem
        ))
        : [...current, data])
      setInventoryCreateOpen(false)
      setInventoryItemBeingEdited(null)
      setInventoryAssignedEmployeeIds([])
      setInventoryChargerStatus('')
      form.reset()
      showNotice(isEditing
        ? `Inventory item ${data.index_no} updated.`
        : `${data.index_no} added to inventory.`)
    } catch (error) {
      showNotice(error.message || 'Unable to save this inventory item.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSalesEntry = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const entry = Object.fromEntries(new FormData(form))
    if (isTeamLeader && teamLeaderOfficeId) {
      entry.office_location_id = teamLeaderOfficeId
    }
    const saleDate = parseSalesDate(entry.date)
    if (!saleDate) {
      showNotice('Enter the sale date in DD-MM-YYYY format using a valid date.', 'error')
      return
    }
    entry.date = saleDate
    if (!entry.assigned_to_id) {
      entry.assigned_to_id = null
    }
    const editingEntry = salesEntryBeingEdited
    if (editingEntry && String(entry.plan_id) === String(editingEntry.plan_id)) {
      delete entry.plan_id
    }
    const endpoint = editingEntry
      ? `${API_URL}/sales/${editingEntry.id}/`
      : `${API_URL}/sales/`
    setLoading(true)
    try {
      const response = await apiFetch(endpoint, {
        method: editingEntry ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data))
      setSalesEntries((current) => editingEntry
        ? current.map((salesEntry) => salesEntry.id === data.id ? data : salesEntry)
        : [data, ...current])
      setSalesCreateOpen(false)
      setSalesEntryBeingEdited(null)
      setSalesPaymentStatus('paid')
      setSalesPaymentMethod('upi')
      setSalesAddress('')
      setSalesAmountReceived('')
      setSalesRefundAmount('')
      form.reset()
      showNotice(editingEntry
        ? `Sales entry ${data.sl_no} updated.`
        : `Sales entry ${data.sl_no} saved.`)
      if (data.payment_status === 'refund') navigateWorkspace('refunds')
    } catch (error) {
      showNotice(error.message || 'Unable to save this sales entry.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const openEditSalesEntry = (entry) => {
    refreshSalesAssignees()
    setSalesEntryBeingEdited(entry)
    setSalesSaleDate(formatSalesDate(entry.date))
    setSalesSelectedPlanId(String(entry.plan_id))
    setSalesPaymentStatus(entry.payment_status)
    setSalesPaymentMethod(entry.payment_method || 'upi')
    setSalesAddress(entry.address || '')
    setSalesAmountReceived(String(entry.amount_received ?? ''))
    setSalesRefundAmount(String(entry.refund_amount ?? '0'))
    setSalesCreateOpen(true)
  }

  const handleDeleteSalesEntry = async () => {
    if (!salesEntryBeingDeleted) return
    setLoading(true)
    try {
      const response = await apiFetch(
        `${API_URL}/sales/${salesEntryBeingDeleted.id}/`,
        { method: 'DELETE' },
      )
      if (!response.ok) {
        const data = await response.json()
        throw new Error(getErrorMessage(data))
      }
      setSalesEntries((current) => current.filter(
        (entry) => entry.id !== salesEntryBeingDeleted.id,
      ))
      setDeletedSalesEntries((current) => [{
        ...salesEntryBeingDeleted,
        deleted_at: new Date().toISOString(),
      }, ...current])
      showNotice(`Sales entry ${salesEntryBeingDeleted.sl_no} deleted.`)
      setSalesEntryBeingDeleted(null)
    } catch (error) {
      showNotice(error.message || 'Unable to delete this sales entry.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleRestoreSalesEntry = async (entry) => {
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/sales/${entry.id}/restore/`, {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) throw new Error(getErrorMessage(data))
      setDeletedSalesEntries((current) => current.filter(
        (deletedEntry) => deletedEntry.id !== entry.id,
      ))
      setSalesEntries((current) => [data, ...current])
      showNotice(`Sales entry ${data.sl_no} restored.`)
    } catch (error) {
      showNotice(error.message || 'Unable to restore this sales entry.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const downloadSalesPdf = async () => {
    try {
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ orientation: 'landscape' })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const left = 14
      const right = pageWidth - 14
      const title = activeWorkspaceSection === 'refunds'
        ? 'Refunds'
        : activeWorkspaceSection === 'partial-payments'
          ? 'Partial Payments'
          : activeWorkspaceSection === 'sales-deleted'
            ? 'Deleted Sales Entries'
            : 'Sales Entries'

      pdf.setFontSize(18)
      pdf.text(title, left, 16)
      pdf.setFontSize(10)
      pdf.text(
        `Month: ${salesMonthFilter ? formatSalesMonth(salesMonthFilter) : 'All months'}`,
        left,
        23,
      )
      const officeFilter = organizationOptions.office_locations.find(
        (location) => String(location.id) === salesOfficeLocationFilter,
      )
      if (officeFilter) pdf.text(`Office: ${officeFilter.name}`, left, 29)
      if (salesPlanFilter) {
        const selectedPlan = salesPlans.find((plan) => String(plan.id) === salesPlanFilter)
        pdf.text(`Plan: ${selectedPlan?.name || ''}`, left, officeFilter ? 35 : 29)
      }

      const headers = [
        'Sl. No.', 'Date', 'Receipt No.', 'Payor', 'Client', 'Mobile',
        'Office', 'Plan', 'Expiry', 'Amount', 'Received', 'Refunded', 'CRE', 'Assigned To', 'Created By', 'Status',
      ]
      const columnWidths = [11, 16, 18, 18, 18, 17, 18, 19, 16, 17, 17, 17, 25, 25, 22, 16]
      const widthsTotal = columnWidths.reduce((sum, width) => sum + width, 0)
      const scale = Math.min(1, (right - left) / widthsTotal)
      const widths = columnWidths.map((width) => width * scale)
      const pageHeight = pdf.internal.pageSize.getHeight()
      let y = 31
      if (salesOfficeLocationFilter) y += 6
      if (salesPlanFilter) y += 6
      if (salesPaymentMethodFilter) {
        pdf.text(`Payment method: ${salesPaymentMethodFilter}`, left, y)
        y += 6
      }

      const drawRow = (values, header = false) => {
        const lines = values.map((value, index) => (
          pdf.splitTextToSize(String(value || '-'), widths[index] - 2)
        ))
        const rowHeight = Math.max(8, ...lines.map((cellLines) => cellLines.length * 4 + 2))
        if (y + rowHeight > pageHeight - 14) {
          pdf.addPage()
          y = 15
        }
        let x = left
        pdf.setFont('helvetica', header ? 'bold' : 'normal')
        lines.forEach((cellLines, index) => {
          pdf.rect(x, y - 5, widths[index], rowHeight)
          pdf.text(cellLines, x + 1, y)
          x += widths[index]
        })
        y += rowHeight
      }

      drawRow(headers, true)
      displayedSalesEntries.forEach((entry) => drawRow([
        entry.sl_no,
        formatSalesDate(entry.date),
        entry.receipt_number,
        entry.payor_name,
        entry.client_name,
        entry.mobile_number,
        entry.office_location,
        entry.plan_name,
        formatSalesDate(entry.plan_expiry_date),
        `INR ${Number(entry.amount).toFixed(2)}`,
        `INR ${Number(entry.amount_received || 0).toFixed(2)}`,
        `INR ${Number(entry.refund_amount || 0).toFixed(2)}`,
        `${entry.cre_name} / ${entry.cre_employee_id}${entry.cre_username ? ` (@${entry.cre_username})` : ''}`,
        entry.assigned_to_name ? `${entry.assigned_to_name} / ${entry.assigned_to_employee_id}${entry.assigned_to_username ? ` (@${entry.assigned_to_username})` : ''}` : '—',
        entry.created_by_name || entry.created_by_username || '—',
        entry.payment_status,
      ]))
      const totals = displayedSalesEntries.reduce((summary, entry) => ({
        amount: summary.amount + Number(entry.amount || 0),
        received: summary.received + Number(entry.amount_received || 0),
        refunded: summary.refunded + Number(entry.refund_amount || 0),
      }), { amount: 0, received: 0, refunded: 0 })
      drawRow([
        'TOTAL', '', '', '', '', '', '', '', '',
        `INR ${totals.amount.toFixed(2)}`,
        `INR ${totals.received.toFixed(2)}`,
        `INR ${totals.refunded.toFixed(2)}`,
        '', '', '', '',
      ], true)
      const netTotal = activeWorkspaceSection === 'refunds'
        ? -totals.refunded
        : totals.received - totals.refunded
      const summaryLines = pdf.splitTextToSize(
        `Total amount: INR ${totals.amount.toFixed(2)} | Total received: INR ${totals.received.toFixed(2)} | Total refunded: INR ${totals.refunded.toFixed(2)} | Net total: INR ${netTotal.toFixed(2)}`,
        right - left,
      )
      if (y + summaryLines.length * 5 > pageHeight - 10) {
        pdf.addPage()
        y = 15
      }
      pdf.setFont('helvetica', 'bold')
      pdf.text(summaryLines, left, y + 5)
      const filterSuffix = [
        salesMonthFilter || 'all-months',
        salesPaymentMethodFilter ? salesPaymentMethodFilter.toLowerCase().replaceAll(' ', '-') : '',
      ].filter(Boolean).join('-')
      pdf.save(
        `${title.toLowerCase().replaceAll(' ', '-')}-${filterSuffix}.pdf`,
      )
    } catch (error) {
      showNotice(error.message || 'Unable to create the sales PDF.', 'error')
    }
  }

  const handleSendDailySalesSummary = async () => {
    if (!window.confirm("Send today's sales summary for Kozhikode & Vatakara offices to the Telegram group now?")) {
      return
    }
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/sales/send-daily-summary/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data))
      showNotice(data.detail || 'Daily sales summary sent to Telegram successfully!')
    } catch (error) {
      showNotice(error.message || 'Unable to send daily sales summary.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSalesPlan = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const planData = Object.fromEntries(new FormData(form))
    const editing = Boolean(salesPlanBeingEdited)
    const endpoint = editing
      ? `${API_URL}/sales-plans/${salesPlanBeingEdited.id}/`
      : `${API_URL}/sales-plans/`
    setLoading(true)
    try {
      const response = await apiFetch(endpoint, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(planData),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data))
      setSalesPlans((current) => editing
        ? current.map((plan) => (plan.id === data.id ? data : plan))
        : [...current, data].sort((left, right) => left.name.localeCompare(right.name)))
      if (!editing) setSalesSelectedPlanId(String(data.id))
      setSalesPlanBeingEdited(null)
      form.reset()
      showNotice(editing ? 'Sales plan updated.' : 'Sales plan added.')
    } catch (error) {
      showNotice(error.message || 'Unable to save this sales plan.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteSalesPlan = async (plan) => {
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/sales-plans/${plan.id}/`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        const data = await parseJsonResponse(response)
        throw new Error(getErrorMessage(data))
      }
      setSalesPlans((current) => current.filter((item) => item.id !== plan.id))
      if (String(plan.id) === String(salesSelectedPlanId)) {
        setSalesSelectedPlanId('')
      }
      setSalesPlanBeingEdited((current) => (
        current?.id === plan.id ? null : current
      ))
      setSalesPlanBeingDeleted(null)
      showNotice(`${plan.name} plan removed.`)
    } catch (error) {
      showNotice(error.message || 'Unable to remove this sales plan.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePaymentMethod = async (event) => {
    event.preventDefault()
    const name = newPaymentMethodName.trim()
    if (!name) return
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/organization-options/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ category: 'payment_method', name }),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data))
      await refreshOrganizationOptions()
      setSalesPaymentMethod(data.name)
      setNewPaymentMethodName('')
      showNotice(`Payment method "${data.name}" added.`)
    } catch (error) {
      showNotice(error.message || 'Unable to add payment method.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDeletePaymentMethod = async (pm) => {
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/organization-options/${pm.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const data = await parseJsonResponse(response)
        throw new Error(getErrorMessage(data))
      }
      await refreshOrganizationOptions()
      if (salesPaymentMethod === pm.name) {
        const remaining = (organizationOptions.payment_methods || []).filter((item) => item.id !== pm.id)
        setSalesPaymentMethod(remaining[0]?.name || '')
      }
      if (salesPaymentMethodFilter === pm.name) {
        setSalesPaymentMethodFilter('')
      }
      showNotice(`Payment method "${pm.name}" removed.`)
    } catch (error) {
      showNotice(error.message || 'Unable to remove this payment method.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdatePaymentMethod = async (pm) => {
    const name = editingPaymentMethodName.trim()
    if (!name || name === pm.name) {
      setEditingPaymentMethodId(null)
      setEditingPaymentMethodName('')
      return
    }
    setLoading(true)
    try {
      const response = await apiFetch(`${API_URL}/organization-options/${pm.id}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data))
      await refreshOrganizationOptions()
      setSalesEntries((current) =>
        current.map((entry) =>
          entry.payment_method === pm.name || entry.payment_method_display === pm.name
            ? { ...entry, payment_method: data.name, payment_method_display: data.name }
            : entry
        )
      )
      if (salesPaymentMethod === pm.name) {
        setSalesPaymentMethod(data.name)
      }
      if (salesPaymentMethodFilter === pm.name) {
        setSalesPaymentMethodFilter(data.name)
      }
      setEditingPaymentMethodId(null)
      setEditingPaymentMethodName('')
      showNotice(`Payment method renamed to "${data.name}".`)
    } catch (error) {
      showNotice(error.message || 'Unable to update payment method.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const openInventoryCreate = () => {
    setInventoryItemBeingEdited(null)
    setInventoryAssignedEmployeeIds([])
    setInventoryChargerStatus('')
    setInventoryCreateOpen(true)
  }

  const openInventoryEdit = (item) => {
    setInventoryItemBeingEdited(item)
    setInventoryAssignedEmployeeIds(item.assigned_to.map((employee) => employee.id))
    setInventoryChargerStatus(item.charger_status || '')
    setInventoryCreateOpen(true)
  }

  const handleDeleteInventoryItem = async () => {
    if (!inventoryItemBeingDeleted) return
    setLoading(true)
    try {
      const response = await apiFetch(
        `${API_URL}/inventory-items/${inventoryItemBeingDeleted.id}/`,
        { method: 'DELETE' },
      )
      if (!response.ok) {
        const data = await response.json()
        throw new Error(getErrorMessage(data))
      }
      setInventoryItems((current) => current.filter(
        (item) => item.id !== inventoryItemBeingDeleted.id,
      ))
      showNotice(`Inventory item ${inventoryItemBeingDeleted.index_no} deleted.`)
      setInventoryItemBeingDeleted(null)
    } catch (error) {
      showNotice(error.message || 'Unable to delete this inventory item.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const allowedRoles = currentEmployee?.can_create_roles || []
  const canManageAccounts = allowedRoles.length > 0
  const teamLeaderOfficeId = currentEmployee?.office_location_id
  const teamLeaderOfficeName = currentEmployee?.office_location

  const isEntryInTeamLeaderOffice = (entry) => {
    if (!isTeamLeader || (!teamLeaderOfficeId && !teamLeaderOfficeName)) return true
    const entryLocId = String(entry.office_location_id || '')
    const entryLocName = String(entry.office_location || '').trim().toLowerCase()
    return (
      (teamLeaderOfficeId && entryLocId === String(teamLeaderOfficeId))
      || (teamLeaderOfficeName && entryLocName === teamLeaderOfficeName.trim().toLowerCase())
    )
  }

  const canManageEmployeeDirectory = Boolean(
    isAdministrator || currentEmployee?.can_manage_employee_directory,
  )
  const canManageInventory = Boolean(
    isAdministrator || currentEmployee?.can_manage_inventory,
  )
  const canManageSales = Boolean(
    isAdministrator || currentEmployee?.can_manage_sales || isAccountsDepartment,
  )
  const selectedSalesPlan = salesPlans.find(
    (plan) => String(plan.id) === String(salesSelectedPlanId),
  )
  const rawSalesSourceEntries = activeWorkspaceSection === 'sales-deleted'
    ? deletedSalesEntries
    : salesEntries
  const salesSourceEntries = rawSalesSourceEntries.filter(isEntryInTeamLeaderOffice)
  const salesEntriesForSection = salesSourceEntries.filter((entry) => (
    activeWorkspaceSection === 'refunds'
      ? entry.payment_status === 'refund'
      : activeWorkspaceSection === 'partial-payments'
        ? entry.payment_status === 'partial'
        : true
  ))
  const salesEntriesForStatus = salesEntriesForSection.filter((entry) => (
    !salesPaymentStatusFilter || entry.payment_status === salesPaymentStatusFilter
  ))
  const salesEntriesForPlan = salesEntriesForStatus.filter((entry) => (
    !salesPlanFilter || String(entry.plan_id) === salesPlanFilter
  ))
  const normalizedSalesSearch = salesSearchQuery.trim().toLocaleLowerCase()
  const salesEntriesForSearch = salesEntriesForPlan.filter((entry) => (
    !normalizedSalesSearch
    || [
      entry.payor_name,
      entry.client_name,
      entry.mobile_number,
      entry.payment_method,
      entry.address,
      entry.receipt_number,
      entry.cre_name,
      entry.cre_employee_id,
      entry.cre_username,
      entry.assigned_to_name,
      entry.assigned_to_employee_id,
      entry.assigned_to_username,
      entry.created_by_name,
      entry.created_by_username,
    ].some((value) => String(value || '').toLocaleLowerCase().includes(normalizedSalesSearch))
  ))
  const salesEntriesForLocation = salesEntriesForSearch.filter((entry) => (
    !salesOfficeLocationFilter
    || String(entry.office_location_id || '') === salesOfficeLocationFilter
  ))
  const salesEntriesForMethod = salesEntriesForLocation.filter((entry) => {
    if (!salesPaymentMethodFilter || salesPaymentMethodFilter === 'All payment methods') {
      return true
    }
    const filterLower = salesPaymentMethodFilter.trim().toLowerCase()
    if (!filterLower) return true
    const method = String(entry.payment_method || '').trim().toLowerCase()
    const display = String(entry.payment_method_display || '').trim().toLowerCase()
    return method === filterLower || display === filterLower || method.includes(filterLower) || display.includes(filterLower)
  })
  const displayedSalesEntries = salesEntriesForMethod.filter((entry) => (
    !salesMonthFilter || entry.date.slice(0, 7) === salesMonthFilter
  ))
  const salesPlanExpiryDate = calculatePlanExpiry(
    parseSalesDate(salesSaleDate),
    selectedSalesPlan?.duration_months,
  )
  const salesAmountReceivedValue = salesPaymentStatus === 'paid'
    ? (
      salesEntryBeingEdited
        && String(salesEntryBeingEdited.plan_id) === salesSelectedPlanId
        ? salesEntryBeingEdited.amount
        : selectedSalesPlan?.amount || ''
    )
    : salesPaymentStatus === 'unpaid'
      ? '0'
      : salesAmountReceived
  const salesToday = new Date(`${TODAY}T00:00:00Z`)
  const salesWeekStart = new Date(salesToday)
  salesWeekStart.setUTCDate(salesWeekStart.getUTCDate() - ((salesWeekStart.getUTCDay() + 6) % 7))
  const salesYearStart = `${TODAY.slice(0, 4)}-01-01`
  const selectedSalesMonthRange = salesMonthFilter
    ? (() => {
      const [year, month] = salesMonthFilter.split('-').map(Number)
      return {
        start: `${salesMonthFilter}-01`,
        end: new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10),
      }
    })()
    : null
  const salesMonthOptions = [...new Set([
    ...Array.from({ length: 12 }, (_, index) => (
      `${TODAY.slice(0, 4)}-${String(index + 1).padStart(2, '0')}`
    )),
    ...salesEntries.map((entry) => entry.date.slice(0, 7)),
  ])].sort((left, right) => right.localeCompare(left))
  const locationSalesNames = (
    isTeamLeader && (teamLeaderOfficeId || teamLeaderOfficeName)
      ? organizationOptions.office_locations.filter((location) => (
        (teamLeaderOfficeId && String(location.id) === String(teamLeaderOfficeId))
        || (teamLeaderOfficeName && location.name.trim().toLowerCase() === teamLeaderOfficeName.trim().toLowerCase())
      ))
      : organizationOptions.office_locations
  ).map((loc) => ({
    id: loc.id,
    key: loc.name.trim().toLowerCase(),
    label: `${loc.name} sales`,
  }))
  const salesPeriodCards = [
    {
      label: `Daily payments · ${formatSalesMonth(TODAY.slice(0, 7))}`,
      include: (date) => date === TODAY,
    },
    {
      label: `Weekly payments · ${formatSalesMonth(TODAY.slice(0, 7))}`,
      include: (date) => date >= salesWeekStart.toISOString().slice(0, 10) && date <= TODAY,
    },
    {
      label: `Monthly payments · ${salesMonthFilter ? formatSalesMonth(salesMonthFilter) : 'All months'}`,
      include: (date) => (
        !selectedSalesMonthRange
        || (date >= selectedSalesMonthRange.start && date <= selectedSalesMonthRange.end)
      ),
    },
    {
      label: `Yearly payments · ${TODAY.slice(0, 4)}`,
      include: (date) => date >= salesYearStart && date <= TODAY,
    },
  ].map(({ label, include }) => ({
    label,
    amount: salesEntriesForSearch.reduce((total, entry) => {
      if (!include(entry.date)) return total
      if (activeWorkspaceSection === 'refunds') {
        return total + Number(entry.refund_amount || 0)
      }
      return total + Number(entry.amount_received || 0) - Number(entry.refund_amount || 0)
    }, 0),
    locationAmounts: locationSalesNames.map((locationSummary) => {
      const locationIds = new Set(organizationOptions.office_locations
        .filter((location) => (
          location.name.trim().toLocaleLowerCase() === locationSummary.key
        ))
        .map((location) => String(location.id)))
      const amount = salesEntriesForSearch.reduce((total, entry) => {
        if (
          !include(entry.date)
          || !locationIds.has(String(entry.office_location_id || ''))
        ) return total
        if (activeWorkspaceSection === 'refunds') {
          return total + Number(entry.refund_amount || 0)
        }
        return total + Number(entry.amount_received || 0) - Number(entry.refund_amount || 0)
      }, 0)
      return { label: locationSummary.label, amount }
    }),
  }))
  const profileName = currentEmployee?.full_name
    || currentEmployee?.username
    || 'Workspace'
  const profileInitial = profileName.charAt(0).toUpperCase()
  const CreateFormContainer = Dialog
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
  const visibleOfficeLocationSummaries = (
    isTeamLeader && (teamLeaderOfficeId || teamLeaderOfficeName)
      ? officeLocationSummaries.filter((location) => (
        (teamLeaderOfficeId && String(location.id) === String(teamLeaderOfficeId))
        || (teamLeaderOfficeName && location.name.trim().toLowerCase() === teamLeaderOfficeName.trim().toLowerCase())
      ))
      : officeLocationSummaries
  )
  const allLocationsEmployeeCount = visibleOfficeLocationSummaries.reduce(
    (total, location) => total + location.employeeCount,
    0,
  )
  const allLocationsSalary = visibleOfficeLocationSummaries.reduce(
    (total, location) => total + location.totalSalary,
    0,
  )
  const formatSalary = (amount) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
  const inventorySummaryCards = [
    { label: 'Total devices', items: inventoryItems },
    {
      label: 'Kozhikode',
      items: inventoryItems.filter((item) => (
        item.office_location.toLocaleLowerCase().includes('kozhikode')
      )),
    },
    {
      label: 'Vatakara',
      items: inventoryItems.filter((item) => (
        item.office_location.toLocaleLowerCase().includes('vatakara')
      )),
    },
  ]
  const inventoryItemTypeLabel = (itemType) => (
    itemType === 'mobile_phone'
      ? 'Mobile phone'
      : itemType === 'laptop'
        ? 'Laptop'
        : itemType
  )
  const inventoryItemTypeBreakdown = (items) => organizationOptions.item_types.map((type) => ({
    name: inventoryItemTypeLabel(type.name),
    count: items.filter((item) => item.item_type === type.name).length,
  }))
  const isAllEmployeesDirectory = (
    activeWorkspaceSection === 'employees'
    || (!isAccountsDepartment && activeWorkspaceSection === 'dashboard')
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
          className={`brand${token && (canManageEmployeeDirectory || canManageInventory || canManageSales) ? ' brand-with-employee-menu' : ''}`}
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
        {token && (
          <Box className="navbar-employee-management-container">
            <Button
              className={`navbar-employee-management navbar-leave-management${activeWorkspaceSection === 'leaves' ? ' active' : ''}`}
              aria-label={canManageLeaves ? 'Leave management' : 'My leaves'}
              onClick={() => navigateWorkspace('leaves')}
              startIcon={<EventAvailableOutlinedIcon />}
            >
              {canManageLeaves ? 'Leave Mgmt' : 'My Leaves'}
            </Button>
            {canManageSales && (
              <Button
                className="navbar-employee-management navbar-accounts-management"
                aria-label="Accounts management"
                onClick={() => navigateWorkspace('sales')}
              >
                Accounts Mgmt
              </Button>
            )}
            {canManageInventory && (
              <Button
                className="navbar-employee-management navbar-inventory-management"
                aria-label="Inventory management"
                onClick={() => navigateWorkspace('inventory')}
                startIcon={<Inventory2OutlinedIcon />}
              >
                Inventory Mgmt
              </Button>
            )}
            {canManageEmployeeDirectory && (
              <>
                <Button
                  className="navbar-employee-management navbar-employee-directory-management"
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
              </>
            )}
          </Box>
        )}
        {token ? (
          <Box className="navbar-actions">
            <Tooltip title={unreadNotificationsCount > 0 ? `${unreadNotificationsCount} unread notification${unreadNotificationsCount > 1 ? 's' : ''}` : 'Notifications'}>
              <IconButton
                className={`navbar-notification-btn${unreadNotificationsCount > 0 ? ' bell-ringing' : ''}`}
                aria-label="Notifications"
                aria-haspopup="true"
                aria-expanded={Boolean(notificationAnchorEl)}
                onClick={(event) => setNotificationAnchorEl(event.currentTarget)}
                size="small"
              >
                {unreadNotificationsCount > 0 ? (
                  <NotificationsActiveOutlinedIcon fontSize="small" />
                ) : (
                  <NotificationsOutlinedIcon fontSize="small" />
                )}
                {unreadNotificationsCount > 0 && (
                  <span className="notification-green-dot" title="New notification" />
                )}
              </IconButton>
            </Tooltip>
            <Popover
              open={Boolean(notificationAnchorEl)}
              anchorEl={notificationAnchorEl}
              onClose={() => setNotificationAnchorEl(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{
                paper: { className: 'notification-popover-paper' },
              }}
            >
              <Box className="notification-popover-header">
                <Typography component="h3">
                  Notifications
                  {unreadNotificationsCount > 0 && (
                    <span className="unread-badge">{unreadNotificationsCount} new</span>
                  )}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  {unreadNotificationsCount > 0 && (
                    <Tooltip title="Mark all as read">
                      <IconButton size="small" onClick={handleMarkAllNotificationsRead}>
                        <DoneAllRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {notifications.length > 0 && (
                    <Tooltip title="Clear all">
                      <IconButton size="small" onClick={handleClearAllNotifications}>
                        <ClearAllRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              </Box>
              <Box className="notification-list">
                {notifications.length === 0 ? (
                  <Box className="notification-empty">
                    <NotificationsOutlinedIcon sx={{ fontSize: 36, opacity: 0.35 }} />
                    <Typography>No notifications</Typography>
                    <Typography variant="caption" sx={{ color: '#888' }}>You are all caught up!</Typography>
                  </Box>
                ) : (
                  notifications.map((item) => (
                    <Box
                      key={item.id}
                      className={`notification-item${!item.is_read ? ' unread' : ''}`}
                      onClick={() => {
                        if (!item.is_read) handleMarkNotificationRead(item.id)
                        if (item.target_url) {
                          setNotificationAnchorEl(null)
                          navigateWorkspace(item.target_url === 'leave-management' ? 'leaves' : item.target_url)
                        }
                      }}
                    >
                      <Box className={`notification-icon-box ${item.notification_type?.replace('_', '-')}`}>
                        {item.notification_type === 'leave_approved' ? (
                          <CheckCircleOutlineRoundedIcon fontSize="small" />
                        ) : item.notification_type === 'leave_rejected' ? (
                          <CancelOutlinedIcon fontSize="small" />
                        ) : item.notification_type === 'leave_recommended' ? (
                          <ThumbUpAltOutlinedIcon fontSize="small" />
                        ) : item.notification_type === 'leave_applied' ? (
                          <EventNoteOutlinedIcon fontSize="small" />
                        ) : (
                          <NotificationsOutlinedIcon fontSize="small" />
                        )}
                      </Box>
                      <Box className="notification-content">
                        <Typography className="notification-title">{item.title}</Typography>
                        <Typography className="notification-message">{item.message}</Typography>
                        <span className="notification-time">{item.time_ago || 'Recently'}</span>
                      </Box>
                      <Box className="notification-actions" onClick={(e) => e.stopPropagation()}>
                        {!item.is_read && (
                          <Tooltip title="Mark read">
                            <IconButton size="small" onClick={() => handleMarkNotificationRead(item.id)}>
                              <CheckRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Clear">
                          <IconButton size="small" onClick={() => handleClearNotification(item.id)}>
                            <CloseRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  ))
                )}
              </Box>
            </Popover>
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
                  src={getMediaUrl(currentEmployee?.profile_picture)}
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
                src={getMediaUrl(currentEmployee?.profile_picture)}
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
            <Typography className="sidebar-section-label sidebar-directory-label">
              ATTENDANCE &amp; LEAVE
            </Typography>
            <Button
              className={`sidebar-nav-item${activeWorkspaceSection === 'leaves' ? ' active' : ''}`}
              onClick={() => navigateWorkspace('leaves')}
              startIcon={<EventAvailableOutlinedIcon />}
            >
              {canManageLeaves ? 'Leave management' : 'My leaves'}
              {canManageLeaves && Boolean((leaveSummary?.pending_recommendations_count || 0) + (leaveSummary?.pending_approvals_count || 0)) && (
                <span className="sidebar-count" style={{ background: '#ea580c', color: '#fff' }}>
                  {(leaveSummary?.pending_recommendations_count || 0) + (leaveSummary?.pending_approvals_count || 0)}
                </span>
              )}
            </Button>
            {canManageAccounts && !isAdministrator && (
              <Button
                className="sidebar-nav-item"
                onClick={() => {
                  openCreateEmployeeDialog()
                  if (window.innerWidth <= 720) setSidebarOpen(false)
                }}
                startIcon={<PersonAddAlt1OutlinedIcon />}
              >
                Create account
              </Button>
            )}
            {canManageInventory && (
              <>
                <Typography className="sidebar-section-label sidebar-directory-label">
                  ASSETS
                </Typography>
                <Button
                  className={`sidebar-nav-item${activeWorkspaceSection === 'inventory' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('inventory')}
                  startIcon={<Inventory2OutlinedIcon />}
                >
                  Inventory management
                  <span className="sidebar-count">{inventoryItems.length}</span>
                </Button>
              </>
            )}
            {canManageSales && (
              <>
                <Typography className="sidebar-section-label sidebar-directory-label">
                  ACCOUNTS MGMT
                </Typography>
                <Button
                  className={`sidebar-nav-item sidebar-nav-subitem${activeWorkspaceSection === 'sales' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('sales')}
                  startIcon={<ReceiptLongOutlinedIcon />}
                >
                  Sales
                  <span className="sidebar-count">{salesEntries.length}</span>
                </Button>
                <Button
                  className={`sidebar-nav-item sidebar-nav-subitem${activeWorkspaceSection === 'partial-payments' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('partial-payments')}
                  startIcon={<ArrowDownwardRoundedIcon />}
                >
                  Partial payments
                  <span className="sidebar-count">
                    {salesEntries.filter((entry) => entry.payment_status === 'partial').length}
                  </span>
                </Button>
                <Button
                  className={`sidebar-nav-item sidebar-nav-subitem${activeWorkspaceSection === 'refunds' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('refunds')}
                  startIcon={<RestoreOutlinedIcon />}
                >
                  Refunds
                  <span className="sidebar-count">
                    {salesEntries.filter((entry) => entry.payment_status === 'refund').length}
                  </span>
                </Button>
                <Button
                  className={`sidebar-nav-item sidebar-nav-subitem${activeWorkspaceSection === 'sales-deleted' ? ' active' : ''}`}
                  onClick={() => navigateWorkspace('sales-deleted')}
                  startIcon={<DeleteOutlineRoundedIcon />}
                >
                  Deleted
                  <span className="sidebar-count">{deletedSalesEntries.length}</span>
                </Button>
              </>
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
          className={`${canManageAccounts || canManageEmployeeDirectory || canManageInventory || canManageSales || activeWorkspaceSection === 'leaves' ? 'workspace-page' : 'workspace-empty'}${sidebarOpen ? ' sidebar-visible' : ''}${isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? ' dashboard-compact-page' : ''}`}
        >
          {(canManageAccounts || canManageEmployeeDirectory || canManageInventory || canManageSales || activeWorkspaceSection === 'leaves') && (
            <Box className={`management-layout${canManageEmployeeDirectory && (!isAccountsDepartment || activeWorkspaceSection !== 'dashboard') ? ' admin-dashboard' : ''}${isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? ' accounts-dashboard-layout' : ''}`}>
              {![
                'inventory',
                'sales',
                'partial-payments',
                'refunds',
                'sales-deleted',
                'leaves',
              ].includes(activeWorkspaceSection) && (
                  <Box className={`management-intro${isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? ' accounts-management-intro' : ''}`} id="dashboard">
                    <Box className={isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? 'accounts-intro-left' : undefined}>
                      <span className="auth-kicker">
                        {isAccountsDepartment && activeWorkspaceSection === 'dashboard'
                          ? 'ACCOUNTS WORKSPACE'
                          : currentEmployee?.role === 'admin'
                            ? 'ADMINISTRATION'
                            : 'TEAM MANAGEMENT'}
                      </span>
                      <Typography component="h1" className={isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? 'accounts-dashboard-title' : undefined}>
                        {isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? (
                          <>Accounts &amp; Sales <span>Dashboard.</span></>
                        ) : (
                          <>Build a team<br />that <span>belongs.</span></>
                        )}
                      </Typography>
                    </Box>
                    <Typography className={`management-description${isAccountsDepartment && activeWorkspaceSection === 'dashboard' ? ' accounts-intro-desc' : ''}`}>
                      {isAccountsDepartment && activeWorkspaceSection === 'dashboard'
                        ? 'Review sales performance, track collections, and manage client payments.'
                        : canManageAccounts
                          ? 'Create an account with the right role and make it easy for your team to get started.'
                          : 'Browse employee records and manage account access from one place.'}
                    </Typography>
                    {canManageAccounts && (!isAccountsDepartment || activeWorkspaceSection !== 'dashboard') && (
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
                )}

              {canManageAccounts && (
                <CreateFormContainer
                  open={createEmployeeOpen}
                  onClose={closeCreateEmployeeDialog}
                  fullWidth
                  maxWidth="md"
                  aria-labelledby="create-account-dialog-title"
                  className="employee-create-dialog"
                  id="account-creation"
                >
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
                      {isAdministrator && (
                        <FormControlLabel
                          className="register-field-full employee-management-access-control"
                          control={
                            <Checkbox
                              name="can_manage_inventory"
                              value="true"
                              color="primary"
                            />
                          }
                          label="Allow Inventory Mgmt access"
                        />
                      )}
                      {isAdministrator && (
                        <FormControlLabel
                          className="register-field-full employee-management-access-control"
                          control={
                            <Checkbox
                              name="can_manage_sales"
                              value="true"
                              color="primary"
                            />
                          }
                          label="Allow Sales access"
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
                          ? <Avatar src={getMediaUrl(imagePreview)} className="upload-avatar" />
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

              {canManageInventory && activeWorkspaceSection === 'inventory' && (
                <Box className="employee-table-card inventory-card" id="inventory-management">
                  <Box className="employee-table-heading">
                    <Box>
                      <span className="auth-kicker">ASSET TRACKING</span>
                      <Typography component="h2">Inventory management</Typography>
                      <Typography>Track devices and the employees they are assigned to.</Typography>
                    </Box>
                    <Box className="employee-table-actions">
                      <span className="employee-total">
                        {inventoryItems.length} {inventoryItems.length === 1 ? 'item' : 'items'}
                      </span>
                      <Button
                        variant="contained"
                        startIcon={<Inventory2OutlinedIcon />}
                        onClick={openInventoryCreate}
                      >
                        Add new item
                      </Button>
                    </Box>
                  </Box>
                  <Box className="inventory-summary-grid" aria-label="Inventory totals by location">
                    {inventorySummaryCards.map(({ label, items }) => (
                      <Box className="inventory-summary-card" key={label}>
                        <span>{label}</span>
                        <Box className="inventory-summary-content">
                          <Box>
                            <Typography component="p">{items.length}</Typography>
                            <Box className="inventory-summary-breakdown">
                              {inventoryItemTypeBreakdown(items).map((type) => (
                                <span key={type.name}>{type.name}: {type.count}</span>
                              ))}
                            </Box>
                          </Box>
                          <Box className="inventory-summary-amount">
                            <small>Total amount</small>
                            <Typography component="p">
                              {formatSalary(items.reduce(
                                (total, item) => total + Number(item.amount || 0),
                                0,
                              ))}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                  <Box className="employee-table-scroll">
                    <Table size="small" aria-label="Inventory items">
                      <TableHead>
                        <TableRow>
                          <TableCell>Index no.</TableCell>
                          <TableCell>Date of purchase</TableCell>
                          <TableCell>Office location</TableCell>
                          <TableCell>Item</TableCell>
                          <TableCell>Charger</TableCell>
                          <TableCell>Amount</TableCell>
                          <TableCell>Model no.</TableCell>
                          <TableCell>Serial no.</TableCell>
                          <TableCell>Assigned to</TableCell>
                          {isAdministrator && <TableCell>Created by</TableCell>}
                          {isAdministrator && <TableCell>Created date & time</TableCell>}
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {inventoryItems.map((item) => (
                          <TableRow key={item.index_no} hover>
                            <TableCell>{item.index_no}</TableCell>
                            <TableCell>
                              {new Date(`${item.purchase_date}T00:00:00`).toLocaleDateString()}
                            </TableCell>
                            <TableCell>{item.office_location}</TableCell>
                            <TableCell>
                              {inventoryItemTypeLabel(item.item_type)}
                            </TableCell>
                            <TableCell>
                              {item.charger_status === 'with_charger'
                                ? 'With charger'
                                : item.charger_status === 'without_charger'
                                  ? 'Without charger'
                                  : '—'}
                            </TableCell>
                            <TableCell>{formatSalary(Number(item.amount))}</TableCell>
                            <TableCell>{item.model_number}</TableCell>
                            <TableCell>{item.serial_number}</TableCell>
                            <TableCell>
                              {item.assigned_to.map((person) => person.full_name).join(', ') || '—'}
                            </TableCell>
                            {isAdministrator && (
                              <TableCell>{item.created_by_name || item.created_by_username || '—'}</TableCell>
                            )}
                            {isAdministrator && (
                              <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.8125rem' }}>
                                {formatSalesDateTime(item.created_at)}
                              </TableCell>
                            )}
                            <TableCell align="right">
                              <IconButton
                                aria-label={`Edit inventory item ${item.index_no}`}
                                size="small"
                                onClick={() => openInventoryEdit(item)}
                              >
                                <EditOutlinedIcon fontSize="small" />
                              </IconButton>
                              <IconButton
                                aria-label={`Delete inventory item ${item.index_no}`}
                                size="small"
                                color="error"
                                onClick={() => setInventoryItemBeingDeleted(item)}
                              >
                                <DeleteOutlineRoundedIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                        {!inventoryLoading && !inventoryItems.length && (
                          <TableRow>
                            <TableCell colSpan={isAdministrator ? 12 : 10} align="center" className="table-empty">
                              No inventory items have been added yet.
                            </TableCell>
                          </TableRow>
                        )}
                        {inventoryLoading && !inventoryItems.length && (
                          <TableRow>
                            <TableCell colSpan={isAdministrator ? 12 : 10} align="center" className="table-empty">
                              Loading inventory…
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                  <Dialog
                    open={inventoryCreateOpen}
                    onClose={() => {
                      setInventoryCreateOpen(false)
                      setInventoryItemBeingEdited(null)
                      setInventoryChargerStatus('')
                    }}
                    fullWidth
                    maxWidth="sm"
                    aria-labelledby="inventory-create-title"
                    key={inventoryItemBeingEdited?.id || 'new-inventory-item'}
                  >
                    <Box component="form" onSubmit={handleCreateInventoryItem}>
                      <DialogTitle id="inventory-create-title">
                        {inventoryItemBeingEdited ? 'Edit inventory item' : 'Add new inventory item'}
                      </DialogTitle>
                      <DialogContent dividers className="inventory-form-content">
                        {inventoryItemBeingEdited && (
                          <Box
                            sx={{
                              p: 1.5,
                              mb: 2,
                              bgcolor: 'rgba(59, 130, 246, 0.08)',
                              borderRadius: 1.5,
                              border: '1px solid rgba(59, 130, 246, 0.25)',
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: 2.5,
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                Created by:
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                                {inventoryItemBeingEdited.created_by_name || inventoryItemBeingEdited.created_by_username || '—'}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                Created date & time:
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                                {formatSalesDateTime(inventoryItemBeingEdited.created_at)}
                              </Typography>
                            </Box>
                          </Box>
                        )}
                        <Box className="inventory-form-grid">
                          <TextField
                            name="purchase_date"
                            label="Date of purchase"
                            type="date"
                            required
                            defaultValue={inventoryItemBeingEdited?.purchase_date || ''}
                            slotProps={{ inputLabel: { shrink: true } }}
                            inputProps={{ max: TODAY }}
                          />
                          <TextField
                            name="office_location_id"
                            label="Office location"
                            select
                            required
                            defaultValue={inventoryItemBeingEdited?.office_location_id || ''}
                            slotProps={{ inputLabel: { shrink: true } }}
                          >
                            {organizationOptions.office_locations.map((location) => (
                              <MenuItem key={location.id} value={location.id}>
                                {location.name}
                              </MenuItem>
                            ))}
                          </TextField>
                          <Box className="inventory-item-type-field">
                            <TextField
                              name="item_type"
                              label="Item"
                              select
                              required
                              defaultValue={inventoryItemBeingEdited?.item_type || ''}
                              slotProps={{ inputLabel: { shrink: true } }}
                            >
                              {organizationOptions.item_types.map((type) => (
                                <MenuItem key={type.id} value={type.name}>
                                  {inventoryItemTypeLabel(type.name)}
                                </MenuItem>
                              ))}
                            </TextField>
                            {isAdministrator && (
                              <Button
                                className="inventory-add-item-type"
                                type="button"
                                onClick={openManageItemTypes}
                                startIcon={<AddCircleOutlineRoundedIcon />}
                              >
                                Add item type
                              </Button>
                            )}
                          </Box>
                          <Box className="inventory-charger-options">
                            <Typography component="span">Charger</Typography>
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={inventoryChargerStatus === 'with_charger'}
                                  onChange={(event) => setInventoryChargerStatus(
                                    event.target.checked ? 'with_charger' : '',
                                  )}
                                />
                              }
                              label="With charger"
                            />
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={inventoryChargerStatus === 'without_charger'}
                                  onChange={(event) => setInventoryChargerStatus(
                                    event.target.checked ? 'without_charger' : '',
                                  )}
                                />
                              }
                              label="Without charger"
                            />
                          </Box>
                          <TextField
                            name="amount"
                            label="Amount (INR)"
                            type="number"
                            required
                            defaultValue={inventoryItemBeingEdited?.amount || ''}
                            inputProps={{ min: 0, step: '0.01' }}
                          />
                          <TextField
                            name="model_number"
                            label="Model no."
                            required
                            defaultValue={inventoryItemBeingEdited?.model_number || ''}
                            inputProps={{ maxLength: 100 }}
                          />
                          <TextField
                            name="serial_number"
                            label="Serial no."
                            required
                            defaultValue={inventoryItemBeingEdited?.serial_number || ''}
                            inputProps={{ maxLength: 100 }}
                          />
                          <TextField
                            name="assigned_employee_ids"
                            label="Assigned to"
                            select
                            fullWidth
                            className="inventory-assignee-field"
                            value={inventoryAssignedEmployeeIds}
                            onChange={(event) => setInventoryAssignedEmployeeIds(event.target.value)}
                            SelectProps={{
                              multiple: true,
                              renderValue: (selectedIds) => employees
                                .filter((employee) => selectedIds.includes(employee.id))
                                .map((employee) => employee.full_name)
                                .join(', '),
                            }}
                            helperText="Choose one or more employees."
                          >
                            {employees.map((employee) => (
                              <MenuItem key={employee.id} value={employee.id}>
                                <Checkbox
                                  checked={inventoryAssignedEmployeeIds.includes(employee.id)}
                                />
                                {employee.full_name} · {employee.employee_id}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Box>
                      </DialogContent>
                      <DialogActions>
                        <Button
                          onClick={() => {
                            setInventoryCreateOpen(false)
                            setInventoryItemBeingEdited(null)
                            setInventoryChargerStatus('')
                          }}
                          disabled={loading}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" variant="contained" disabled={loading}>
                          {loading
                            ? <CircularProgress size={21} color="inherit" />
                            : inventoryItemBeingEdited ? 'Save changes' : 'Add item'}
                        </Button>
                      </DialogActions>
                    </Box>
                  </Dialog>
                  <Dialog
                    open={Boolean(inventoryItemBeingDeleted)}
                    onClose={() => setInventoryItemBeingDeleted(null)}
                    aria-labelledby="inventory-delete-title"
                  >
                    <DialogTitle id="inventory-delete-title">Delete inventory item?</DialogTitle>
                    <DialogContent>
                      <Typography>
                        This will permanently delete inventory item
                        {' '}
                        {inventoryItemBeingDeleted?.index_no}.
                      </Typography>
                    </DialogContent>
                    <DialogActions>
                      <Button
                        onClick={() => setInventoryItemBeingDeleted(null)}
                        disabled={loading}
                      >
                        Cancel
                      </Button>
                      <Button
                        color="error"
                        variant="contained"
                        onClick={handleDeleteInventoryItem}
                        disabled={loading}
                      >
                        {loading
                          ? <CircularProgress size={21} color="inherit" />
                          : 'Delete item'}
                      </Button>
                    </DialogActions>
                  </Dialog>
                </Box>
              )}

              {canManageSales && (
                ['sales', 'partial-payments', 'refunds', 'sales-deleted'].includes(activeWorkspaceSection)
                || (isAccountsDepartment && activeWorkspaceSection === 'dashboard')
              ) && (
                  <Box className="employee-table-card sales-card" id="sales-management">
                    <Box className="employee-table-heading">
                      <Box>
                        <span className="auth-kicker">
                          {isAccountsDepartment && activeWorkspaceSection === 'dashboard'
                            ? 'DASHBOARD · SALES MANAGEMENT'
                            : 'SALES MANAGEMENT'}
                        </span>
                        <Typography component="h2">
                          {activeWorkspaceSection === 'refunds'
                            ? 'Refunds'
                            : activeWorkspaceSection === 'partial-payments'
                              ? 'Partial payments'
                              : activeWorkspaceSection === 'sales-deleted'
                                ? 'Deleted sales entries'
                                : 'Sales entries'}
                        </Typography>
                        <Typography>
                          {activeWorkspaceSection === 'refunds'
                            ? 'Refund totals are shown as payment outflows.'
                            : activeWorkspaceSection === 'partial-payments'
                              ? 'Review sales entries with an outstanding balance.'
                              : activeWorkspaceSection === 'sales-deleted'
                                ? 'Deleted entries are retained here and can be restored.'
                                : 'Record client plans, payments, and the assigned CRE.'}
                        </Typography>
                      </Box>
                      <Box className="employee-table-actions">
                        <span className="employee-total">
                          {displayedSalesEntries.length}
                          {' '}
                          {displayedSalesEntries.length === 1 ? 'entry' : 'entries'}
                        </span>
                        <TextField
                          label="Search payor, client, mobile"
                          size="small"
                          value={salesSearchQuery}
                          onChange={(event) => setSalesSearchQuery(event.target.value)}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <SearchOutlinedIcon fontSize="small" />
                              </InputAdornment>
                            ),
                          }}
                        />
                        <TextField
                          label="Month"
                          select
                          size="small"
                          value={salesMonthFilter}
                          onChange={(event) => setSalesMonthFilter(event.target.value)}
                          slotProps={{ inputLabel: { shrink: true } }}
                        >
                          <MenuItem value="">All months</MenuItem>
                          {salesMonthOptions.map((month) => (
                            <MenuItem key={month} value={month}>
                              {formatSalesMonth(month)}
                            </MenuItem>
                          ))}
                        </TextField>
                        <TextField
                          label="Payment status"
                          select
                          size="small"
                          value={salesPaymentStatusFilter}
                          onChange={(event) => setSalesPaymentStatusFilter(event.target.value)}
                          slotProps={{ inputLabel: { shrink: true } }}
                        >
                          <MenuItem value="">All statuses</MenuItem>
                          {(activeWorkspaceSection === 'refunds'
                            ? [['refund', 'Refund']]
                            : activeWorkspaceSection === 'partial-payments'
                              ? [['partial', 'Partial']]
                              : [
                                ['paid', 'Paid'],
                                ['unpaid', 'Unpaid'],
                                ['partial', 'Partial'],
                                ['refund', 'Refund'],
                              ]
                          ).map(([value, label]) => (
                            <MenuItem key={value} value={value}>{label}</MenuItem>
                          ))}
                        </TextField>
                        <TextField
                          label="Plan"
                          select
                          size="small"
                          value={salesPlanFilter}
                          onChange={(event) => setSalesPlanFilter(event.target.value)}
                          slotProps={{ inputLabel: { shrink: true } }}
                        >
                          <MenuItem value="">All plans</MenuItem>
                          {salesPlans.map((plan) => (
                            <MenuItem key={plan.id} value={String(plan.id)}>
                              {plan.name}
                            </MenuItem>
                          ))}
                        </TextField>
                        <TextField
                          label="Office location"
                          select
                          size="small"
                          value={isTeamLeader && teamLeaderOfficeId ? String(teamLeaderOfficeId) : salesOfficeLocationFilter}
                          onChange={(event) => setSalesOfficeLocationFilter(event.target.value)}
                          disabled={Boolean(isTeamLeader && teamLeaderOfficeId)}
                          slotProps={{ inputLabel: { shrink: true } }}
                        >
                          {!isTeamLeader && <MenuItem value="">All locations</MenuItem>}
                          {(isTeamLeader && (teamLeaderOfficeId || teamLeaderOfficeName)
                            ? organizationOptions.office_locations.filter((location) => (
                              (teamLeaderOfficeId && String(location.id) === String(teamLeaderOfficeId))
                              || (teamLeaderOfficeName && location.name.trim().toLowerCase() === teamLeaderOfficeName.trim().toLowerCase())
                            ))
                            : organizationOptions.office_locations
                          ).map((location) => (
                            <MenuItem key={location.id} value={String(location.id)}>
                              {location.name}
                            </MenuItem>
                          ))}
                        </TextField>
                        <Autocomplete
                          freeSolo
                          size="small"
                          className="sales-filter-payment-method"
                          sx={{ minWidth: 200, maxWidth: 260 }}
                          options={salesPaymentMethodFilterOptions}
                          value={salesPaymentMethodFilter || ''}
                          inputValue={salesPaymentMethodFilter}
                          onInputChange={(event, newInputValue, reason) => {
                            if (reason === 'input') {
                              setSalesPaymentMethodFilter(newInputValue)
                            } else if (reason === 'clear') {
                              setSalesPaymentMethodFilter('')
                            } else if (reason === 'reset') {
                              if (newInputValue === MANAGE_PAYMENT_METHODS_OPTION) {
                                return
                              }
                              if (newInputValue === 'All payment methods') {
                                setSalesPaymentMethodFilter('')
                              } else {
                                setSalesPaymentMethodFilter(newInputValue || '')
                              }
                            }
                          }}
                          onChange={(event, newValue) => {
                            if (newValue === MANAGE_PAYMENT_METHODS_OPTION) {
                              setPaymentMethodDialogOpen(true)
                              return
                            }
                            if (!newValue || newValue === 'All payment methods') {
                              setSalesPaymentMethodFilter('')
                              return
                            }
                            setSalesPaymentMethodFilter(newValue)
                          }}
                          filterOptions={(options, params) => {
                            const input = (params.inputValue || '').toLowerCase().trim()
                            const filtered = options.filter((option) => {
                              if (option === MANAGE_PAYMENT_METHODS_OPTION) return false
                              if (!input) return true
                              return option.toLowerCase().includes(input)
                            })
                            filtered.push(MANAGE_PAYMENT_METHODS_OPTION)
                            return filtered
                          }}
                          renderOption={(props, option) => {
                            const { key, ...optionProps } = props
                            if (option === MANAGE_PAYMENT_METHODS_OPTION) {
                              return (
                                <li
                                  key={key || 'manage-pm-opt'}
                                  {...optionProps}
                                  style={{
                                    borderTop: '1px solid #e2e8f0',
                                    color: '#4b4be6',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '10px 14px',
                                    cursor: 'pointer',
                                    backgroundColor: '#fafaff',
                                  }}
                                >
                                  <EditOutlinedIcon sx={{ fontSize: '1rem', color: '#4b4be6' }} />
                                  + Manage / Edit payment methods…
                                </li>
                              )
                            }
                            return (
                              <li key={key || option} {...optionProps}>
                                {option}
                              </li>
                            )
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              label="Payment method"
                              placeholder="Filter or select method"
                              slotProps={{ inputLabel: { shrink: true } }}
                            />
                          )}
                        />
                        <Button
                          variant="outlined"
                          startIcon={<ViewColumnOutlinedIcon />}
                          onClick={(event) => setColumnSettingsAnchorEl(event.currentTarget)}
                        >
                          Columns
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<PriceChangeOutlinedIcon />}
                          onClick={openManageSalesPlans}
                        >
                          Payment plans
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<PictureAsPdfOutlinedIcon />}
                          onClick={downloadSalesPdf}
                          disabled={!displayedSalesEntries.length}
                        >
                          Download PDF
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<SendOutlinedIcon />}
                          onClick={handleSendDailySalesSummary}
                          title="Send sales summary of Kozhikode & Vatakara offices to Telegram group"
                        >
                          Telegram summary
                        </Button>
                        {activeWorkspaceSection !== 'sales-deleted' && (
                          <Button
                            variant="contained"
                            startIcon={<AddCircleOutlineRoundedIcon />}
                            onClick={() => {
                              refreshSalesAssignees()
                              setSalesEntryBeingEdited(null)
                              setSalesSaleDate(formatSalesDate(TODAY))
                              setSalesSelectedPlanId('')
                              setSalesPaymentStatus('paid')
                              setSalesPaymentMethod('upi')
                              setSalesAddress('')
                              setSalesAmountReceived('')
                              setSalesRefundAmount('')
                              setSalesCreateOpen(true)
                            }}
                          >
                            Add sales entry
                          </Button>
                        )}
                        <Menu
                          anchorEl={columnSettingsAnchorEl}
                          open={Boolean(columnSettingsAnchorEl)}
                          onClose={() => setColumnSettingsAnchorEl(null)}
                          slotProps={{
                            paper: {
                              sx: {
                                width: 260,
                                maxHeight: 460,
                                p: 1,
                              },
                            },
                          }}
                        >
                          <Box
                            sx={{
                              px: 1.5,
                              py: 0.75,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              borderBottom: '1px solid',
                              borderColor: 'divider',
                            }}
                          >
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                              Configure columns
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                              <Button
                                size="small"
                                variant="text"
                                sx={{ minWidth: 'auto', p: '2px 6px', fontSize: '0.75rem' }}
                                onClick={() => {
                                  const allVisible = Object.keys(DEFAULT_SALES_VISIBLE_COLUMNS).reduce((acc, k) => {
                                    acc[k] = true
                                    return acc
                                  }, {})
                                  setSalesVisibleColumns(allVisible)
                                  try {
                                    localStorage.setItem('sales_visible_columns_v1', JSON.stringify(allVisible))
                                  } catch { }
                                }}
                              >
                                All
                              </Button>
                              <Button
                                size="small"
                                variant="text"
                                sx={{ minWidth: 'auto', p: '2px 6px', fontSize: '0.75rem' }}
                                onClick={() => {
                                  setSalesVisibleColumns(DEFAULT_SALES_VISIBLE_COLUMNS)
                                  try {
                                    localStorage.setItem('sales_visible_columns_v1', JSON.stringify(DEFAULT_SALES_VISIBLE_COLUMNS))
                                  } catch { }
                                }}
                              >
                                Reset
                              </Button>
                            </Box>
                          </Box>
                          <Box sx={{ py: 0.5 }}>
                            {SALES_COLUMNS_CONFIG.map((col) => (
                              <MenuItem
                                key={col.key}
                                dense
                                onClick={() => {
                                  setSalesVisibleColumns((prev) => {
                                    const updated = { ...prev, [col.key]: !prev[col.key] }
                                    try {
                                      localStorage.setItem('sales_visible_columns_v1', JSON.stringify(updated))
                                    } catch { }
                                    return updated
                                  })
                                }}
                                sx={{ borderRadius: 1 }}
                              >
                                <Checkbox
                                  size="small"
                                  checked={Boolean(salesVisibleColumns[col.key])}
                                  sx={{ p: 0.5, mr: 1 }}
                                />
                                <Typography variant="body2">{col.label}</Typography>
                              </MenuItem>
                            ))}
                          </Box>
                        </Menu>
                      </Box>
                    </Box>
                    {activeWorkspaceSection !== 'sales-deleted' && (
                      <Box className="sales-payment-summary-grid">
                        {salesPeriodCards.map((card) => (
                          <Box className="sales-payment-summary-card" key={card.label}>
                            <Typography component="span">{card.label}</Typography>
                            <Typography component="strong">{formatSalary(card.amount)}</Typography>
                            <Box className="sales-payment-location-breakdown">
                              {card.locationAmounts.map((location) => (
                                <Box key={location.label}>
                                  <Typography component="span">{location.label}</Typography>
                                  <Typography component="strong">
                                    {formatSalary(location.amount)}
                                  </Typography>
                                </Box>
                              ))}
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    )}
                    <Box className="employee-table-scroll">
                      <Table size="small" className="employee-table">
                        <TableHead>
                          <TableRow>
                            {salesVisibleColumns.sl_no && <TableCell>Sl. no.</TableCell>}
                            {salesVisibleColumns.date && <TableCell>Date</TableCell>}
                            {salesVisibleColumns.receipt_number && <TableCell>Receipt no.</TableCell>}
                            {salesVisibleColumns.payor_name && <TableCell>Payor name</TableCell>}
                            {salesVisibleColumns.client_name && <TableCell>Client name</TableCell>}
                            {salesVisibleColumns.mobile_number && <TableCell>Mobile number</TableCell>}
                            {salesVisibleColumns.address && <TableCell>Address</TableCell>}
                            {salesVisibleColumns.office_location && <TableCell>Office location</TableCell>}
                            {salesVisibleColumns.plan && <TableCell>Plan</TableCell>}
                            {salesVisibleColumns.payment_method && <TableCell>Payment method</TableCell>}
                            {salesVisibleColumns.plan_expiry && <TableCell>Plan expiry</TableCell>}
                            {salesVisibleColumns.amount && <TableCell>Amount</TableCell>}
                            {salesVisibleColumns.received && <TableCell>Received</TableCell>}
                            {salesVisibleColumns.refunded && <TableCell>Refunded</TableCell>}
                            {salesVisibleColumns.cre && <TableCell>CRE</TableCell>}
                            {salesVisibleColumns.assigned_to && <TableCell>Assigned to</TableCell>}
                            {salesVisibleColumns.created_by && <TableCell>Created by</TableCell>}
                            {salesVisibleColumns.created_at && <TableCell>Created date & time</TableCell>}
                            {salesVisibleColumns.payment_status && <TableCell>Payment status</TableCell>}
                            {salesVisibleColumns.actions && <TableCell>Actions</TableCell>}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {displayedSalesEntries.map((entry) => (
                            <TableRow key={entry.id} hover>
                              {salesVisibleColumns.sl_no && <TableCell>{entry.sl_no}</TableCell>}
                              {salesVisibleColumns.date && <TableCell>{formatSalesDate(entry.date)}</TableCell>}
                              {salesVisibleColumns.receipt_number && <TableCell>{entry.receipt_number}</TableCell>}
                              {salesVisibleColumns.payor_name && <TableCell>{entry.payor_name}</TableCell>}
                              {salesVisibleColumns.client_name && <TableCell>{entry.client_name}</TableCell>}
                              {salesVisibleColumns.mobile_number && <TableCell>{entry.mobile_number}</TableCell>}
                              {salesVisibleColumns.address && (
                                <TableCell
                                  sx={{
                                    maxWidth: 180,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                  title={entry.address || ''}
                                >
                                  {entry.address || '—'}
                                </TableCell>
                              )}
                              {salesVisibleColumns.office_location && (
                                <TableCell>{entry.office_location || '—'}</TableCell>
                              )}
                              {salesVisibleColumns.plan && <TableCell>{entry.plan_name}</TableCell>}
                              {salesVisibleColumns.payment_method && (
                                <TableCell>
                                  <span className={`sales-payment-method-badge sales-pm-${entry.payment_method || 'upi'}`}>
                                    {entry.payment_method_display || (PAYMENT_METHODS.find((pm) => pm.value === entry.payment_method)?.label || entry.payment_method || 'UPI')}
                                  </span>
                                </TableCell>
                              )}
                              {salesVisibleColumns.plan_expiry && (
                                <TableCell>{formatSalesDate(entry.plan_expiry_date)}</TableCell>
                              )}
                              {salesVisibleColumns.amount && (
                                <TableCell>{formatSalary(Number(entry.amount))}</TableCell>
                              )}
                              {salesVisibleColumns.received && (
                                <TableCell>{formatSalary(Number(entry.amount_received || 0))}</TableCell>
                              )}
                              {salesVisibleColumns.refunded && (
                                <TableCell>{formatSalary(Number(entry.refund_amount || 0))}</TableCell>
                              )}
                              {salesVisibleColumns.cre && (
                                <TableCell>
                                  {entry.cre_name} · {entry.cre_employee_id}
                                  {entry.cre_username && (
                                    <Typography
                                      component="span"
                                      sx={{ display: 'block', fontSize: '0.75rem', opacity: 0.72 }}
                                    >
                                      @{entry.cre_username}
                                    </Typography>
                                  )}
                                </TableCell>
                              )}
                              {salesVisibleColumns.assigned_to && (
                                <TableCell>
                                  {entry.assigned_to_name ? (
                                    <>
                                      {entry.assigned_to_name} · {entry.assigned_to_employee_id}
                                      {entry.assigned_to_username && (
                                        <Typography
                                          component="span"
                                          sx={{ display: 'block', fontSize: '0.75rem', opacity: 0.72 }}
                                        >
                                          @{entry.assigned_to_username}
                                        </Typography>
                                      )}
                                    </>
                                  ) : '—'}
                                </TableCell>
                              )}
                              {salesVisibleColumns.created_by && (
                                <TableCell>
                                  {entry.created_by_name || entry.created_by_username || '—'}
                                </TableCell>
                              )}
                              {salesVisibleColumns.created_at && (
                                <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.8125rem' }}>
                                  {formatSalesDateTime(entry.created_at)}
                                </TableCell>
                              )}
                              {salesVisibleColumns.payment_status && (
                                <TableCell>
                                  <span className={`sales-payment-status sales-payment-status-${entry.payment_status}`}>
                                    {entry.payment_status.charAt(0).toUpperCase()
                                      + entry.payment_status.slice(1)}
                                  </span>
                                </TableCell>
                              )}
                              {salesVisibleColumns.actions && (
                                <TableCell>
                                  {activeWorkspaceSection === 'sales-deleted' ? (
                                    <IconButton
                                      aria-label={`Restore sales entry ${entry.sl_no}`}
                                      onClick={() => handleRestoreSalesEntry(entry)}
                                      size="small"
                                      color="primary"
                                      disabled={loading}
                                    >
                                      <RestoreOutlinedIcon fontSize="small" />
                                    </IconButton>
                                  ) : (
                                    <>
                                      <IconButton
                                        aria-label={`Edit sales entry ${entry.sl_no}`}
                                        onClick={() => openEditSalesEntry(entry)}
                                        size="small"
                                      >
                                        <EditOutlinedIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton
                                        aria-label={`Delete sales entry ${entry.sl_no}`}
                                        onClick={() => setSalesEntryBeingDeleted(entry)}
                                        size="small"
                                        color="error"
                                      >
                                        <DeleteOutlineRoundedIcon fontSize="small" />
                                      </IconButton>
                                    </>
                                  )}
                                </TableCell>
                              )}
                            </TableRow>
                          ))}
                          {!salesLoading && !displayedSalesEntries.length && (
                            <TableRow>
                              <TableCell colSpan={Object.values(salesVisibleColumns).filter(Boolean).length || 1} align="center" className="table-empty">
                                {activeWorkspaceSection === 'refunds'
                                  ? 'No refunds have been recorded.'
                                  : activeWorkspaceSection === 'partial-payments'
                                    ? 'No partial payments have been recorded.'
                                    : activeWorkspaceSection === 'sales-deleted'
                                      ? 'No sales entries have been deleted.'
                                      : 'No sales entries have been added yet.'}
                              </TableCell>
                            </TableRow>
                          )}
                          {salesLoading && !displayedSalesEntries.length && (
                            <TableRow>
                              <TableCell colSpan={Object.values(salesVisibleColumns).filter(Boolean).length || 1} align="center" className="table-empty">
                                Loading sales entries…
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </Box>
                    <Dialog
                      open={salesCreateOpen}
                      onClose={() => {
                        setSalesCreateOpen(false)
                        setSalesEntryBeingEdited(null)
                        setSalesPaymentMethod('upi')
                        setSalesAddress('')
                      }}
                      fullWidth
                      maxWidth="md"
                      aria-labelledby="sales-create-title"
                    >
                      <Box
                        component="form"
                        onSubmit={handleCreateSalesEntry}
                        key={salesEntryBeingEdited?.id || 'new-sales-entry'}
                      >
                        <DialogTitle id="sales-create-title">
                          {salesEntryBeingEdited ? 'Edit sales entry' : 'Create sales entry'}
                        </DialogTitle>
                        <DialogContent dividers className="inventory-form-content">
                          {salesEntryBeingEdited && (
                            <Box
                              sx={{
                                p: 1.5,
                                mb: 2,
                                bgcolor: 'rgba(59, 130, 246, 0.08)',
                                borderRadius: 1.5,
                                border: '1px solid rgba(59, 130, 246, 0.25)',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: 2.5,
                              }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                  Created by:
                                </Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                                  {salesEntryBeingEdited.created_by_name || salesEntryBeingEdited.created_by_username || '—'}
                                </Typography>
                              </Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                  Created date & time:
                                </Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                                  {formatSalesDateTime(salesEntryBeingEdited.created_at)}
                                </Typography>
                              </Box>
                            </Box>
                          )}
                          <Box className="sales-compact-form-grid">
                            <TextField
                              size="small"
                              name="date"
                              label="Date (DD-MM-YYYY)"
                              placeholder="DD-MM-YYYY"
                              required
                              value={salesSaleDate}
                              onChange={(event) => setSalesSaleDate(event.target.value)}
                              inputProps={{
                                maxLength: 10,
                                pattern: '\\d{2}-\\d{2}-\\d{4}',
                                title: 'Enter the date as DD-MM-YYYY',
                              }}
                            />
                            <TextField
                              size="small"
                              name="receipt_number"
                              label="Receipt no."
                              required
                              defaultValue={salesEntryBeingEdited?.receipt_number || ''}
                              inputProps={{ maxLength: 50 }}
                            />
                            <TextField
                              size="small"
                              name="office_location_id"
                              label="Office location"
                              select
                              required
                              defaultValue={salesEntryBeingEdited?.office_location_id ?? (isTeamLeader ? teamLeaderOfficeId : '')}
                              slotProps={{ inputLabel: { shrink: true } }}
                              disabled={isTeamLeader}
                            >
                              {(isTeamLeader && (teamLeaderOfficeId || teamLeaderOfficeName)
                                ? organizationOptions.office_locations.filter((location) => (
                                  (teamLeaderOfficeId && String(location.id) === String(teamLeaderOfficeId))
                                  || (teamLeaderOfficeName && location.name.trim().toLowerCase() === teamLeaderOfficeName.trim().toLowerCase())
                                ))
                                : organizationOptions.office_locations
                              ).map((location) => (
                                <MenuItem key={location.id} value={location.id}>
                                  {location.name}
                                </MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              size="small"
                              name="payor_name"
                              label="Payor name"
                              required
                              defaultValue={salesEntryBeingEdited?.payor_name || ''}
                            />
                            <TextField
                              size="small"
                              name="client_name"
                              label="Client name"
                              required
                              defaultValue={salesEntryBeingEdited?.client_name || ''}
                            />
                            <TextField
                              size="small"
                              name="mobile_number"
                              label="Mobile number"
                              type="tel"
                              required
                              defaultValue={salesEntryBeingEdited?.mobile_number || ''}
                              inputProps={{ maxLength: 20, pattern: '[+0-9() -]+' }}
                            />
                            <TextField
                              size="small"
                              name="address"
                              label="Client address"
                              multiline
                              rows={1.5}
                              value={salesAddress}
                              onChange={(event) => setSalesAddress(event.target.value)}
                              placeholder="Enter client's address"
                              sx={{ gridColumn: '1 / -1' }}
                            />
                            <Box className="inventory-item-type-field">
                              <TextField
                                size="small"
                                name="plan_id"
                                label="Plan chosen"
                                select
                                required
                                fullWidth
                                value={salesSelectedPlanId}
                                onChange={(event) => {
                                  if (event.target.value === '__manage_plans__') {
                                    openManageSalesPlans()
                                    return
                                  }
                                  setSalesSelectedPlanId(String(event.target.value))
                                }}
                                slotProps={{ inputLabel: { shrink: true } }}
                              >
                                {!salesPlans.some((plan) => (
                                  plan.amount !== null && plan.duration_months !== null
                                )) && (
                                    <MenuItem value="" disabled>No plans configured</MenuItem>
                                  )}
                                {salesPlans
                                  .filter((plan) => (
                                    plan.amount !== null && plan.duration_months !== null
                                  ))
                                  .map((plan) => (
                                    <MenuItem key={plan.id} value={plan.id}>{plan.name}</MenuItem>
                                  ))}
                                {isAdministrator && (
                                  <MenuItem value="__manage_plans__" sx={{ color: 'primary.main', fontWeight: 600 }}>
                                    + Add new / Manage plans…
                                  </MenuItem>
                                )}
                              </TextField>
                              {isAdministrator && (
                                <Button
                                  size="small"
                                  variant="text"
                                  onClick={openManageSalesPlans}
                                  startIcon={<PriceChangeOutlinedIcon sx={{ fontSize: '0.875rem !important' }} />}
                                  sx={{ textTransform: 'none', py: 0, px: 0.5, minHeight: 'auto', fontSize: '0.7rem', mt: 0.25 }}
                                >
                                  + Manage plans
                                </Button>
                              )}
                              {!salesPlans.some((plan) => (
                                plan.amount !== null && plan.duration_months !== null
                              )) && (
                                  <Typography className="organization-option-empty">
                                    {isAdministrator
                                      ? 'Add a sales plan before saving.'
                                      : 'Ask an administrator to add a sales plan.'}
                                  </Typography>
                                )}
                            </Box>
                            <TextField
                              size="small"
                              name="plan_expiry_date"
                              label="Plan expiry (DD-MM-YYYY)"
                              value={formatSalesDate(salesPlanExpiryDate)}
                              required={Boolean(selectedSalesPlan)}
                              InputProps={{ readOnly: true }}
                              slotProps={{ inputLabel: { shrink: true } }}
                            />
                            <TextField
                              size="small"
                              name="amount"
                              label="Amount (INR)"
                              type="number"
                              value={selectedSalesPlan?.amount || ''}
                              required={Boolean(selectedSalesPlan)}
                              InputProps={{ readOnly: true }}
                              helperText={selectedSalesPlan ? `${selectedSalesPlan.duration_months} mo plan` : ''}
                              inputProps={{ min: 0, step: '0.01' }}
                            />
                            <TextField
                              size="small"
                              name="cre_id"
                              label="CRE name & ID"
                              select
                              required
                              defaultValue={salesEntryBeingEdited?.cre_id ?? ''}
                              slotProps={{ inputLabel: { shrink: true } }}
                            >
                              {!salesEmployees.length && (
                                <MenuItem value="" disabled>No eligible employees</MenuItem>
                              )}
                              {salesEmployees.map((employee) => (
                                <MenuItem key={employee.id} value={employee.id}>
                                  {employee.full_name} · {employee.employee_id}{employee.username ? ` (@${employee.username})` : ''}
                                </MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              size="small"
                              name="assigned_to_id"
                              label="Assigned to"
                              select
                              defaultValue={salesEntryBeingEdited?.assigned_to_id ?? ''}
                              slotProps={{ inputLabel: { shrink: true } }}
                              helperText={(canManageEmployeeDirectory || canManageAccounts) ? (
                                <Button
                                  size="small"
                                  variant="text"
                                  onClick={(e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    openCreateEmployeeDialog()
                                  }}
                                  startIcon={<PersonAddAlt1OutlinedIcon sx={{ fontSize: '0.875rem !important' }} />}
                                  sx={{ textTransform: 'none', py: 0, px: 0.5, minHeight: 'auto', fontSize: '0.7rem', mt: 0.25 }}
                                >
                                  + Add employee
                                </Button>
                              ) : undefined}
                            >
                              <MenuItem value="">
                                <em>None / Unassigned</em>
                              </MenuItem>
                              {salesEmployees.map((employee) => (
                                <MenuItem key={employee.id} value={employee.id}>
                                  {employee.full_name} · {employee.employee_id}{employee.username ? ` (@${employee.username})` : ''}
                                </MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              size="small"
                              name="payment_status"
                              label="Payment status"
                              select
                              value={salesPaymentStatus}
                              onChange={(event) => {
                                setSalesPaymentStatus(event.target.value)
                                setSalesRefundAmount('')
                              }}
                              slotProps={{ inputLabel: { shrink: true } }}
                            >
                              <MenuItem value="paid">Paid</MenuItem>
                              <MenuItem value="unpaid">Unpaid</MenuItem>
                              <MenuItem value="partial">Partial</MenuItem>
                              <MenuItem value="refund">Refund</MenuItem>
                            </TextField>
                            <Box className="inventory-item-type-field">
                              <TextField
                                size="small"
                                name="payment_method"
                                label="Payment method"
                                select
                                required
                                fullWidth
                                value={salesPaymentMethod}
                                onChange={(event) => {
                                  if (event.target.value === '__manage_payment_methods__') {
                                    setPaymentMethodDialogOpen(true)
                                    return
                                  }
                                  setSalesPaymentMethod(event.target.value)
                                }}
                                slotProps={{ inputLabel: { shrink: true } }}
                              >
                                {!salesPaymentMethods.length && (
                                  <MenuItem value="" disabled>No payment methods configured</MenuItem>
                                )}
                                {salesPaymentMethods.map((pm) => (
                                  <MenuItem key={pm.id} value={pm.name}>
                                    {pm.name}
                                  </MenuItem>
                                ))}
                                {isAdministrator && (
                                  <MenuItem value="__manage_payment_methods__" sx={{ color: 'primary.main', fontWeight: 600 }}>
                                    + Add new / Manage payment methods…
                                  </MenuItem>
                                )}
                              </TextField>
                              {isAdministrator && (
                                <Button
                                  size="small"
                                  variant="text"
                                  onClick={() => setPaymentMethodDialogOpen(true)}
                                  startIcon={<AddCircleOutlineRoundedIcon sx={{ fontSize: '0.875rem !important' }} />}
                                  sx={{ textTransform: 'none', py: 0, px: 0.5, minHeight: 'auto', fontSize: '0.7rem', mt: 0.25 }}
                                >
                                  + Manage methods
                                </Button>
                              )}
                            </Box>
                            <TextField
                              size="small"
                              name="amount_received"
                              label="Amount received (INR)"
                              type="number"
                              required={salesPaymentStatus === 'partial' || salesPaymentStatus === 'refund'}
                              value={salesAmountReceivedValue}
                              onChange={(event) => setSalesAmountReceived(event.target.value)}
                              InputProps={{
                                readOnly: salesPaymentStatus === 'paid'
                                  || salesPaymentStatus === 'unpaid',
                              }}
                              inputProps={{ min: 0, step: '0.01' }}
                            />
                            {salesPaymentStatus === 'refund' ? (
                              <TextField
                                size="small"
                                name="refund_amount"
                                label="Refund amount (INR)"
                                type="number"
                                required
                                value={salesRefundAmount}
                                onChange={(event) => setSalesRefundAmount(event.target.value)}
                                inputProps={{ min: 0.01, step: '0.01' }}
                              />
                            ) : (
                              <input type="hidden" name="refund_amount" value="0" />
                            )}
                          </Box>
                        </DialogContent>
                        <DialogActions>
                          <Button
                            onClick={() => {
                              setSalesCreateOpen(false)
                              setSalesEntryBeingEdited(null)
                              setSalesSelectedPlanId('')
                              setSalesSaleDate(formatSalesDate(TODAY))
                              setSalesPaymentStatus('paid')
                              setSalesPaymentMethod('upi')
                              setSalesAddress('')
                              setSalesAmountReceived('')
                              setSalesRefundAmount('')
                            }}
                            disabled={loading}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" variant="contained" disabled={loading}>
                            {loading
                              ? <CircularProgress size={21} color="inherit" />
                              : salesEntryBeingEdited
                                ? 'Update sales entry'
                                : 'Save sales entry'}
                          </Button>
                        </DialogActions>
                      </Box>
                    </Dialog>
                    <Dialog
                      open={Boolean(salesEntryBeingDeleted)}
                      onClose={() => setSalesEntryBeingDeleted(null)}
                      aria-labelledby="sales-entry-delete-title"
                    >
                      <DialogTitle id="sales-entry-delete-title">
                        Delete sales entry?
                      </DialogTitle>
                      <DialogContent>
                        <Typography>
                          This will permanently delete sales entry
                          {' '}
                          {salesEntryBeingDeleted?.sl_no}.
                        </Typography>
                      </DialogContent>
                      <DialogActions>
                        <Button
                          onClick={() => setSalesEntryBeingDeleted(null)}
                          disabled={loading}
                        >
                          Cancel
                        </Button>
                        <Button
                          color="error"
                          variant="contained"
                          onClick={handleDeleteSalesEntry}
                          disabled={loading}
                        >
                          {loading
                            ? <CircularProgress size={21} color="inherit" />
                            : 'Delete entry'}
                        </Button>
                      </DialogActions>
                    </Dialog>
                    <Dialog
                      open={salesPlanDialogOpen}
                      onClose={() => {
                        setSalesPlanDialogOpen(false)
                        setSalesPlanBeingEdited(null)
                      }}
                      fullWidth
                      maxWidth="sm"
                      aria-labelledby="sales-plan-dialog-title"
                    >
                      <DialogTitle id="sales-plan-dialog-title">Manage sales plans</DialogTitle>
                      <DialogContent dividers>
                        {salesPlans.map((plan) => (
                          <Box className="organization-option-row" key={plan.id}>
                            <Box>
                              <Typography>{plan.name}</Typography>
                              <Typography variant="body2" color="text.secondary">
                                {plan.amount === null
                                  ? 'Amount not set'
                                  : formatSalary(Number(plan.amount))}
                                {' · '}
                                {plan.duration_months === null
                                  ? 'Duration not set'
                                  : `${plan.duration_months} months`}
                              </Typography>
                            </Box>
                            <Box>
                              <IconButton
                                aria-label={`Edit ${plan.name} plan`}
                                onClick={() => setSalesPlanBeingEdited(plan)}
                                disabled={loading}
                                size="small"
                              >
                                <EditOutlinedIcon fontSize="small" />
                              </IconButton>
                              <IconButton
                                aria-label={`Delete ${plan.name} plan`}
                                onClick={() => setSalesPlanBeingDeleted(plan)}
                                disabled={loading}
                                size="small"
                              >
                                <DeleteOutlineRoundedIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </Box>
                        ))}
                        {!salesPlans.length && (
                          <Typography color="text.secondary">
                            No plans configured yet.
                          </Typography>
                        )}
                        <Box
                          component="form"
                          onSubmit={handleSaveSalesPlan}
                          className="sales-plan-form"
                          key={salesPlanBeingEdited?.id || 'new-sales-plan'}
                        >
                          <Typography component="h3">
                            {salesPlanBeingEdited ? 'Edit plan' : 'Add plan'}
                          </Typography>
                          <Box className="inventory-form-grid">
                            <TextField
                              name="name"
                              label="Plan name"
                              required
                              defaultValue={salesPlanBeingEdited?.name || ''}
                              inputProps={{ maxLength: 100 }}
                            />
                            <TextField
                              name="amount"
                              label="Plan amount (INR)"
                              type="number"
                              required
                              defaultValue={salesPlanBeingEdited?.amount ?? ''}
                              inputProps={{ min: 0, step: '0.01' }}
                            />
                            <TextField
                              name="duration_months"
                              label="Plan duration (months)"
                              type="number"
                              required
                              defaultValue={salesPlanBeingEdited?.duration_months ?? ''}
                              inputProps={{ min: 1, step: 1 }}
                            />
                          </Box>
                          <DialogActions>
                            {salesPlanBeingEdited && (
                              <Button
                                onClick={() => setSalesPlanBeingEdited(null)}
                                disabled={loading}
                              >
                                Cancel edit
                              </Button>
                            )}
                            <Button type="submit" variant="contained" disabled={loading}>
                              {loading
                                ? <CircularProgress size={21} color="inherit" />
                                : salesPlanBeingEdited ? 'Save plan' : 'Add plan'}
                            </Button>
                          </DialogActions>
                        </Box>
                      </DialogContent>
                      <DialogActions>
                        <Button
                          onClick={() => {
                            setSalesPlanDialogOpen(false)
                            setSalesPlanBeingEdited(null)
                          }}
                        >
                          Done
                        </Button>
                      </DialogActions>
                    </Dialog>
                    <Dialog
                      open={Boolean(salesPlanBeingDeleted)}
                      onClose={() => setSalesPlanBeingDeleted(null)}
                      aria-labelledby="sales-plan-delete-title"
                    >
                      <DialogTitle id="sales-plan-delete-title">Delete sales plan?</DialogTitle>
                      <DialogContent>
                        <Typography>
                          Delete the {salesPlanBeingDeleted?.name} plan? Plans used by sales entries
                          cannot be deleted.
                        </Typography>
                      </DialogContent>
                      <DialogActions>
                        <Button
                          onClick={() => setSalesPlanBeingDeleted(null)}
                          disabled={loading}
                        >
                          Cancel
                        </Button>
                        <Button
                          color="error"
                          variant="contained"
                          onClick={() => handleDeleteSalesPlan(salesPlanBeingDeleted)}
                          disabled={loading}
                        >
                          {loading
                            ? <CircularProgress size={21} color="inherit" />
                            : 'Delete plan'}
                        </Button>
                      </DialogActions>
                    </Dialog>
                    <Dialog
                      open={paymentMethodDialogOpen}
                      onClose={() => setPaymentMethodDialogOpen(false)}
                      fullWidth
                      maxWidth="sm"
                      aria-labelledby="sales-payment-methods-title"
                    >
                      <Box component="form" onSubmit={handleCreatePaymentMethod}>
                        <DialogTitle id="sales-payment-methods-title">Manage payment methods</DialogTitle>
                        <DialogContent dividers>
                          <Typography color="text.secondary" sx={{ mb: 2 }}>
                            Create or delete payment methods available in sales forms and filters.
                          </Typography>
                          {isAdministrator && (
                            <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
                              <TextField
                                label="New payment method name"
                                placeholder="e.g. Google Pay, PhonePe, Razorpay"
                                value={newPaymentMethodName}
                                onChange={(event) => setNewPaymentMethodName(event.target.value)}
                                inputProps={{ maxLength: 100 }}
                                required
                                fullWidth
                                size="small"
                              />
                              <Button type="submit" variant="contained" disabled={loading} sx={{ whiteSpace: 'nowrap' }}>
                                Add method
                              </Button>
                            </Box>
                          )}
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                            Existing payment methods ({salesPaymentMethods.length})
                          </Typography>
                          {!salesPaymentMethods.length && (
                            <Typography color="text.secondary">No payment methods configured yet.</Typography>
                          )}
                          {salesPaymentMethods.map((pm) => (
                            <Box
                              className="organization-option-row"
                              key={pm.id}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                py: 0.5,
                                minHeight: 40,
                              }}
                            >
                              {editingPaymentMethodId === pm.id ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                                  <TextField
                                    size="small"
                                    value={editingPaymentMethodName}
                                    onChange={(e) => setEditingPaymentMethodName(e.target.value)}
                                    inputProps={{ maxLength: 100 }}
                                    autoFocus
                                    fullWidth
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault()
                                        handleUpdatePaymentMethod(pm)
                                      } else if (e.key === 'Escape') {
                                        setEditingPaymentMethodId(null)
                                        setEditingPaymentMethodName('')
                                      }
                                    }}
                                  />
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    onClick={() => handleUpdatePaymentMethod(pm)}
                                    disabled={loading || !editingPaymentMethodName.trim()}
                                    title="Save changes"
                                  >
                                    <CheckRoundedIcon fontSize="small" />
                                  </IconButton>
                                  <IconButton
                                    size="small"
                                    onClick={() => {
                                      setEditingPaymentMethodId(null)
                                      setEditingPaymentMethodName('')
                                    }}
                                    title="Cancel"
                                  >
                                    <CloseRoundedIcon fontSize="small" />
                                  </IconButton>
                                </Box>
                              ) : (
                                <>
                                  <Typography sx={{ fontWeight: 500 }}>{pm.name}</Typography>
                                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                                    {isAdministrator && (
                                      <IconButton
                                        aria-label={`Edit ${pm.name} payment method`}
                                        onClick={() => {
                                          setEditingPaymentMethodId(pm.id)
                                          setEditingPaymentMethodName(pm.name)
                                        }}
                                        disabled={loading}
                                        size="small"
                                        color="primary"
                                        title="Edit / Rename"
                                      >
                                        <EditOutlinedIcon fontSize="small" />
                                      </IconButton>
                                    )}
                                    {isAdministrator && (
                                      <IconButton
                                        aria-label={`Remove ${pm.name} payment method`}
                                        onClick={() => handleDeletePaymentMethod(pm)}
                                        disabled={loading}
                                        size="small"
                                        color="error"
                                        title="Delete"
                                      >
                                        <DeleteOutlineRoundedIcon fontSize="small" />
                                      </IconButton>
                                    )}
                                  </Box>
                                </>
                              )}
                            </Box>
                          ))}
                        </DialogContent>
                        <DialogActions>
                          <Button
                            onClick={() => {
                              setPaymentMethodDialogOpen(false)
                              setEditingPaymentMethodId(null)
                              setEditingPaymentMethodName('')
                            }}
                          >
                            Done
                          </Button>
                        </DialogActions>
                      </Box>
                    </Dialog>
                  </Box>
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

              {activeWorkspaceSection === 'leaves' && (() => {
                const myLeaveList = leaveRequests.filter(
                  (req) => req.employee_id === currentEmployee?.id
                )
                const pendingMyActionList = leaveRequests.filter(
                  (req) => req.can_recommend || req.can_approve
                )
                const effectiveLeaveTab = canManageLeaves ? leaveTab : (pendingMyActionList.length ? 'requests' : 'mine')

                return (
                  <Box className="employee-table-card leave-card" id="leave-management">
                    <Box className="employee-table-heading">
                      <Box>
                        <span className="auth-kicker">
                          {canManageLeaves ? 'WORKFORCE · ATTENDANCE & LEAVE' : 'MY WORKSPACE · ATTENDANCE & LEAVE'}
                        </span>
                        <Typography component="h2">
                          {canManageLeaves ? 'Leave Management' : 'My Leaves & Applications'}
                        </Typography>
                        <Typography>
                          {canManageLeaves
                            ? 'Apply for full-day or half-day leaves, view the continuous 2-month attendance matrix, and review authority recommendations & approvals.'
                            : 'Apply for full-day or half-day leaves, track application progress, and review recommendation and approval status.'}
                        </Typography>
                      </Box>
                      <Box className="employee-table-actions">
                        <Button
                          variant="contained"
                          startIcon={<EventAvailableOutlinedIcon />}
                          onClick={() => {
                            setApplyLeaveOpen(true)
                            setApplyStartDate(formatSalesDate(TODAY))
                            setApplyEndDate(formatSalesDate(TODAY))
                            setApplyDurationType('full')
                            setApplyHalfDayPeriod('morning')
                          }}
                        >
                          Apply for leave
                        </Button>
                        {canManageLeaves && (
                          <Button
                            variant="outlined"
                            startIcon={<AssessmentOutlinedIcon />}
                            onClick={handleOpenLeaveReportDialog}
                          >
                            Monthly Report
                          </Button>
                        )}
                        {canManageLeaves && isAdministrator && (
                          <Button
                            variant="outlined"
                            startIcon={<HowToRegOutlinedIcon />}
                            onClick={() => {
                              setSelectedRecommenderId(leaveAuthorities?.configs?.[0]?.recommending_authority_id || '')
                              setSelectedRecommender2Id(leaveAuthorities?.configs?.[0]?.recommending_authority_2_id || '')
                              setSelectedApproverId(leaveAuthorities?.configs?.[0]?.approving_authority_id || '')
                              setAuthorityConfigOpen(true)
                            }}
                          >
                            Configure authorities
                          </Button>
                        )}
                      </Box>
                    </Box>

                    {/* Summary Metric Cards */}
                    {canManageLeaves ? (
                      <Box className="leave-stat-grid">
                        <Box className="leave-stat-card stat-success">
                          <span className="stat-eyebrow">TODAY ON LEAVE</span>
                          <Typography className="stat-value">{leaveSummary?.today_on_leave_count || 0}</Typography>
                          {leaveSummary?.today_on_leave?.length ? (
                            <Box className="leave-today-chips">
                              {leaveSummary.today_on_leave.map((item) => (
                                <span className="leave-today-chip" key={item.id}>
                                  {item.employee_name} ({item.leave_type} · {item.duration})
                                </span>
                              ))}
                            </Box>
                          ) : (
                            <small className="stat-sub">All staff active today</small>
                          )}
                        </Box>
                        <Box className="leave-stat-card stat-warning">
                          <span className="stat-eyebrow">AWAITING RECOMMENDATION</span>
                          <Typography className="stat-value">{leaveSummary?.pending_recommendations_count || 0}</Typography>
                          <small className="stat-sub">Requests awaiting recommender review</small>
                        </Box>
                        <Box className="leave-stat-card stat-primary">
                          <span className="stat-eyebrow">AWAITING FINAL APPROVAL</span>
                          <Typography className="stat-value">{leaveSummary?.pending_approvals_count || 0}</Typography>
                          <small className="stat-sub">Recommended leaves awaiting sign-off</small>
                        </Box>
                        <Box className="leave-stat-card stat-primary">
                          <span className="stat-eyebrow">MY LEAVE RECORD ({TODAY.slice(0, 4)})</span>
                          <Typography className="stat-value">{leaveSummary?.my_stats?.days_taken_this_year || 0} days</Typography>
                          <small className="stat-sub">
                            {leaveSummary?.my_stats?.approved_leaves || 0} approved · {leaveSummary?.my_stats?.pending_leaves || 0} pending
                          </small>
                        </Box>
                      </Box>
                    ) : (
                      <Box className="leave-stat-grid" sx={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                        <Box className="leave-stat-card stat-primary">
                          <span className="stat-eyebrow">DAYS TAKEN ({TODAY.slice(0, 4)})</span>
                          <Typography className="stat-value">{leaveSummary?.my_stats?.days_taken_this_year || 0} days</Typography>
                          <small className="stat-sub">Total approved leave days this year</small>
                        </Box>
                        <Box className="leave-stat-card stat-success">
                          <span className="stat-eyebrow">APPROVED APPLICATIONS</span>
                          <Typography className="stat-value">{leaveSummary?.my_stats?.approved_leaves || 0}</Typography>
                          <small className="stat-sub">Leaves sanctioned and recorded</small>
                        </Box>
                        <Box className="leave-stat-card stat-warning">
                          <span className="stat-eyebrow">PENDING APPROVAL</span>
                          <Typography className="stat-value">{leaveSummary?.my_stats?.pending_leaves || 0}</Typography>
                          <small className="stat-sub">Applications currently in review</small>
                        </Box>
                      </Box>
                    )}

                    {/* Dedicated Action Required Card for Recommending / Approving Authorities */}
                    {pendingMyActionList.length > 0 && (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2,
                          mb: 3,
                          borderRadius: '12px',
                          border: '1.5px solid #f59e0b',
                          background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ThumbUpAltOutlinedIcon sx={{ color: '#d97706', fontSize: '1.5rem' }} />
                            <Box>
                              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#92400e', lineHeight: 1.2 }}>
                                Action Required: Leave Requests Awaiting Your Review
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#b45309' }}>
                                You are the designated authority to review and recommend/approve the following application{pendingMyActionList.length > 1 ? 's' : ''}:
                              </Typography>
                            </Box>
                          </Box>
                          <Chip
                            label={`${pendingMyActionList.length} Action Needed`}
                            color="warning"
                            size="small"
                            sx={{ fontWeight: 700 }}
                          />
                        </Box>
                        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #fde68a', borderRadius: '8px', bgcolor: '#fff' }}>
                          <Table size="small">
                            <TableHead sx={{ bgcolor: '#fffdf5' }}>
                              <TableRow>
                                <TableCell sx={{ fontWeight: 700 }}>Applicant</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Leave Type &amp; Duration</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Dates</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Days</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Reason</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {pendingMyActionList.map((req) => (
                                <TableRow key={req.id} hover>
                                  <TableCell>
                                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{req.employee_name}</Typography>
                                    <Typography variant="caption" sx={{ color: '#666', display: 'block' }}>
                                      {[req.employee_designation, req.employee_office_location].filter(Boolean).join(' · ')}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{req.leave_type_label}</Typography>
                                    <Typography variant="caption" sx={{ color: '#777' }}>
                                      {req.duration_type === 'half' ? `Half day (${req.half_day_period_label})` : 'Full day'}
                                    </Typography>
                                  </TableCell>
                                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                    {req.start_date === req.end_date ? req.start_date : `${req.start_date} → ${req.end_date}`}
                                  </TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>{req.total_days}d</TableCell>
                                  <TableCell sx={{ maxWidth: 220 }}>
                                    <Typography variant="body2" sx={{ fontSize: '0.8125rem' }}>{req.reason}</Typography>
                                  </TableCell>
                                  <TableCell>
                                    <span className={`role-chip ${req.status === 'recommended' ? 'role-manager' : 'role-team_leader'}`}>
                                      {req.status_label}
                                    </span>
                                  </TableCell>
                                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    {req.can_recommend && (
                                      <>
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="warning"
                                          startIcon={<ThumbUpAltOutlinedIcon />}
                                          onClick={() => {
                                            setLeaveBeingRecommended(req)
                                            setRecommendRemarks('')
                                          }}
                                          sx={{ mr: 1, textTransform: 'none', fontWeight: 600 }}
                                          title="Review and recommend this leave request"
                                        >
                                          Recommend
                                        </Button>
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          color="error"
                                          onClick={() => {
                                            setLeaveBeingRejected(req)
                                            setRejectionReasonInput('')
                                          }}
                                          sx={{ textTransform: 'none' }}
                                          title="Reject this leave request"
                                        >
                                          Reject
                                        </Button>
                                      </>
                                    )}
                                    {req.can_approve && (
                                      <>
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="success"
                                          startIcon={<CheckCircleOutlineRoundedIcon />}
                                          onClick={() => {
                                            setLeaveBeingApproved(req)
                                            setApproveRemarks('')
                                          }}
                                          sx={{ mr: 1, textTransform: 'none', fontWeight: 600 }}
                                          title="Approve this leave request"
                                        >
                                          Approve
                                        </Button>
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          color="error"
                                          onClick={() => {
                                            setLeaveBeingRejected(req)
                                            setRejectionReasonInput('')
                                          }}
                                          sx={{ textTransform: 'none' }}
                                          title="Reject this leave request"
                                        >
                                          Reject
                                        </Button>
                                      </>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Paper>
                    )}

                    {/* Navigation Tabs (Management Only) */}
                    {canManageLeaves && (
                      <Box className="leave-tabs-bar">
                        <Button
                          className={`leave-tab-btn${leaveTab === 'matrix' ? ' active' : ''}`}
                          onClick={() => setLeaveTab('matrix')}
                          startIcon={<CalendarMonthOutlinedIcon />}
                        >
                          Continuous Matrix (2 Months)
                        </Button>
                        <Button
                          className={`leave-tab-btn${leaveTab === 'requests' ? ' active' : ''}`}
                          onClick={() => setLeaveTab('requests')}
                          startIcon={<ReceiptLongOutlinedIcon />}
                        >
                          All Applications
                          {Boolean(pendingMyActionList.length) ? (
                            <span className="unread-badge" style={{ marginLeft: 6, background: '#ea580c', color: '#fff' }}>
                              {pendingMyActionList.length} action{pendingMyActionList.length > 1 ? 's' : ''} needed
                            </span>
                          ) : Boolean((leaveSummary?.pending_recommendations_count || 0) + (leaveSummary?.pending_approvals_count || 0)) ? (
                            <span className="unread-badge" style={{ marginLeft: 6, background: '#ea580c', color: '#fff' }}>
                              {(leaveSummary?.pending_recommendations_count || 0) + (leaveSummary?.pending_approvals_count || 0)}
                            </span>
                          ) : null}
                        </Button>
                        <Button
                          className={`leave-tab-btn${leaveTab === 'mine' ? ' active' : ''}`}
                          onClick={() => setLeaveTab('mine')}
                          startIcon={<PersonOutlineRoundedIcon />}
                        >
                          My Applications
                        </Button>
                        {isAdministrator && (
                          <Button
                            className={`leave-tab-btn${leaveTab === 'authorities' ? ' active' : ''}`}
                            onClick={() => setLeaveTab('authorities')}
                            startIcon={<HowToRegOutlinedIcon />}
                          >
                            Authority Rules
                          </Button>
                        )}
                      </Box>
                    )}

                    {/* TAB 1: Continuous Matrix */}
                    {canManageLeaves && effectiveLeaveTab === 'matrix' && (
                      <Box>
                        <Box className="matrix-controls-bar">
                          <Box className="matrix-month-nav">
                            <IconButton size="small" onClick={navigatePreviousMonth} title="Previous month">
                              <ChevronLeftRoundedIcon />
                            </IconButton>
                            <Typography className="matrix-month-title">
                              {leaveMatrix?.current_month?.month_name || 'Current Month'} — {leaveMatrix?.next_month?.month_name || 'Next Month'}
                            </Typography>
                            <IconButton size="small" onClick={navigateNextMonth} title="Next month">
                              <ChevronRightRoundedIcon />
                            </IconButton>
                            <Button size="small" variant="outlined" onClick={resetToCurrentMonth} startIcon={<TodayOutlinedIcon />}>
                              Today
                            </Button>
                          </Box>
                          <Box className="matrix-filters">
                            <TextField
                              size="small"
                              placeholder="Search employee…"
                              value={leaveMatrixSearch}
                              onChange={(e) => setLeaveMatrixSearch(e.target.value)}
                              InputProps={{
                                startAdornment: (
                                  <InputAdornment position="start">
                                    <SearchOutlinedIcon fontSize="small" />
                                  </InputAdornment>
                                ),
                              }}
                            />
                            <TextField
                              select
                              size="small"
                              value={leaveMatrixOfficeFilter}
                              onChange={(e) => setLeaveMatrixOfficeFilter(e.target.value)}
                              InputLabelProps={{ shrink: true }}
                              label="Office"
                              sx={{ minWidth: 120 }}
                            >
                              <MenuItem value="">All offices</MenuItem>
                              {organizationOptions.office_locations.map((loc) => (
                                <MenuItem key={loc.id} value={loc.name}>
                                  {loc.name}
                                </MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              select
                              size="small"
                              value={leaveMatrixDeptFilter}
                              onChange={(e) => setLeaveMatrixDeptFilter(e.target.value)}
                              InputLabelProps={{ shrink: true }}
                              label="Department"
                              sx={{ minWidth: 130 }}
                            >
                              <MenuItem value="">All departments</MenuItem>
                              {organizationOptions.departments.map((dept) => (
                                <MenuItem key={dept.id} value={dept.name}>
                                  {dept.name}
                                </MenuItem>
                              ))}
                            </TextField>
                          </Box>
                        </Box>

                        {/* Legend */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 1.5, fontSize: '0.8125rem', color: '#666' }}>
                          <span style={{ fontWeight: 600 }}>Legend:</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <span className="leave-pill pill-approved" style={{ width: 18, height: 18, fontSize: 8 }}>CL</span>
                            Approved Full Day
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <span className="leave-pill pill-half pill-half-morning" style={{ width: 18, height: 18, fontSize: 7 }}>½AM</span>
                            Approved Half Day (AM / PM)
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <span className="leave-pill pill-recommended" style={{ width: 18, height: 18, fontSize: 8 }}>REC</span>
                            Recommended
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <span className="leave-pill pill-pending" style={{ width: 18, height: 18, fontSize: 8 }}>PND</span>
                            Pending
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ width: 14, height: 14, background: '#3b45ca', borderRadius: 3, display: 'inline-block' }} />
                            Today
                          </span>
                        </Box>

                        {/* Matrix Grid */}
                        <Box className="matrix-table-container">
                          <table className="matrix-table">
                            <thead>
                              {/* Month Header Row */}
                              <tr>
                                <th className="matrix-th matrix-sticky-col" rowSpan={1} style={{ borderBottom: 'none' }} />
                                {leaveMatrix?.current_month && (
                                  <th
                                    colSpan={leaveMatrix.current_month.num_days}
                                    className="matrix-th matrix-month-header month-current"
                                  >
                                    {leaveMatrix.current_month.month_name} ({leaveMatrix.current_month.num_days} days)
                                  </th>
                                )}
                                {leaveMatrix?.next_month && (
                                  <th
                                    colSpan={leaveMatrix.next_month.num_days}
                                    className="matrix-th matrix-month-header month-next"
                                  >
                                    {leaveMatrix.next_month.month_name} ({leaveMatrix.next_month.num_days} days)
                                  </th>
                                )}
                              </tr>
                              {/* Days Subheader Row */}
                              <tr>
                                <th className="matrix-th matrix-sticky-col" style={{ padding: '8px 12px', fontSize: 12, fontWeight: 700 }}>
                                  Staff Member
                                </th>
                                {[...(leaveMatrix?.current_month?.days || []), ...(leaveMatrix?.next_month?.days || [])].map((day) => (
                                  <th
                                    key={day.date}
                                    className={`matrix-th matrix-day-header${day.is_weekend ? ' weekend' : ''}${day.is_today ? ' today' : ''}`}
                                    title={`${day.date} (${day.weekday})`}
                                  >
                                    <div className="day-num">{day.day}</div>
                                    <div className="day-name">{day.weekday.slice(0, 1)}</div>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {leaveMatrixLoading ? (
                                <tr>
                                  <td colSpan={1 + ((leaveMatrix?.current_month?.num_days || 30) + (leaveMatrix?.next_month?.num_days || 31))} style={{ padding: 40, textAlign: 'center', color: '#888' }}>
                                    Loading attendance matrix…
                                  </td>
                                </tr>
                              ) : (
                                (leaveMatrix?.employees || [])
                                  .filter((emp) => {
                                    if (leaveMatrixSearch && !emp.full_name.toLowerCase().includes(leaveMatrixSearch.toLowerCase()) && !emp.employee_id.toLowerCase().includes(leaveMatrixSearch.toLowerCase())) {
                                      return false
                                    }
                                    if (leaveMatrixOfficeFilter && emp.office_location !== leaveMatrixOfficeFilter) {
                                      return false
                                    }
                                    if (leaveMatrixDeptFilter && emp.department !== leaveMatrixDeptFilter) {
                                      return false
                                    }
                                    return true
                                  })
                                  .map((emp) => {
                                    const allDays = [...(leaveMatrix?.current_month?.days || []), ...(leaveMatrix?.next_month?.days || [])]
                                    return (
                                      <tr key={emp.id}>
                                        <td className="matrix-td matrix-sticky-col">
                                          <Box className="matrix-staff-info">
                                            <Avatar src={emp.avatar} sx={{ width: 28, height: 28, fontSize: 13 }}>
                                              {emp.full_name?.charAt(0).toUpperCase()}
                                            </Avatar>
                                            <Box className="matrix-staff-copy">
                                              <Typography className="matrix-staff-name" title={emp.full_name}>
                                                {emp.full_name}
                                              </Typography>
                                              <Typography className="matrix-staff-role">
                                                {[emp.designation, emp.office_location].filter(Boolean).join(' · ')}
                                              </Typography>
                                            </Box>
                                          </Box>
                                        </td>
                                        {allDays.map((day) => {
                                          const leave = emp.leaves?.[day.date]
                                          return (
                                            <td
                                              key={day.date}
                                              className={`matrix-td matrix-cell${day.is_weekend ? ' weekend' : ''}${day.is_today ? ' today-cell' : ''}`}
                                            >
                                              {leave ? (
                                                <span
                                                  className={`leave-pill ${leave.duration_type === 'half'
                                                      ? `pill-half pill-half-${leave.half_day_period || 'morning'}`
                                                      : `pill-${leave.status}`
                                                    }`}
                                                  title={`${emp.full_name} · ${leave.status_label}\nType: ${leave.leave_type_label} (${leave.duration_type === 'half' ? (leave.half_day_period_label || 'Half Day') : 'Full Day'})\nReason: ${leave.reason || 'None'}${leave.recommending_authority ? `\nRecommender: ${leave.recommending_authority}` : ''}${leave.approving_authority ? `\nApprover: ${leave.approving_authority}` : ''}${isAdministrator ? '\n(Click to delete leave record)' : ''}`}
                                                  onClick={() => {
                                                    if (isAdministrator && leave.id) {
                                                      setLeaveBeingDeleted({
                                                        id: leave.id,
                                                        employee_name: emp.full_name,
                                                        start_date: leave.start_date || day.date,
                                                        end_date: leave.end_date || day.date,
                                                        total_days: leave.total_days || 1,
                                                        leave_type_label: leave.leave_type_label,
                                                        status: leave.status,
                                                        status_label: leave.status_label,
                                                        reason: leave.reason,
                                                      })
                                                    }
                                                  }}
                                                  style={{ cursor: isAdministrator ? 'pointer' : 'default' }}
                                                >
                                                  {leave.duration_type === 'half'
                                                    ? `½${leave.half_day_period === 'afternoon' ? 'P' : 'A'}`
                                                    : (leave.leave_type === 'casual' ? 'CL' : leave.leave_type === 'sick' ? 'SL' : leave.leave_type === 'annual' ? 'PL' : 'LV')}
                                                </span>
                                              ) : null}
                                            </td>
                                          )
                                        })}
                                      </tr>
                                    )
                                  })
                              )}
                            </tbody>
                          </table>
                        </Box>
                      </Box>
                    )}

                    {/* TAB 2: All Applications Table */}
                    {canManageLeaves && effectiveLeaveTab === 'requests' && (
                      <Box>
                        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                          {['all', 'pending_my_action', 'pending', 'recommended', 'approved', 'rejected'].map((st) => (
                            <Button
                              key={st}
                              size="small"
                              variant={leaveStatusFilter === st ? 'contained' : 'outlined'}
                              color={st === 'pending_my_action' ? 'warning' : 'primary'}
                              onClick={() => setLeaveStatusFilter(st)}
                              sx={{ textTransform: 'none' }}
                            >
                              {st === 'all'
                                ? `All (${leaveRequests.length})`
                                : st === 'pending_my_action'
                                  ? `Pending My Action (${pendingMyActionList.length})`
                                  : st === 'pending'
                                    ? `Pending Recommendation (${leaveRequests.filter((r) => r.status === 'pending').length})`
                                    : st === 'recommended'
                                      ? `Recommended (${leaveRequests.filter((r) => r.status === 'recommended').length})`
                                      : `${st.charAt(0).toUpperCase() + st.slice(1)} (${leaveRequests.filter((r) => r.status === st).length})`}
                            </Button>
                          ))}
                        </Box>
                        <Box className="employee-table-scroll">
                          <Table size="small" aria-label="Leave applications">
                            <TableHead>
                              <TableRow>
                                <TableCell>Applicant</TableCell>
                                <TableCell>Leave Type &amp; Duration</TableCell>
                                <TableCell>Dates</TableCell>
                                <TableCell>Days</TableCell>
                                <TableCell>Reason</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Recommending Authority</TableCell>
                                <TableCell>Approving Authority</TableCell>
                                <TableCell align="right">Actions</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {leaveRequests
                                .filter((req) => {
                                  if (leaveStatusFilter === 'pending_my_action') {
                                    return req.can_recommend || req.can_approve
                                  }
                                  return leaveStatusFilter === 'all' || req.status === leaveStatusFilter
                                })
                                .map((req) => (
                                  <TableRow key={req.id} hover>
                                    <TableCell>
                                      <Box className="table-employee">
                                        <Avatar src={req.employee_avatar} className="table-avatar">
                                          {req.employee_name?.charAt(0).toUpperCase()}
                                        </Avatar>
                                        <Box>
                                          <Typography className="table-person-name">{req.employee_name}</Typography>
                                          <Typography className="table-username">
                                            {[req.employee_code, req.employee_designation].filter(Boolean).join(' · ')}
                                          </Typography>
                                        </Box>
                                      </Box>
                                    </TableCell>
                                    <TableCell>
                                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{req.leave_type_label}</Typography>
                                      <Typography variant="caption" sx={{ color: '#777' }}>
                                        {req.duration_type === 'half' ? `Half day (${req.half_day_period_label})` : 'Full day'}
                                      </Typography>
                                    </TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                      {req.start_date === req.end_date ? req.start_date : `${req.start_date} → ${req.end_date}`}
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>{req.total_days}d</TableCell>
                                    <TableCell sx={{ maxWidth: 220 }}>
                                      <Typography variant="body2" sx={{ fontSize: '0.8125rem' }}>{req.reason}</Typography>
                                    </TableCell>
                                    <TableCell>
                                      <span className={`role-chip ${req.status === 'approved' ? 'role-admin' : req.status === 'recommended' ? 'role-manager' : req.status === 'pending' ? 'role-team_leader' : ''}`}>
                                        {req.status_label}
                                      </span>
                                    </TableCell>
                                    <TableCell>
                                      <Typography variant="body2">
                                        {[req.recommending_authority_name, req.recommending_authority_2_name].filter(Boolean).join(' / ') || '—'}
                                      </Typography>
                                      {req.recommended_by_name && (
                                        <Typography variant="caption" sx={{ color: '#0b9e4d', display: 'block', fontWeight: 600 }}>
                                          ✓ By {req.recommended_by_name}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      <Typography variant="body2">{req.approving_authority_name || '—'}</Typography>
                                      {req.approved_by_name && (
                                        <Typography variant="caption" sx={{ color: '#0b9e4d', display: 'block', fontWeight: 600 }}>
                                          ✓ By {req.approved_by_name}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                      {req.can_recommend && (
                                        <>
                                          <Button
                                            size="small"
                                            variant="contained"
                                            color="warning"
                                            startIcon={<ThumbUpAltOutlinedIcon />}
                                            onClick={() => {
                                              setLeaveBeingRecommended(req)
                                              setRecommendRemarks('')
                                            }}
                                            sx={{ mr: 1 }}
                                          >
                                            Recommend
                                          </Button>
                                          <Button
                                            size="small"
                                            variant="outlined"
                                            color="error"
                                            onClick={() => {
                                              setLeaveBeingRejected(req)
                                              setRejectionReasonInput('')
                                            }}
                                            sx={{ mr: 1 }}
                                          >
                                            Reject
                                          </Button>
                                        </>
                                      )}
                                      {req.can_approve && (
                                        <>
                                          <Button
                                            size="small"
                                            variant="contained"
                                            color="success"
                                            startIcon={<CheckCircleOutlineRoundedIcon />}
                                            onClick={() => {
                                              setLeaveBeingApproved(req)
                                              setApproveRemarks('')
                                            }}
                                            sx={{ mr: 1 }}
                                          >
                                            Approve
                                          </Button>
                                          <Button
                                            size="small"
                                            variant="outlined"
                                            color="error"
                                            onClick={() => {
                                              setLeaveBeingRejected(req)
                                              setRejectionReasonInput('')
                                            }}
                                            sx={{ mr: 1 }}
                                          >
                                            Reject
                                          </Button>
                                        </>
                                      )}
                                      {req.can_cancel && (
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          color="inherit"
                                          onClick={() => handleCancelLeave(req)}
                                          sx={{ ml: 1 }}
                                        >
                                          Cancel
                                        </Button>
                                      )}
                                      {(isAdministrator || req.can_delete) && (
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          color="error"
                                          startIcon={<DeleteOutlineRoundedIcon />}
                                          onClick={() => setLeaveBeingDeleted(req)}
                                          sx={{ ml: 1 }}
                                          title={req.status === 'approved' ? 'Delete approved leave record' : 'Delete leave request'}
                                        >
                                          Delete
                                        </Button>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              {!leaveRequests.length && (
                                <TableRow>
                                  <TableCell colSpan={9} align="center" className="table-empty">
                                    No leave requests found.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </Box>
                      </Box>
                    )}

                    {/* TAB 3: My Applications */}
                    {effectiveLeaveTab === 'mine' && (
                      <Box>
                        <Box className="employee-table-scroll">
                          <Table size="small" aria-label="My leave applications">
                            <TableHead>
                              <TableRow>
                                <TableCell>Leave Type &amp; Duration</TableCell>
                                <TableCell>Dates</TableCell>
                                <TableCell>Days</TableCell>
                                <TableCell>Reason</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Workflow Tracking</TableCell>
                                <TableCell align="right">Actions</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {myLeaveList.map((req) => (
                                <TableRow key={req.id} hover>
                                  <TableCell>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{req.leave_type_label}</Typography>
                                    <Typography variant="caption" sx={{ color: '#777' }}>
                                      {req.duration_type === 'half' ? `Half day (${req.half_day_period_label})` : 'Full day'}
                                    </Typography>
                                  </TableCell>
                                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                    {req.start_date === req.end_date ? req.start_date : `${req.start_date} → ${req.end_date}`}
                                  </TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>{req.total_days}d</TableCell>
                                  <TableCell sx={{ maxWidth: 220 }}>
                                    <Typography variant="body2" sx={{ fontSize: '0.8125rem' }}>{req.reason}</Typography>
                                    {req.rejection_reason && (
                                      <Typography variant="caption" sx={{ color: '#dc2626', display: 'block', mt: 0.5 }}>
                                        Rejection note: {req.rejection_reason}
                                      </Typography>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <span className={`role-chip ${req.status === 'approved' ? 'role-admin' : req.status === 'recommended' ? 'role-manager' : req.status === 'pending' ? 'role-team_leader' : ''}`}>
                                      {req.status_label}
                                    </span>
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="caption" sx={{ display: 'block', color: '#555' }}>
                                      1. Recommended: {req.recommended_by_name ? `✓ ${req.recommended_by_name}` : [req.recommending_authority_name, req.recommending_authority_2_name].filter(Boolean).length ? `⏳ Awaiting ${[req.recommending_authority_name, req.recommending_authority_2_name].filter(Boolean).join(' / ')}` : 'Pending'}
                                    </Typography>
                                    <Typography variant="caption" sx={{ display: 'block', color: '#555' }}>
                                      2. Approved: {req.approved_by_name ? `✓ ${req.approved_by_name}` : req.approving_authority_name ? `⏳ Awaiting ${req.approving_authority_name}` : 'Pending'}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    {req.can_recommend && (
                                      <>
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="warning"
                                          startIcon={<ThumbUpAltOutlinedIcon />}
                                          onClick={() => {
                                            setLeaveBeingRecommended(req)
                                            setRecommendRemarks('')
                                          }}
                                          sx={{ mr: 1, textTransform: 'none', fontWeight: 600 }}
                                          title="Review and recommend this leave request"
                                        >
                                          Recommend
                                        </Button>
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          color="error"
                                          onClick={() => {
                                            setLeaveBeingRejected(req)
                                            setRejectionReasonInput('')
                                          }}
                                          sx={{ mr: 1, textTransform: 'none' }}
                                          title="Reject this leave request"
                                        >
                                          Reject
                                        </Button>
                                      </>
                                    )}
                                    {req.can_approve && (
                                      <>
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="success"
                                          startIcon={<CheckCircleOutlineRoundedIcon />}
                                          onClick={() => {
                                            setLeaveBeingApproved(req)
                                            setApproveRemarks('')
                                          }}
                                          sx={{ mr: 1, textTransform: 'none', fontWeight: 600 }}
                                          title="Approve this leave request"
                                        >
                                          Approve
                                        </Button>
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          color="error"
                                          onClick={() => {
                                            setLeaveBeingRejected(req)
                                            setRejectionReasonInput('')
                                          }}
                                          sx={{ mr: 1, textTransform: 'none' }}
                                          title="Reject this leave request"
                                        >
                                          Reject
                                        </Button>
                                      </>
                                    )}
                                    {req.can_cancel && (
                                      <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() => handleCancelLeave(req)}
                                        sx={{ mr: isAdministrator ? 1 : 0 }}
                                      >
                                        Cancel request
                                      </Button>
                                    )}
                                    {(isAdministrator || req.can_delete) && (
                                      <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        startIcon={<DeleteOutlineRoundedIcon />}
                                        onClick={() => setLeaveBeingDeleted(req)}
                                        title={req.status === 'approved' ? 'Delete approved leave record' : 'Delete leave request'}
                                      >
                                        Delete
                                      </Button>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))}
                              {!myLeaveList.length && (
                                <TableRow>
                                  <TableCell colSpan={7} align="center" className="table-empty">
                                    You have not applied for any leave yet. Click "+ Apply for leave" to submit an application.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </Box>
                      </Box>
                    )}

                    {/* TAB 4: Authority Rules (Admin Only) */}
                    {canManageLeaves && effectiveLeaveTab === 'authorities' && isAdministrator && (() => {
                      const globalDefaultConfig = (leaveAuthorities?.configs || []).find((c) => c.is_global_default)
                      const officeAuthorityConfigs = (leaveAuthorities?.configs || []).filter((c) => !c.is_global_default && c.office_location_id)

                      return (
                        <Box className="authority-config-card">
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                Leave Approval Workflow & Office Authority Rules
                              </Typography>
                              <Typography variant="body2" sx={{ color: '#666', mt: 0.5 }}>
                                Configure office-specific Recommending and Approving Authorities (e.g. Kozhikode Office) or set the Global Default fallback.
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                              <Button
                                variant="contained"
                                startIcon={<AddCircleOutlineRoundedIcon />}
                                onClick={() => handleOpenAuthorityDialog(null, 'office')}
                              >
                                Add Office Authority Rule
                              </Button>
                              <Button
                                variant="outlined"
                                startIcon={<PublicOutlinedIcon />}
                                onClick={() => handleOpenAuthorityDialog(globalDefaultConfig, 'global')}
                              >
                                Configure Global Default
                              </Button>
                            </Box>
                          </Box>

                          {/* Global Default Rule Banner */}
                          <Box sx={{ p: 2.5, mb: 3.5, border: '1px solid #dce2f3', borderRadius: 2.5, background: '#f8faff' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <PublicOutlinedIcon sx={{ color: '#4b4be6', fontSize: 20 }} />
                                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#2d3368' }}>
                                  Global Default Authority Rule
                                </Typography>
                                <span style={{ fontSize: 11, background: '#e0e7ff', color: '#3730a3', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>
                                  Fallback for all offices
                                </span>
                              </Box>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<EditOutlinedIcon />}
                                onClick={() => handleOpenAuthorityDialog(globalDefaultConfig, 'global')}
                              >
                                Edit Default
                              </Button>
                            </Box>

                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 2 }}>
                              <Box sx={{ p: 2, border: '1px solid #e2e5f1', borderRadius: 2, background: '#fff' }}>
                                <span className="authority-role-pill recommender">1. Primary Recommender</span>
                                <Typography variant="body1" sx={{ fontWeight: 700, mt: 1 }}>
                                  {globalDefaultConfig?.recommending_authority_name || 'Not Configured (Defaults to Admin)'}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#777', display: 'block', mt: 0.5 }}>
                                  Primary authority designated to review reasons and recommend leave requests.
                                </Typography>
                              </Box>
                              <Box sx={{ p: 2, border: '1px solid #e2e5f1', borderRadius: 2, background: '#fff' }}>
                                <span className="authority-role-pill recommender" style={{ background: '#f0fdf4', color: '#166534', borderColor: '#bbf7d0' }}>
                                  2. Additional Recommender
                                </span>
                                <Typography variant="body1" sx={{ fontWeight: 700, mt: 1 }}>
                                  {globalDefaultConfig?.recommending_authority_2_name || 'None / Optional'}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#777', display: 'block', mt: 0.5 }}>
                                  Second authority who can also review and recommend leave requests.
                                </Typography>
                              </Box>
                              <Box sx={{ p: 2, border: '1px solid #e2e5f1', borderRadius: 2, background: '#fff' }}>
                                <span className="authority-role-pill approver">3. Approving Authority</span>
                                <Typography variant="body1" sx={{ fontWeight: 700, mt: 1 }}>
                                  {globalDefaultConfig?.approving_authority_name || 'Not Configured (Defaults to Admin)'}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#777', display: 'block', mt: 0.5 }}>
                                  Receives notification once recommended, performs final review, and officially grants or rejects the leave.
                                </Typography>
                              </Box>
                            </Box>
                          </Box>

                          {/* Office Location Authority Rules */}
                          <Box sx={{ mb: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e202e', display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LocationOnOutlinedIcon sx={{ color: '#6666ff', fontSize: 20 }} />
                                Office-Wise Authorities ({officeAuthorityConfigs.length})
                              </Typography>
                            </Box>

                            {officeAuthorityConfigs.length === 0 ? (
                              <Box sx={{ p: 4, textAlign: 'center', background: '#fafbff', border: '1px dashed #c9d2ea', borderRadius: 2.5 }}>
                                <Typography variant="body2" sx={{ color: '#666', mb: 1.5 }}>
                                  No office-specific authority rules configured yet. All offices currently follow the Global Default. Click <b>+ Add Office Authority Rule</b> to specify authorities for branch offices (e.g. Kozhikode Office).
                                </Typography>
                                <Button
                                  variant="contained"
                                  size="small"
                                  startIcon={<AddCircleOutlineRoundedIcon />}
                                  onClick={() => handleOpenAuthorityDialog(null, 'office')}
                                >
                                  Add Office Authority Rule
                                </Button>
                              </Box>
                            ) : (
                              <Box className="table-wrapper">
                                <Table className="employee-table">
                                  <TableHead>
                                    <TableRow>
                                      <TableCell>Office Location</TableCell>
                                      <TableCell>1. Primary Recommender</TableCell>
                                      <TableCell>2. Additional Recommender</TableCell>
                                      <TableCell>3. Approving Authority</TableCell>
                                      <TableCell>Last Updated</TableCell>
                                      <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {officeAuthorityConfigs.map((cfg) => (
                                      <TableRow key={cfg.id} hover>
                                        <TableCell>
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <LocationOnOutlinedIcon fontSize="small" sx={{ color: '#4b4be6' }} />
                                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                              {cfg.office_location_name}
                                            </Typography>
                                          </Box>
                                        </TableCell>
                                        <TableCell>
                                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                            {cfg.recommending_authority_name || <em>Default / Admin</em>}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Typography variant="body2" sx={{ fontWeight: 600, color: cfg.recommending_authority_2_name ? 'inherit' : '#999' }}>
                                            {cfg.recommending_authority_2_name || <em>None</em>}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                            {cfg.approving_authority_name || <em>Default / Admin</em>}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Typography variant="caption" sx={{ color: '#888' }}>
                                            {cfg.updated_at ? formatSalesDateTime(cfg.updated_at) : '—'}
                                          </Typography>
                                        </TableCell>
                                        <TableCell align="right">
                                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                                            <Button
                                              size="small"
                                              variant="outlined"
                                              startIcon={<EditOutlinedIcon />}
                                              onClick={() => handleOpenAuthorityDialog(cfg, 'office')}
                                            >
                                              Edit
                                            </Button>
                                            <Button
                                              size="small"
                                              variant="outlined"
                                              color="error"
                                              startIcon={<DeleteOutlineRoundedIcon />}
                                              onClick={() => setDeletingAuthorityConfig(cfg)}
                                            >
                                              Delete
                                            </Button>
                                          </Box>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </Box>
                            )}
                          </Box>
                        </Box>
                      )
                    })()}

                    {/* Apply Leave Dialog */}
                    <Dialog
                      open={applyLeaveOpen}
                      onClose={() => setApplyLeaveOpen(false)}
                      fullWidth
                      maxWidth="sm"
                    >
                      <DialogTitle>Apply for leave</DialogTitle>
                      <DialogContent dividers>
                        <form id="apply-leave-form" onSubmit={handleApplyLeave}>
                          <FormControl component="fieldset" sx={{ mb: 2, display: 'block' }}>
                            <FormLabel component="legend" sx={{ fontSize: 13, fontWeight: 700, mb: 0.5 }}>
                              Duration
                            </FormLabel>
                            <RadioGroup
                              row
                              value={applyDurationType}
                              onChange={(e) => setApplyDurationType(e.target.value)}
                            >
                              <FormControlLabel value="full" control={<Radio size="small" />} label="Full Day" />
                              <FormControlLabel value="half" control={<Radio size="small" />} label="Half Day" />
                            </RadioGroup>
                          </FormControl>

                          {applyDurationType === 'half' ? (
                            <>
                              <TextField
                                label="Leave Date"
                                type="date"
                                fullWidth
                                required
                                value={applyStartDate}
                                onChange={(e) => {
                                  setApplyStartDate(e.target.value)
                                  setApplyEndDate(e.target.value)
                                }}
                                slotProps={{ inputLabel: { shrink: true } }}
                                sx={{ mb: 2 }}
                              />
                              <FormControl component="fieldset" sx={{ mb: 2, display: 'block' }}>
                                <FormLabel component="legend" sx={{ fontSize: 13, fontWeight: 700, mb: 0.5 }}>
                                  Half Day Period
                                </FormLabel>
                                <RadioGroup
                                  row
                                  value={applyHalfDayPeriod}
                                  onChange={(e) => setApplyHalfDayPeriod(e.target.value)}
                                >
                                  <FormControlLabel value="morning" control={<Radio size="small" />} label="First Half (Morning)" />
                                  <FormControlLabel value="afternoon" control={<Radio size="small" />} label="Second Half (Afternoon)" />
                                </RadioGroup>
                              </FormControl>
                            </>
                          ) : (
                            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
                              <TextField
                                label="Start Date"
                                type="date"
                                fullWidth
                                required
                                value={applyStartDate}
                                onChange={(e) => setApplyStartDate(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                              />
                              <TextField
                                label="End Date"
                                type="date"
                                fullWidth
                                required
                                value={applyEndDate}
                                onChange={(e) => setApplyEndDate(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                              />
                            </Box>
                          )}

                          <TextField
                            select
                            label="Leave Type"
                            fullWidth
                            required
                            value={applyLeaveType}
                            onChange={(e) => setApplyLeaveType(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ mb: 2 }}
                          >
                            <MenuItem value="casual">Casual Leave (CL)</MenuItem>
                            <MenuItem value="sick">Sick Leave (SL)</MenuItem>
                            <MenuItem value="annual">Annual / Privilege Leave (PL)</MenuItem>
                            <MenuItem value="emergency">Emergency Leave</MenuItem>
                            <MenuItem value="unpaid">Loss of Pay / Unpaid</MenuItem>
                            <MenuItem value="other">Other</MenuItem>
                          </TextField>

                          <TextField
                            label="Reason for leave"
                            fullWidth
                            required
                            multiline
                            minRows={3}
                            value={applyReason}
                            onChange={(e) => setApplyReason(e.target.value)}
                            placeholder="Provide the purpose or details for requesting leave…"
                            sx={{ mb: 2 }}
                          />

                          <Box sx={{ p: 1.5, background: '#f5f7fc', borderRadius: 2, border: '1px solid #e7eaf4' }}>
                            <Typography variant="caption" sx={{ color: '#555', display: 'block', lineHeight: 1.4 }}>
                              <b>Workflow notice:</b> Your request will be reviewed by your designated <b>Recommending Authority</b> ({leaveAuthorities?.configs?.[0]?.recommending_authority_name || 'Admin'}) and approved by your <b>Approving Authority</b> ({leaveAuthorities?.configs?.[0]?.approving_authority_name || 'Admin'}).
                            </Typography>
                          </Box>
                        </form>
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setApplyLeaveOpen(false)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button form="apply-leave-form" type="submit" variant="contained" disabled={loading}>
                          {loading ? 'Submitting…' : 'Submit Leave Application'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Recommend Dialog */}
                    <Dialog
                      open={Boolean(leaveBeingRecommended)}
                      onClose={() => setLeaveBeingRecommended(null)}
                      fullWidth
                      maxWidth="sm"
                    >
                      <DialogTitle>Review &amp; Recommend Leave Request</DialogTitle>
                      <DialogContent dividers>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <b>Applicant:</b> {leaveBeingRecommended?.employee_name} ({leaveBeingRecommended?.employee_designation})
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <b>Dates:</b> {leaveBeingRecommended?.start_date} → {leaveBeingRecommended?.end_date} ({leaveBeingRecommended?.total_days} day(s))
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 2 }}>
                          <b>Reason:</b> {leaveBeingRecommended?.reason}
                        </Typography>
                        <TextField
                          label="Recommendation remarks (optional)"
                          fullWidth
                          multiline
                          minRows={2}
                          value={recommendRemarks}
                          onChange={(e) => setRecommendRemarks(e.target.value)}
                          placeholder="Add any note for the approving authority…"
                        />
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setLeaveBeingRecommended(null)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button variant="contained" color="warning" onClick={handleRecommendLeave} disabled={loading}>
                          {loading ? 'Processing…' : 'Approve & Recommend'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Approve Dialog */}
                    <Dialog
                      open={Boolean(leaveBeingApproved)}
                      onClose={() => setLeaveBeingApproved(null)}
                      fullWidth
                      maxWidth="sm"
                    >
                      <DialogTitle>Approve leave request</DialogTitle>
                      <DialogContent dividers>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <b>Applicant:</b> {leaveBeingApproved?.employee_name} ({leaveBeingApproved?.employee_designation})
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <b>Dates:</b> {leaveBeingApproved?.start_date} → {leaveBeingApproved?.end_date} ({leaveBeingApproved?.total_days} day(s))
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <b>Reason:</b> {leaveBeingApproved?.reason}
                        </Typography>
                        {leaveBeingApproved?.recommendation_remarks && (
                          <Typography variant="body2" sx={{ mb: 2, color: '#b45309' }}>
                            <b>Recommender note:</b> {leaveBeingApproved.recommendation_remarks}
                          </Typography>
                        )}
                        <TextField
                          label="Approval remarks (optional)"
                          fullWidth
                          multiline
                          minRows={2}
                          value={approveRemarks}
                          onChange={(e) => setApproveRemarks(e.target.value)}
                          placeholder="Add note for the applicant…"
                        />
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setLeaveBeingApproved(null)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button variant="contained" color="success" onClick={handleApproveLeave} disabled={loading}>
                          {loading ? 'Approving…' : 'Grant Approval'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Reject Dialog */}
                    <Dialog
                      open={Boolean(leaveBeingRejected)}
                      onClose={() => setLeaveBeingRejected(null)}
                      fullWidth
                      maxWidth="sm"
                    >
                      <DialogTitle>Reject leave request</DialogTitle>
                      <DialogContent dividers>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          <b>Applicant:</b> {leaveBeingRejected?.employee_name} ({leaveBeingRejected?.employee_designation})
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 2 }}>
                          <b>Dates:</b> {leaveBeingRejected?.start_date} → {leaveBeingRejected?.end_date} ({leaveBeingRejected?.total_days} day(s))
                        </Typography>
                        <TextField
                          label="Reason for rejection"
                          fullWidth
                          required
                          multiline
                          minRows={3}
                          value={rejectionReasonInput}
                          onChange={(e) => setRejectionReasonInput(e.target.value)}
                          placeholder="State why this leave request is rejected…"
                        />
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setLeaveBeingRejected(null)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button variant="contained" color="error" onClick={handleRejectLeave} disabled={loading}>
                          {loading ? 'Rejecting…' : 'Confirm Rejection'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Authority Configuration Dialog (Admin) */}
                    <Dialog
                      open={authorityConfigOpen}
                      onClose={() => setAuthorityConfigOpen(false)}
                      fullWidth
                      maxWidth="sm"
                    >
                      <DialogTitle>
                        {editingAuthorityConfig
                          ? (editingAuthorityConfig.is_global_default
                            ? 'Configure Global Default Authorities'
                            : `Configure Authorities · ${editingAuthorityConfig.office_location_name || 'Office'}`)
                          : (selectedAuthorityScope === 'office'
                            ? 'Add Office Authority Rule'
                            : 'Configure Global Default Authorities')}
                      </DialogTitle>
                      <DialogContent dividers>
                        <form id="authority-config-form" onSubmit={handleSaveAuthorityConfig}>
                          <Typography variant="body2" sx={{ color: '#666', mb: 2 }}>
                            Assign staff members responsible for reviewing and authorizing employee leave requests.
                          </Typography>

                          {!editingAuthorityConfig && (
                            <FormControl component="fieldset" sx={{ mb: 2.5, display: 'block' }}>
                              <FormLabel component="legend" sx={{ fontSize: 13, fontWeight: 700, mb: 0.5 }}>
                                Rule Scope
                              </FormLabel>
                              <RadioGroup
                                row
                                value={selectedAuthorityScope}
                                onChange={(e) => setSelectedAuthorityScope(e.target.value)}
                              >
                                <FormControlLabel value="office" control={<Radio size="small" />} label="Office-Specific Rule" />
                                <FormControlLabel value="global" control={<Radio size="small" />} label="Global Default (All offices)" />
                              </RadioGroup>
                            </FormControl>
                          )}

                          {selectedAuthorityScope === 'office' && (
                            <TextField
                              select
                              fullWidth
                              required
                              label="Office Location"
                              value={selectedAuthorityOfficeId}
                              onChange={(e) => setSelectedAuthorityOfficeId(e.target.value)}
                              slotProps={{ inputLabel: { shrink: true } }}
                              disabled={Boolean(editingAuthorityConfig)}
                              sx={{ mb: 2.5 }}
                              helperText={editingAuthorityConfig ? 'Office location cannot be changed for an existing rule.' : 'Select the office branch for this authority workflow (e.g. Kozhikode Office).'}
                            >
                              <MenuItem value="" disabled>
                                <em>Select an office location</em>
                              </MenuItem>
                              {organizationOptions.office_locations.map((loc) => (
                                <MenuItem key={loc.id} value={loc.id}>
                                  {loc.name}
                                </MenuItem>
                              ))}
                            </TextField>
                          )}

                          <TextField
                            select
                            fullWidth
                            label="1. Primary Recommending Authority"
                            value={selectedRecommenderId}
                            onChange={(e) => setSelectedRecommenderId(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ mb: 2.5 }}
                            helperText="Primary staff member designated to review and recommend leaves for this office."
                          >
                            <MenuItem value="">
                              <em>None (Defaults to Administrator)</em>
                            </MenuItem>
                            {(leaveAuthorities?.available_authorities || []).map((auth) => (
                              <MenuItem key={auth.id} value={auth.id}>
                                {auth.name} · {auth.designation} {[auth.department, auth.office_location].filter(Boolean).length ? `(${[auth.department, auth.office_location].filter(Boolean).join(' · ')})` : ''}
                              </MenuItem>
                            ))}
                          </TextField>

                          <TextField
                            select
                            fullWidth
                            label="2. Additional Recommending Authority (Optional second person)"
                            value={selectedRecommender2Id}
                            onChange={(e) => setSelectedRecommender2Id(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ mb: 2.5 }}
                            helperText="Additional recommending authority who can also review and recommend leave requests."
                          >
                            <MenuItem value="">
                              <em>None / Not Assigned</em>
                            </MenuItem>
                            {(leaveAuthorities?.available_authorities || []).map((auth) => (
                              <MenuItem key={auth.id} value={auth.id}>
                                {auth.name} · {auth.designation} {[auth.department, auth.office_location].filter(Boolean).length ? `(${[auth.department, auth.office_location].filter(Boolean).join(' · ')})` : ''}
                              </MenuItem>
                            ))}
                          </TextField>

                          <TextField
                            select
                            fullWidth
                            label="3. Approving Authority"
                            value={selectedApproverId}
                            onChange={(e) => setSelectedApproverId(e.target.value)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ mb: 1 }}
                            helperText="Final authority designated to officially approve or reject leaves for this office."
                          >
                            <MenuItem value="">
                              <em>None (Defaults to Administrator)</em>
                            </MenuItem>
                            {(leaveAuthorities?.available_authorities || []).map((auth) => (
                              <MenuItem key={auth.id} value={auth.id}>
                                {auth.name} · {auth.designation} {[auth.department, auth.office_location].filter(Boolean).length ? `(${[auth.department, auth.office_location].filter(Boolean).join(' · ')})` : ''}
                              </MenuItem>
                            ))}
                          </TextField>
                        </form>
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setAuthorityConfigOpen(false)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button form="authority-config-form" type="submit" variant="contained" disabled={loading}>
                          {loading ? 'Saving…' : 'Save Authority Rule'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Delete Office Authority Rule Confirmation Dialog */}
                    <Dialog
                      open={Boolean(deletingAuthorityConfig)}
                      onClose={() => setDeletingAuthorityConfig(null)}
                    >
                      <DialogTitle>Remove office authority rule?</DialogTitle>
                      <DialogContent>
                        <Typography variant="body2">
                          Are you sure you want to remove the authority rule for <b>{deletingAuthorityConfig?.office_location_name}</b>?
                          Employees in this office will revert to following the Global Default authorities.
                        </Typography>
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setDeletingAuthorityConfig(null)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button
                          variant="contained"
                          color="error"
                          onClick={() => handleDeleteAuthorityConfig(deletingAuthorityConfig)}
                          disabled={loading}
                        >
                          {loading ? 'Deleting…' : 'Remove Rule'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Delete Leave Request Confirmation Dialog (Admin Full Control) */}
                    <Dialog
                      open={Boolean(leaveBeingDeleted)}
                      onClose={() => setLeaveBeingDeleted(null)}
                      maxWidth="xs"
                      fullWidth
                    >
                      <DialogTitle sx={{ color: '#dc2626', display: 'flex', alignItems: 'center', gap: 1 }}>
                        <DeleteOutlineRoundedIcon />
                        Delete Leave Record
                      </DialogTitle>
                      <DialogContent dividers>
                        <Typography variant="body2" sx={{ mb: 1.5 }}>
                          Are you sure you want to permanently delete this leave application for <b>{leaveBeingDeleted?.employee_name}</b>?
                        </Typography>
                        <Box sx={{ p: 1.5, background: '#f8fafc', borderRadius: 1.5, border: '1px solid #e2e8f0', mb: 2, fontSize: '0.85rem' }}>
                          <div><b>Dates:</b> {leaveBeingDeleted?.start_date} → {leaveBeingDeleted?.end_date} ({leaveBeingDeleted?.total_days}d)</div>
                          <div><b>Leave Type:</b> {leaveBeingDeleted?.leave_type_label}</div>
                          <div><b>Status:</b> <span style={{ textTransform: 'uppercase', fontWeight: 700 }}>{leaveBeingDeleted?.status_label}</span></div>
                          {leaveBeingDeleted?.reason && <div><b>Reason:</b> {leaveBeingDeleted.reason}</div>}
                        </Box>
                        {leaveBeingDeleted?.status === 'approved' && (
                          <Box sx={{ p: 1.5, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 1.5, color: '#991b1b', fontSize: '0.8125rem' }}>
                            <b>Warning:</b> This is an <b>APPROVED</b> leave. Deleting it will permanently revoke the sanctioned days, remove it from attendance records, and clear it from the continuous matrix.
                          </Box>
                        )}
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setLeaveBeingDeleted(null)} disabled={loading}>
                          Cancel
                        </Button>
                        <Button
                          variant="contained"
                          color="error"
                          onClick={handleDeleteLeaveRequest}
                          disabled={loading}
                        >
                          {loading ? 'Deleting…' : 'Delete Permanently'}
                        </Button>
                      </DialogActions>
                    </Dialog>

                    {/* Monthly Leave Report Dialog (PDF & Excel Export) */}
                    <Dialog
                      open={leaveReportOpen}
                      onClose={() => setLeaveReportOpen(false)}
                      fullWidth
                      maxWidth="md"
                    >
                      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1, flexWrap: 'wrap', gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AssessmentOutlinedIcon sx={{ color: '#4338ca' }} />
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            Monthly Leave &amp; Attendance Report
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            variant="contained"
                            color="primary"
                            size="small"
                            startIcon={<PictureAsPdfOutlinedIcon />}
                            onClick={downloadLeaveReportPdf}
                            disabled={leaveReportLoading || !leaveReportData?.records?.length}
                          >
                            Download PDF
                          </Button>
                          <Button
                            variant="outlined"
                            color="success"
                            size="small"
                            startIcon={<FileDownloadOutlinedIcon />}
                            onClick={downloadLeaveReportExcel}
                            disabled={leaveReportLoading || !leaveReportData?.records?.length}
                          >
                            Download Excel
                          </Button>
                        </Box>
                      </DialogTitle>
                      <DialogContent dividers>
                        {/* Filter controls row */}
                        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2.5, alignItems: 'center', p: 1.5, background: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                          <TextField
                            select
                            size="small"
                            label="Month"
                            value={leaveReportMonth}
                            onChange={(e) => {
                              const m = Number(e.target.value)
                              setLeaveReportMonth(m)
                              fetchLeaveReport(leaveReportYear, m, leaveReportOffice, leaveReportDept, leaveReportStatus)
                            }}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ minWidth: 140 }}
                          >
                            {[
                              { v: 1, l: 'January' }, { v: 2, l: 'February' }, { v: 3, l: 'March' }, { v: 4, l: 'April' },
                              { v: 5, l: 'May' }, { v: 6, l: 'June' }, { v: 7, l: 'July' }, { v: 8, l: 'August' },
                              { v: 9, l: 'September' }, { v: 10, l: 'October' }, { v: 11, l: 'November' }, { v: 12, l: 'December' },
                            ].map((m) => (
                              <MenuItem key={m.v} value={m.v}>{m.l}</MenuItem>
                            ))}
                          </TextField>

                          <TextField
                            select
                            size="small"
                            label="Year"
                            value={leaveReportYear}
                            onChange={(e) => {
                              const y = Number(e.target.value)
                              setLeaveReportYear(y)
                              fetchLeaveReport(y, leaveReportMonth, leaveReportOffice, leaveReportDept, leaveReportStatus)
                            }}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ minWidth: 110 }}
                          >
                            {[2024, 2025, 2026, 2027].map((y) => (
                              <MenuItem key={y} value={y}>{y}</MenuItem>
                            ))}
                          </TextField>

                          <TextField
                            select
                            size="small"
                            label="Office"
                            value={leaveReportOffice}
                            onChange={(e) => {
                              const off = e.target.value
                              setLeaveReportOffice(off)
                              fetchLeaveReport(leaveReportYear, leaveReportMonth, off, leaveReportDept, leaveReportStatus)
                            }}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ minWidth: 140 }}
                          >
                            <MenuItem value="">All Offices</MenuItem>
                            {(organizationOptions?.office_locations || []).map((loc) => (
                              <MenuItem key={loc.id} value={loc.id}>{loc.name}</MenuItem>
                            ))}
                          </TextField>

                          <TextField
                            select
                            size="small"
                            label="Department"
                            value={leaveReportDept}
                            onChange={(e) => {
                              const dep = e.target.value
                              setLeaveReportDept(dep)
                              fetchLeaveReport(leaveReportYear, leaveReportMonth, leaveReportOffice, dep, leaveReportStatus)
                            }}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ minWidth: 140 }}
                          >
                            <MenuItem value="">All Departments</MenuItem>
                            {(organizationOptions?.departments || []).map((dept) => (
                              <MenuItem key={dept.id} value={dept.id}>{dept.name}</MenuItem>
                            ))}
                          </TextField>

                          <TextField
                            select
                            size="small"
                            label="Status"
                            value={leaveReportStatus}
                            onChange={(e) => {
                              const st = e.target.value
                              setLeaveReportStatus(st)
                              fetchLeaveReport(leaveReportYear, leaveReportMonth, leaveReportOffice, leaveReportDept, st)
                            }}
                            slotProps={{ inputLabel: { shrink: true } }}
                            sx={{ minWidth: 130 }}
                          >
                            <MenuItem value="all">All Statuses</MenuItem>
                            <MenuItem value="approved">Approved</MenuItem>
                            <MenuItem value="pending">Pending</MenuItem>
                            <MenuItem value="recommended">Recommended</MenuItem>
                            <MenuItem value="rejected">Rejected</MenuItem>
                          </TextField>
                        </Box>

                        {/* Metric Stat Cards */}
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 1.5, mb: 2.5 }}>
                          <Box sx={{ p: 1.5, border: '1px solid #e0e7ff', background: '#f5f7ff', borderRadius: 2 }}>
                            <Typography variant="caption" sx={{ color: '#4338ca', fontWeight: 700, textTransform: 'uppercase' }}>Total Applications</Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e1b4b', mt: 0.5 }}>{leaveReportData?.summary?.total_applications || 0}</Typography>
                          </Box>
                          <Box sx={{ p: 1.5, border: '1px solid #dcfce7', background: '#f0fdf4', borderRadius: 2 }}>
                            <Typography variant="caption" sx={{ color: '#15803d', fontWeight: 700, textTransform: 'uppercase' }}>Approved Days</Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: '#14532d', mt: 0.5 }}>{leaveReportData?.summary?.total_days_approved || 0}d</Typography>
                          </Box>
                          <Box sx={{ p: 1.5, border: '1px solid #dcfce7', background: '#f0fdf4', borderRadius: 2 }}>
                            <Typography variant="caption" sx={{ color: '#15803d', fontWeight: 700, textTransform: 'uppercase' }}>Approved Leaves</Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: '#14532d', mt: 0.5 }}>{leaveReportData?.summary?.approved_count || 0}</Typography>
                          </Box>
                          <Box sx={{ p: 1.5, border: '1px solid #fef3c7', background: '#fffbeb', borderRadius: 2 }}>
                            <Typography variant="caption" sx={{ color: '#b45309', fontWeight: 700, textTransform: 'uppercase' }}>Awaiting Action</Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: '#78350f', mt: 0.5 }}>{leaveReportData?.summary?.pending_count || 0}</Typography>
                          </Box>
                          <Box sx={{ p: 1.5, border: '1px solid #fee2e2', background: '#fef2f2', borderRadius: 2 }}>
                            <Typography variant="caption" sx={{ color: '#b91c1c', fontWeight: 700, textTransform: 'uppercase' }}>Rejected Leaves</Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: '#7f1d1d', mt: 0.5 }}>{leaveReportData?.summary?.rejected_count || 0}</Typography>
                          </Box>
                        </Box>

                        {/* Records Preview Table */}
                        {leaveReportLoading ? (
                          <Box sx={{ p: 4, textAlign: 'center', color: '#666' }}>Loading monthly report data…</Box>
                        ) : !leaveReportData?.records?.length ? (
                          <Box sx={{ p: 4, textAlign: 'center', color: '#888', background: '#fafafa', borderRadius: 2 }}>
                            No leave applications found for the selected month and filters.
                          </Box>
                        ) : (
                          <Box sx={{ maxHeight: 340, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 1.5 }}>
                            <Table size="small" stickyHeader>
                              <TableHead>
                                <TableRow>
                                  <TableCell>Employee</TableCell>
                                  <TableCell>Dates</TableCell>
                                  <TableCell>Days</TableCell>
                                  <TableCell>Type</TableCell>
                                  <TableCell>Status</TableCell>
                                  <TableCell>Recommender(s)</TableCell>
                                  <TableCell>Approver</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {leaveReportData.records.map((r) => (
                                  <TableRow key={r.id} hover>
                                    <TableCell>
                                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{r.employee_name}</Typography>
                                      <Typography variant="caption" sx={{ color: '#666' }}>{[r.employee_code, r.office_location].filter(Boolean).join(' · ')}</Typography>
                                    </TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                      {r.start_date === r.end_date ? r.start_date : `${r.start_date} → ${r.end_date}`}
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>{r.total_days}d</TableCell>
                                    <TableCell>{r.leave_type_label}</TableCell>
                                    <TableCell>
                                      <span className={`role-chip ${r.status === 'approved' ? 'role-admin' : r.status === 'recommended' ? 'role-manager' : r.status === 'pending' ? 'role-team_leader' : ''}`}>
                                        {r.status_label}
                                      </span>
                                    </TableCell>
                                    <TableCell sx={{ fontSize: '0.75rem', color: '#555' }}>
                                      {r.recommended_by ? `✓ ${r.recommended_by}` : (r.recommending_authorities || '—')}
                                    </TableCell>
                                    <TableCell sx={{ fontSize: '0.75rem', color: '#555' }}>
                                      {r.approved_by ? `✓ ${r.approved_by}` : (r.approving_authority || '—')}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </Box>
                        )}
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setLeaveReportOpen(false)}>Close</Button>
                      </DialogActions>
                    </Dialog>
                  </Box>
                )
              })()}

              {canManageEmployeeDirectory
                && ![
                  'inventory',
                  'sales',
                  'partial-payments',
                  'refunds',
                  'sales-deleted',
                  'leaves',
                  'login-history',
                  'employee-activity',
                ].includes(activeWorkspaceSection) && (
                  <>
                    {canManageEmployeeDirectory && activeWorkspaceSection === 'dashboard' && !isAccountsDepartment && (
                      <Box className="admin-summary-grid" aria-label="Employee statistics">
                        {!isTeamLeader && (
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
                        )}
                        {visibleOfficeLocationSummaries.map((location) => (
                          <Box
                            className="admin-summary-card"
                            key={location.id}
                            sx={isTeamLeader ? { gridColumn: '1 / -1' } : undefined}
                          >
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
                        {canManageSales && (
                          <Box className="admin-summary-card admin-all-locations-card" sx={{ mt: 1 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, mb: 2 }}>
                              <Box>
                                <span className="admin-summary-eyebrow">
                                  {isTeamLeader && teamLeaderOfficeName ? `${teamLeaderOfficeName.toUpperCase()} SALES OVERVIEW` : 'SALES OVERVIEW'}
                                </span>
                                <Typography component="h2" className="admin-location-name">
                                  {isTeamLeader && teamLeaderOfficeName ? `${teamLeaderOfficeName} Sales & Collections` : 'Total Sales & Collections'}
                                </Typography>
                                <Typography className="admin-summary-caption">
                                  {salesSourceEntries.length} {salesSourceEntries.length === 1 ? 'sale entry' : 'sale entries'} recorded
                                </Typography>
                              </Box>
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() => navigateWorkspace('sales')}
                                startIcon={<ReceiptLongOutlinedIcon />}
                              >
                                Open sales management
                              </Button>
                            </Box>
                            <Box className="sales-payment-summary-grid">
                              {salesPeriodCards.map((card) => (
                                <Box className="sales-payment-summary-card" key={`dashboard-${card.label}`}>
                                  <Typography component="span">{card.label}</Typography>
                                  <Typography component="strong">{formatSalary(card.amount)}</Typography>
                                  <Box className="sales-payment-location-breakdown">
                                    {card.locationAmounts.map((location) => (
                                      <Box key={location.label}>
                                        <Typography component="span">{location.label}</Typography>
                                        <Typography component="strong">
                                          {formatSalary(location.amount)}
                                        </Typography>
                                      </Box>
                                    ))}
                                  </Box>
                                </Box>
                              ))}
                            </Box>
                          </Box>
                        )}
                      </Box>
                    )}
                    {(!isAccountsDepartment || activeWorkspaceSection !== 'dashboard') && (!isManager && !isTeamLeader ? true : activeWorkspaceSection !== 'dashboard') && (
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
                                {!isAdministrator && canManageAccounts && (
                                  <Button
                                    variant="contained"
                                    startIcon={<PersonAddAlt1OutlinedIcon />}
                                    onClick={openCreateEmployeeDialog}
                                  >
                                    Create employee
                                  </Button>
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
                                {isAdministrator && <TableCell>Created by</TableCell>}
                                {isAdministrator && <TableCell>Created date & time</TableCell>}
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
                                        src={getMediaUrl(employee.profile_picture)}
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
                                  {isAdministrator && (
                                    <TableCell>{employee.created_by_name || employee.created_by_username || '—'}</TableCell>
                                  )}
                                  {isAdministrator && (
                                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.8125rem' }}>
                                      {formatSalesDateTime(employee.created_at)}
                                    </TableCell>
                                  )}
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
                                            onClick={() => handleOpenEditEmployee(employee)}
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
                                  <TableCell colSpan={isAdministrator ? 10 : 8} align="center" className="table-empty">
                                    No {directoryTitle.toLocaleLowerCase()} found.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </Box>
                      </Box>
                    )}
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

              {isAdminLogin ? (
                <Box className="auth-route-switch">
                  <Typography>Signing in as a team member?</Typography>
                  <Button component="a" href="/login" size="small">
                    Go to team login
                  </Button>
                </Box>
              ) : (
                <Box className="auth-route-switch">
                  <Typography>Signing in as an administrator?</Typography>
                  <Button component="a" href="/pgadmin" size="small">
                    Go to admin login
                  </Button>
                </Box>
              )}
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
              Add office locations, departments, inventory item types, and payment methods.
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
                <MenuItem value="item_type">Inventory item type</MenuItem>
                <MenuItem value="payment_method">Payment method</MenuItem>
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
              ['Inventory item types', organizationOptions.item_types],
              ['Payment methods', organizationOptions.payment_methods || []],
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
                  src={getMediaUrl(employeeBeingViewed.profile_picture)}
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
                  ['Created by', employeeBeingViewed.created_by_name || employeeBeingViewed.created_by_username || '—'],
                  ['Created date & time', formatSalesDateTime(employeeBeingViewed.created_at)],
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
        onClose={handleCloseEditEmployee}
        fullWidth
        maxWidth="md"
      >
        <Box component="form" onSubmit={handleUpdateEmployee}>
          <DialogTitle>Edit employee account</DialogTitle>
          <DialogContent className="edit-employee-fields">
            {employeeBeingEdited && (
              <>
                <Box className={`upload-box edit-upload-box${editImagePreview ? ' has-image' : ''}`}>
                  <input
                    id="edit-profile-picture"
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageChange}
                    hidden
                  />
                  <label htmlFor="edit-profile-picture" className="upload-label">
                    {editImagePreview ? (
                      <Avatar src={getMediaUrl(editImagePreview)} className="upload-avatar" />
                    ) : (
                      <span className="upload-icon">
                        <AddAPhotoOutlinedIcon />
                      </span>
                    )}
                    <span className="upload-copy">
                      <b>{editSelectedImage ? editSelectedImage.name : (editImagePreview ? 'Change profile photo' : 'Add a profile photo')}</b>
                      <small>{editSelectedImage ? 'Choose a different image' : (editImagePreview ? 'Click to replace photo (PNG or JPG, up to 5 MB)' : 'PNG or JPG, up to 5 MB')}</small>
                    </span>
                  </label>
                  {editImagePreview && (
                    <Button
                      size="small"
                      color="inherit"
                      onClick={handleRemoveEditImage}
                      className="edit-upload-remove-btn"
                    >
                      Remove photo
                    </Button>
                  )}
                </Box>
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
                {isAdministrator && (
                  <FormControlLabel
                    className="employee-management-access-control"
                    control={
                      <Checkbox
                        checked={Boolean(employeeBeingEdited.can_manage_inventory)}
                        onChange={(event) => setEmployeeBeingEdited((current) => (
                          current
                            ? {
                              ...current,
                              can_manage_inventory: event.target.checked,
                            }
                            : current
                        ))}
                        color="primary"
                      />
                    }
                    label="Allow Inventory Mgmt access"
                  />
                )}
                {isAdministrator && (
                  <FormControlLabel
                    className="employee-management-access-control"
                    control={
                      <Checkbox
                        checked={Boolean(employeeBeingEdited.can_manage_sales)}
                        onChange={(event) => setEmployeeBeingEdited((current) => (
                          current
                            ? {
                              ...current,
                              can_manage_sales: event.target.checked,
                            }
                            : current
                        ))}
                        color="primary"
                      />
                    }
                    label="Allow Sales access"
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
            <Button onClick={handleCloseEditEmployee}>Cancel</Button>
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
