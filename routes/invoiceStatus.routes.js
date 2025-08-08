const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { check } = require('express-validator');
const invoiceStatusController = require('../controllers/invoiceStatus.controller');

/**
 * @swagger
 * tags:
 *   name: Invoice Status
 *   description: Invoice status management and tracking
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     StatusUpdateRequest:
 *       type: object
 *       required:
 *         - status
 *       properties:
 *         status:
 *           type: string
 *           description: The new status to set for the invoice
 *           example: "sent"
 *         notes:
 *           type: string
 *           description: Optional notes about the status change
 *           example: "Sent to client via email"
 *     
 *     StatusHistoryEntry:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique identifier for the status entry
 *           example: "507f1f77bcf86cd799439011"
 *         status:
 *           type: string
 *           description: The status value
 *           example: "sent"
 *         displayName:
 *           type: string
 *           description: Human-readable status name
 *           example: "Sent"
 *         color:
 *           type: string
 *           description: Color code for UI display
 *           example: "#3b82f6"
 *         timestamp:
 *           type: string
 *           format: date-time
 *           description: When the status was set
 *           example: "2023-01-01T12:00:00Z"
 *         changedBy:
 *           $ref: '#/components/schemas/User'
 *         notes:
 *           type: string
 *           description: Optional notes about the status change
 *           example: "Sent to client via email"
 *     
 *     StatusInfo:
 *       type: object
 *       properties:
 *         value:
 *           type: string
 *           description: The status value
 *           example: "sent"
 *         label:
 *           type: string
 *           description: Human-readable status name
 *           example: "Sent"
 *         color:
 *           type: string
 *           description: Color code for UI display
 *           example: "#3b82f6"
 * 
 *     StatusHistoryResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             currentStatus:
 *               type: string
 *               example: "sent"
 *             history:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/StatusHistoryEntry'
 * 
 *     NextStatusesResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             currentStatus:
 *               type: string
 *               example: "draft"
 *             nextStatuses:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/StatusInfo'
 */

/**
 * @swagger
 * /api/invoices/statuses:
 *   get:
 *     summary: Get all available invoice statuses
 *     tags: [Invoice Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all available statuses
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/StatusInfo'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.get('/statuses', protect, invoiceStatusController.getAvailableStatuses);

// Middleware to validate invoice ID parameter
const validateInvoiceId = [
  check('invoiceId').isMongoId().withMessage('Invalid invoice ID')
];

// Middleware to validate status update request
const validateStatusUpdate = [
  check('status').notEmpty().withMessage('Status is required'),
  check('notes').optional().isString().withMessage('Notes must be a string')
];

/**
 * @swagger
 * /api/invoices/{invoiceId}/status:
 *   put:
 *     summary: Update invoice status
 *     description: Update the status of an invoice with validation of allowed transitions
 *     tags: [Invoice Status]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the invoice to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/StatusUpdateRequest'
 *     responses:
 *       200:
 *         description: Invoice status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     invoiceId:
 *                       type: string
 *                       example: "507f1f77bcf86cd799439011"
 *                     previousStatus:
 *                       type: string
 *                       example: "draft"
 *                     newStatus:
 *                       type: string
 *                       example: "sent"
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                       example: "2023-01-01T12:00:00Z"
 *                     notes:
 *                       type: string
 *                       example: "Sent to client via email"
 *                     nextValidStatuses:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/StatusInfo'
 *       400:
 *         description: Invalid status transition or missing required fields
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Insufficient permissions to update status
 *       404:
 *         description: Invoice not found
 */
router.put(
  '/:invoiceId/status',
  [
    protect,
    ...validateInvoiceId,
    ...validateStatusUpdate
  ],
  invoiceStatusController.updateInvoiceStatus
);

/**
 * @swagger
 * /api/invoices/{invoiceId}/status/history:
 *   get:
 *     summary: Get invoice status history
 *     description: Retrieve the complete status history of an invoice
 *     tags: [Invoice Status]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the invoice
 *     responses:
 *       200:
 *         description: Status history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/StatusHistoryResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Invoice not found
 */
router.get(
  '/:invoiceId/status/history',
  [
    protect,
    ...validateInvoiceId
  ],
  invoiceStatusController.getStatusHistory
);

/**
 * @swagger
 * /api/invoices/{invoiceId}/status/next:
 *   get:
 *     summary: Get next valid statuses
 *     description: Get all valid next statuses for an invoice based on its current status
 *     tags: [Invoice Status]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the invoice
 *     responses:
 *       200:
 *         description: List of valid next statuses
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NextStatusesResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Invoice not found
 */
router.get(
  '/:invoiceId/status/next',
  [
    protect,
    ...validateInvoiceId
  ],
  invoiceStatusController.getNextStatuses
);

module.exports = router;
