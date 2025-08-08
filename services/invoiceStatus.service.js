const Invoice = require('../models/Invoice.model');
const { 
  STATUS, 
  updateInvoiceStatus, 
  getNextValidStatuses,
  STATUS_DISPLAY_NAMES,
  STATUS_COLORS
} = require('../utils/invoiceStatus');
const logger = require('../utils/logger');

class InvoiceStatusService {
  // Update invoice status with validation and history tracking
  static async updateStatus(invoiceId, newStatus, userId, notes = '') {
    try {
      const invoice = await Invoice.findById(invoiceId);
      
      if (!invoice) {
        throw new Error('Invoice not found');
      }
      
      // Update the status
      const result = await updateInvoiceStatus(invoice, newStatus, userId, notes);
      
      // If status was updated to PAID, update payment date
      if (newStatus === STATUS.PAID) {
        invoice.paymentDate = new Date();
        await invoice.save();
      }
      
      return {
        success: true,
        data: {
          invoiceId: invoice._id,
          previousStatus: result.previousStatus,
          newStatus: result.newStatus,
          timestamp: result.timestamp,
          notes: result.notes,
          nextValidStatuses: getNextValidStatuses(newStatus).map(status => ({
            value: status,
            label: STATUS_DISPLAY_NAMES[status],
            color: STATUS_COLORS[status]
          }))
        }
      };
    } catch (error) {
      logger.error(`Error updating invoice status: ${error.message}`, {
        invoiceId,
        newStatus,
        userId,
        error: error.stack
      });
      
      throw error;
    }
  }
  
  // Get status history for an invoice
  static async getStatusHistory(invoiceId) {
    try {
      const invoice = await Invoice.findById(invoiceId)
        .select('status statusHistory')
        .populate('statusHistory.changedBy', 'name email');
      
      if (!invoice) {
        throw new Error('Invoice not found');
      }
      
      return {
        success: true,
        data: {
          currentStatus: invoice.status,
          history: (invoice.statusHistory || []).map(entry => ({
            id: entry.id,
            status: entry.status,
            displayName: STATUS_DISPLAY_NAMES[entry.status] || entry.status,
            color: STATUS_COLORS[entry.status] || '#6b7280',
            timestamp: entry.timestamp,
            changedBy: entry.changedBy,
            notes: entry.notes || ''
          })).sort((a, b) => b.timestamp - a.timestamp) // Sort by most recent first
        }
      };
    } catch (error) {
      logger.error(`Error getting status history: ${error.message}`, {
        invoiceId,
        error: error.stack
      });
      
      throw error;
    }
  }
  
  // Check for overdue invoices and update their status
  static async processOverdueInvoices() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Find invoices that are not paid/cancelled and due date is before today
      const overdueInvoices = await Invoice.find({
        status: { $nin: [STATUS.PAID, STATUS.CANCELLED, STATUS.REFUNDED] },
        dueDate: { $lt: today },
        status: { $ne: STATUS.OVERDUE } // Not already marked as overdue
      });
      
      const results = [];
      
      // Update each overdue invoice
      for (const invoice of overdueInvoices) {
        try {
          const result = await updateInvoiceStatus(
            invoice, 
            STATUS.OVERDUE, 
            'system',
            'Invoice marked as overdue by system'
          );
          
          results.push({
            invoiceId: invoice._id,
            status: 'updated',
            previousStatus: result.previousStatus,
            newStatus: result.newStatus
          });
          
          logger.info(`Marked invoice ${invoice._id} as overdue`, {
            invoiceId: invoice._id,
            previousStatus: result.previousStatus,
            dueDate: invoice.dueDate
          });
          
        } catch (error) {
          logger.error(`Error marking invoice as overdue: ${error.message}`, {
            invoiceId: invoice._id,
            error: error.stack
          });
          
          results.push({
            invoiceId: invoice._id,
            status: 'error',
            error: error.message
          });
        }
      }
      
      return {
        success: true,
        processed: results.length,
        results
      };
      
    } catch (error) {
      logger.error(`Error processing overdue invoices: ${error.message}`, {
        error: error.stack
      });
      
      throw error;
    }
  }
  
  // Get all available statuses with display names and colors
  static getAvailableStatuses() {
    return Object.entries(STATUS_DISPLAY_NAMES).map(([value, label]) => ({
      value,
      label,
      color: STATUS_COLORS[value] || '#6b7280'
    }));
  }
  
  // Get valid next statuses for an invoice
  static getNextStatuses(currentStatus) {
    return getNextValidStatuses(currentStatus).map(status => ({
      value: status,
      label: STATUS_DISPLAY_NAMES[status],
      color: STATUS_COLORS[status]
    }));
  }
}

module.exports = InvoiceStatusService;
