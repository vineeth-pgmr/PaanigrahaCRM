import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { formatSalesDate } from '../../shared/dateUtils.js'

export default function EmployeeBirthdaysTable({ employees }) {
  return (
    <Box className="employee-table-card login-history-card" id="employee-birthdays">
      <Box className="employee-table-heading">
        <Box>
          <span className="auth-kicker">TEAM CALENDAR</span>
          <Typography component="h2">Employee birthdays</Typography>
          <Typography>Birthdays for active and disabled employee accounts.</Typography>
        </Box>
        <Box className="employee-table-actions">
          <span className="employee-total">
            {employees.length} {employees.length === 1 ? 'employee' : 'employees'}
          </span>
        </Box>
      </Box>
      <Box className="employee-table-scroll">
        <Table size="small" aria-label="Employee birthdays">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Employee ID</TableCell>
              <TableCell>Birthday</TableCell>
              <TableCell>Designation</TableCell>
              <TableCell>Office location</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Account status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {employees.map((employee) => (
              <TableRow key={employee.id} hover>
                <TableCell>{employee.full_name || employee.username}</TableCell>
                <TableCell>{employee.employee_id || '—'}</TableCell>
                <TableCell>{formatSalesDate(employee.date_of_birth)}</TableCell>
                <TableCell>{employee.designation || '—'}</TableCell>
                <TableCell>{employee.office_location || '—'}</TableCell>
                <TableCell>{employee.department || '—'}</TableCell>
                <TableCell>{employee.is_active ? 'Active' : 'Disabled'}</TableCell>
              </TableRow>
            ))}
            {!employees.length && (
              <TableRow>
                <TableCell colSpan={7} align="center" className="table-empty">
                  No employee birthdays are available.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}
