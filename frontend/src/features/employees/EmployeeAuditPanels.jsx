import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import TextField from '../../components/TextField.jsx'
import { formatSessionDateTime } from '../../shared/dateUtils.js'

export function LoginHistoryPanel({
  loginHistory,
  loginHistoryFromDate,
  loginHistoryToDate,
  loginHistoryLoading,
  setLoginHistoryFromDate,
  setLoginHistoryToDate,
  setLoginHistoryLoading,
}) {
  return (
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
            {loginHistoryLoading && !loginHistory.length && (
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
  )
}

export function EmployeeActivityPanel({
  employeeActivity,
  employeeActivityFromDate,
  employeeActivityToDate,
  employeeActivityLoading,
  setEmployeeActivityFromDate,
  setEmployeeActivityToDate,
  setEmployeeActivityLoading,
}) {
  return (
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
            {employeeActivityLoading && !employeeActivity.length && (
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
  )
}
