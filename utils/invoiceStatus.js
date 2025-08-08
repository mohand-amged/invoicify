const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

// Define valid statuses and allowed transitions
const STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  VIEWED: 'viewed',
  PARTIALLY_PAID: 'partially_paid',
  PAID: 'paid',
  OVERDUE: 'overdue',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  DISPUTED: 'disputed',
};

// Define valid status transitions
const STATUS_TRANSITIONS = {
  [STATUS.DRAFT]: [STATUS.SENT, STATUS.CANCELLED],
  [STATUS.SENT]: [STATUS.VIEWED, STATUS.PARTIALLY_PAID, STATUS.PAID, STATUS.OVERDUE, STATUS.DISPUTED],
  [STATUS.VIEWED]: [STATUS.PARTIALLY_PAID, STATUS.PAID, STATUS.OVERDUE, STATUS.DISPUTED],
  [STATUS.PARTIALLY_PAID]: [STATUS.PAID, STATUS.OVERDUE, STATUS.DISPUTED, STATUS.REFUNDED],
  [STATUS.PAID]: [STATUS.REFUNDED, STATUS.DISPUTED],
  [STATUS.OVERDUE]: [STATUS.PAID, STATUS.PARTIALLY_PAID, STATUS.DISPUTED],
  [STATUS.CANCELLED]: [],
  [STATUS.REFUNDED]: [],
  [STATUS.DISPUTED]: [STATUS.PAID, STATUS.REFUNDED, STATUS.CANCELLED],
};

// Status display names for UI
const STATUS_DISPLAY_NAMES = {
  [STATUS.DRAFT]: 'Draft',
  [STATUS.SENT]: 'Sent',
  [STATUS.VIEWED]: 'Viewed',
  [STATUS.PARTIALLY_PAID]: 'Partially Paid',
  [STATUS.PAID]: 'Paid',
  [STATUS.OVERDUE]: 'Overdue',
  [STATUS.CANCELLED]: 'Cancelled',
  [STATUS.REFUNDED]: 'Refunded',
  [STATUS.DISPUTED]: 'Disputed',
};

// Status colors for UI
const STATUS_COLORS = {
  [STATUS.DRAFT]: '#9ca3af', // gray
  [STATUS.SENT]: '#3b82f6', // blue
  [STATUS.VIEWED]: '#06b6d4', // cyan
  [STATUS.PARTIALLY_PAID]: '#f59e0b', // amber
  [STATUS.PAID]: '#10b981', // emerald
  [STATUS.OVERDUE]: '#ef4444', // red
  [STATUS.CANCELLED]: '#6b7280', // gray-500
  [STATUS.REFUNDED]: '#8b5cf6', // violet
  [STATUS.DISPUTED]: '#f97316', // orange
};

// Validate if a status transition is allowed
function isValidTransition(currentStatus, newStatus) {
  // If statuses are the same, no actual transition is happening
  if (currentStatus === newStatus) return true;
  
  // Check if the new status is in the allowed transitions for current status
  return STATUS_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
}

// Create a new status history entry
function createStatusEntry(status, userId, notes = '') {
  return {
    id: uuidv4(),
    status,
    timestamp: new Date(),
    changedBy: userId, // Reference to the user who made the change
    notes,
  };
}

// Update invoice status with validation and history tracking
async function updateInvoiceStatus(invoice, newStatus, userId, notes = '') {
  const currentStatus = invoice.status;
  
  // Validate the transition
  if (!isValidTransition(currentStatus, newStatus)) {
    const error = new Error(`Invalid status transition from ${currentStatus} to ${newStatus}`);
    error.code = 'INVALID_STATUS_TRANSITION';
    throw error;
  }
  
  // Create status history entry
  const statusEntry = createStatusEntry(newStatus, userId, notes);
  
  // Update invoice status and history
  invoice.status = newStatus;
  
  // Initialize statusHistory if it doesn't exist
  if (!invoice.statusHistory) {
    invoice.statusHistory = [];
  }
  
  // Add the new status to history
  invoice.statusHistory.push(statusEntry);
  
  // Log the status change
  logger.info(`Invoice ${invoice._id} status changed from ${currentStatus} to ${newStatus}`, {
    invoiceId: invoice._id,
    previousStatus: currentStatus,
    newStatus,
    changedBy: userId,
    timestamp: new Date(),
  });
  
  // Save the updated invoice
  await invoice.save();
  
  return {
    success: true,
    previousStatus: currentStatus,
    newStatus,
    timestamp: statusEntry.timestamp,
    notes,
  };
}

// Check if an invoice is overdue
function isInvoiceOverdue(invoice) {
  if (invoice.status === STATUS.PAID || invoice.status === STATUS.CANCELLED) {
    return false;
  }
  
  const dueDate = new Date(invoice.dueDate);
  const today = new Date();
  
  // Reset time part for accurate date comparison
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);
  
  return dueDate < today;
}

// Get the next valid statuses for an invoice
function getNextValidStatuses(currentStatus) {
  return STATUS_TRANSITIONS[currentStatus] || [];
}

module.exports = {
  STATUS,
  STATUS_DISPLAY_NAMES,
  STATUS_COLORS,
  isValidTransition,
  updateInvoiceStatus,
  isInvoiceOverdue,
  getNextValidStatuses,
  createStatusEntry,
};
