const httpStatus = require('http-status');
const ApiError = require('../utils/ApiError');
const invoiceStatusService = require('../services/invoiceStatus.service');
const logger = require('../utils/logger');

/**
 * Update invoice status
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const updateInvoiceStatus = async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    const { status, notes } = req.body;
    const userId = req.user.id; // Assuming user is authenticated and user ID is in req.user
    
    if (!status) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'Status is required');
    }
    
    const result = await invoiceStatusService.updateStatus(
      invoiceId, 
      status, 
      userId, 
      notes
    );
    
    res.status(httpStatus.OK).json({
      success: true,
      data: result.data
    });
    
  } catch (error) {
    logger.error(`Error updating invoice status: ${error.message}`, {
      error: error.stack,
      invoiceId: req.params.invoiceId,
      status: req.body.status
    });
    
    next(error);
  }
};

/**
 * Get invoice status history
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const getStatusHistory = async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    
    const result = await invoiceStatusService.getStatusHistory(invoiceId);
    
    res.status(httpStatus.OK).json(result);
    
  } catch (error) {
    logger.error(`Error getting status history: ${error.message}`, {
      error: error.stack,
      invoiceId: req.params.invoiceId
    });
    
    next(error);
  }
};

/**
 * Get all available statuses
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const getAvailableStatuses = (req, res) => {
  try {
    const statuses = invoiceStatusService.getAvailableStatuses();
    
    res.status(httpStatus.OK).json({
      success: true,
      data: statuses
    });
    
  } catch (error) {
    logger.error(`Error getting available statuses: ${error.message}`, {
      error: error.stack
    });
    
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: 'Error retrieving statuses',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get next valid statuses for an invoice
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const getNextStatuses = async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    
    // Get the current invoice to check its status
    const invoice = await req.app.locals.db.Invoice.findById(invoiceId);
    
    if (!invoice) {
      throw new ApiError(httpStatus.NOT_FOUND, 'Invoice not found');
    }
    
    const nextStatuses = invoiceStatusService.getNextStatuses(invoice.status);
    
    res.status(httpStatus.OK).json({
      success: true,
      data: {
        currentStatus: invoice.status,
        nextStatuses
      }
    });
    
  } catch (error) {
    logger.error(`Error getting next statuses: ${error.message}`, {
      error: error.stack,
      invoiceId: req.params.invoiceId
    });
    
    next(error);
  }
};

module.exports = {
  updateInvoiceStatus,
  getStatusHistory,
  getAvailableStatuses,
  getNextStatuses,
};
