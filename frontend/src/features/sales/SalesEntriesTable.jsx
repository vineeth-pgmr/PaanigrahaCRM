import {
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined'
import { PAYMENT_METHODS } from './constants.js'
import { formatSalesDate, formatSalesDateTime } from '../../shared/dateUtils.js'

export default function SalesEntriesTable({
  activeWorkspaceSection,
  displayedSalesEntries,
  loading,
  salesLoading,
  salesVisibleColumns,
  formatSalary,
  onDelete,
  onEdit,
  onPermanentDelete,
  onRestore,
}) {
  return (
    <Table size="small" stickyHeader className="employee-table sales-entries-table">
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
          {salesVisibleColumns.amount && (
            <TableCell className="sales-money-cell">Amount</TableCell>
          )}
          {salesVisibleColumns.received && (
            <TableCell className="sales-money-cell">Received</TableCell>
          )}
          {salesVisibleColumns.refunded && (
            <TableCell className="sales-money-cell">Refunded</TableCell>
          )}
          {salesVisibleColumns.cre && <TableCell>CRE</TableCell>}
          {salesVisibleColumns.assigned_to && <TableCell>Assigned to</TableCell>}
          {salesVisibleColumns.created_by && <TableCell>Created by</TableCell>}
          {salesVisibleColumns.created_at && <TableCell>Created date & time</TableCell>}
          {salesVisibleColumns.payment_status && <TableCell>Payment status</TableCell>}
          {salesVisibleColumns.actions && (
            <TableCell className="sales-actions-cell">Actions</TableCell>
          )}
        </TableRow>
      </TableHead>
      <TableBody>
        {displayedSalesEntries.map((entry) => (
          <TableRow key={entry.id} hover>
            {salesVisibleColumns.sl_no && <TableCell>{entry.sl_no}</TableCell>}
            {salesVisibleColumns.date && <TableCell>{formatSalesDate(entry.date)}</TableCell>}
            {salesVisibleColumns.receipt_number && <TableCell>{entry.receipt_number}</TableCell>}
            {salesVisibleColumns.payor_name && (
              <TableCell className="sales-person-cell">{entry.payor_name}</TableCell>
            )}
            {salesVisibleColumns.client_name && (
              <TableCell className="sales-person-cell sales-client-cell">
                {entry.client_name}
              </TableCell>
            )}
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
                  {entry.payment_method_display || (
                    PAYMENT_METHODS.find((method) => method.value === entry.payment_method)?.label
                    || entry.payment_method
                    || 'UPI'
                  )}
                </span>
              </TableCell>
            )}
            {salesVisibleColumns.plan_expiry && (
              <TableCell>{formatSalesDate(entry.plan_expiry_date)}</TableCell>
            )}
            {salesVisibleColumns.amount && (
              <TableCell className="sales-money-cell">
                {formatSalary(Number(entry.amount))}
              </TableCell>
            )}
            {salesVisibleColumns.received && (
              <TableCell className="sales-money-cell sales-received-cell">
                {formatSalary(Number(entry.amount_received || 0))}
              </TableCell>
            )}
            {salesVisibleColumns.refunded && (
              <TableCell className="sales-money-cell sales-refunded-cell">
                {formatSalary(Number(entry.refund_amount || 0))}
              </TableCell>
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
                  {entry.payment_status.charAt(0).toUpperCase() + entry.payment_status.slice(1)}
                </span>
              </TableCell>
            )}
            {salesVisibleColumns.actions && (
              <TableCell className="sales-actions-cell">
                {activeWorkspaceSection === 'sales-deleted' ? (
                  <>
                    <IconButton
                      aria-label={`Restore sales entry ${entry.sl_no}`}
                      title="Restore sales entry"
                      onClick={() => onRestore(entry)}
                      size="small"
                      color="primary"
                      disabled={loading}
                    >
                      <RestoreOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      aria-label={`Permanently delete sales entry ${entry.sl_no}`}
                      title="Permanently delete sales entry"
                      onClick={() => onPermanentDelete(entry)}
                      size="small"
                      color="error"
                      disabled={loading}
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <IconButton
                      aria-label={`Edit sales entry ${entry.sl_no}`}
                      onClick={() => onEdit(entry)}
                      size="small"
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      aria-label={`Delete sales entry ${entry.sl_no}`}
                      onClick={() => onDelete(entry)}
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
            <TableCell
              colSpan={Object.values(salesVisibleColumns).filter(Boolean).length || 1}
              align="center"
              className="table-empty"
            >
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
            <TableCell
              colSpan={Object.values(salesVisibleColumns).filter(Boolean).length || 1}
              align="center"
              className="table-empty"
            >
              Loading sales entries…
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
