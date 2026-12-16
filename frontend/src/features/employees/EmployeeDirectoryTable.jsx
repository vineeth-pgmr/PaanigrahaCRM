import {
  Avatar,
  Box,
  Button,
  IconButton,
  MenuItem,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined'
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined'
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import TextField from '../../components/TextField.jsx'
import { ROLE_LABELS } from '../../shared/config.js'
import { formatSalesDateTime } from '../../shared/dateUtils.js'
import { getMediaUrl } from '../../shared/api.js'

export default function EmployeeDirectoryTable({
  activeWorkspaceSection,
  canManageAccounts,
  currentEmployee,
  directoryAscending,
  directoryDescription,
  directoryEmployees,
  directoryTitle,
  displayedDirectoryEmployees,
  handleOpenEditEmployee,
  handleRestoreEmployee,
  handleToggleEmployeeLogin,
  isAdministrator,
  isAllEmployeesDirectory,
  loading,
  officeLocationFilter,
  departmentFilter,
  onCreateEmployee,
  onDeleteEmployee,
  onManageDropdowns,
  onResetPassword,
  onSetAscending,
  onViewEmployee,
  officeLocations,
  departments,
  setDepartmentFilter,
  setOfficeLocationFilter,
}) {
  return (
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
                {officeLocations.map((option) => (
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
                {departments.map((option) => (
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
                  <Button variant="outlined" onClick={onManageDropdowns}>
                    Manage dropdowns
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<PersonAddAlt1OutlinedIcon />}
                    onClick={onCreateEmployee}
                  >
                    Create employee
                  </Button>
                </>
              )}
              {!isAdministrator && canManageAccounts && (
                <Button
                  variant="contained"
                  startIcon={<PersonAddAlt1OutlinedIcon />}
                  onClick={onCreateEmployee}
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
                    onClick={() => onSetAscending((ascending) => !ascending)}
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
                      <Typography className="table-person-name">
                        {employee.full_name}
                      </Typography>
                      <Typography className="table-username">
                        @{employee.username}
                      </Typography>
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
                  <TableCell>
                    {employee.created_by_name || employee.created_by_username || '—'}
                  </TableCell>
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
                    onClick={() => onViewEmployee(employee)}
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
                          onClick={() => onResetPassword(employee)}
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
                        onClick={() => onDeleteEmployee(employee)}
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
                <TableCell
                  colSpan={isAdministrator ? 10 : 8}
                  align="center"
                  className="table-empty"
                >
                  No {directoryTitle.toLocaleLowerCase()} found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}
