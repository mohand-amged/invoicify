const { isValidTransition } = require('../utils/invoiceStatus');
const ApiError = require('../utils/ApiError');
const httpStatus = require('http-status');

/**
 * Middleware to validate invoice status transitions
 * @param {string} statusParam - The request parameter containing the status
 * @returns {Function} Express middleware function
 */
const validateStatusTransition = (statusParam = 'status') => {
  return (req, res, next) => {
    try {
      const currentStatus = req.invoice?.status; // Assuming invoice is attached to req by previous middleware
      const newStatus = req.body[statusParam];
      
      if (!newStatus) {
        return next(new ApiError(httpStatus.BAD_REQUEST, 'Status is required'));
      }
      
      // Skip validation if status hasn't changed
      if (currentStatus === newStatus) {
        return next();
      }
      
      // Validate the transition
      if (!isValidTransition(currentStatus, newStatus)) {
        return next(new ApiError(
          httpStatus.BAD_REQUEST,
          `Invalid status transition from ${currentStatus} to ${newStatus}`
        ));
      }
      
      // Store the validated status in the request object for later use
      req.validatedStatus = newStatus;
      next();
      
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware to check if the user has permission to update the status
 * @param {string} requiredRole - The role required to perform the status update
 * @returns {Function} Express middleware function
 */
const checkStatusUpdatePermission = (requiredRole = 'admin') => {
  return (req, res, next) => {
    try {
      // Skip if no role is required
      if (!requiredRole) return next();
      
      // Check if user has the required role
      if (req.user.role !== requiredRole) {
        return next(new ApiError(
          httpStatus.FORBIDDEN,
          'You do not have permission to update this invoice status'
        ));
      }
      
      next();
      
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  validateStatusTransition,
  checkStatusUpdatePermission,
};
