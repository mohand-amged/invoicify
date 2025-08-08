const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Invoice = require('../../models/Invoice.model');
const User = require('../../models/User.model');
const InvoiceStatusService = require('../../services/invoiceStatus.service');
const { STATUS } = require('../../utils/invoiceStatus');
const { createTestUser, generateAuthToken } = require('../testUtils');

// Mock logger to avoid console output during tests
jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

describe('InvoiceStatusService', () => {
  let mongoServer;
  let testUser;
  let testInvoice;

  beforeAll(async () => {
    // Start in-memory MongoDB
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // Create a test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      role: 'admin',
    });
  });

  beforeEach(async () => {
    // Create a test invoice before each test
    testInvoice = await Invoice.create({
      user: testUser._id,
      client: new mongoose.Types.ObjectId(),
      items: [
        {
          description: 'Test Item',
          quantity: 1,
          rate: 100,
          tax: 0,
        },
      ],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      status: STATUS.DRAFT,
    });
  });

  afterEach(async () => {
    // Clear all test data after each test
    await Invoice.deleteMany({});
    jest.clearAllMocks();
  });

  afterAll(async () => {
    // Close the database connection and stop the in-memory server
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  describe('updateStatus', () => {
    it('should update the invoice status and add to history', async () => {
      const result = await InvoiceStatusService.updateStatus(
        testInvoice._id,
        STATUS.SENT,
        testUser._id,
        'Sending invoice to client'
      );

      expect(result.success).toBe(true);
      expect(result.data.previousStatus).toBe(STATUS.DRAFT);
      expect(result.data.newStatus).toBe(STATUS.SENT);
      expect(result.data.notes).toBe('Sending invoice to client');

      // Verify the invoice was updated in the database
      const updatedInvoice = await Invoice.findById(testInvoice._id);
      expect(updatedInvoice.status).toBe(STATUS.SENT);
      expect(updatedInvoice.statusHistory).toHaveLength(1);
      expect(updatedInvoice.statusHistory[0].status).toBe(STATUS.SENT);
      expect(updatedInvoice.statusHistory[0].changedBy.toString()).toBe(testUser._id.toString());
    });

    it('should throw an error for invalid status transition', async () => {
      // Try to go directly from DRAFT to PAID (invalid transition)
      await expect(
        InvoiceStatusService.updateStatus(
          testInvoice._id,
          STATUS.PAID,
          testUser._id
        )
      ).rejects.toThrow('Invalid status transition');

      // Verify the invoice status was not updated
      const updatedInvoice = await Invoice.findById(testInvoice._id);
      expect(updatedInvoice.status).toBe(STATUS.DRAFT);
    });
  });

  describe('getStatusHistory', () => {
    it('should return the status history of an invoice', async () => {
      // First, update the status to create some history
      await InvoiceStatusService.updateStatus(
        testInvoice._id,
        STATUS.SENT,
        testUser._id,
        'First status update'
      );

      await InvoiceStatusService.updateStatus(
        testInvoice._id,
        STATUS.VIEWED,
        testUser._id,
        'Client viewed the invoice'
      );

      const result = await InvoiceStatusService.getStatusHistory(testInvoice._id);
      
      expect(result.success).toBe(true);
      expect(result.data.history).toHaveLength(2);
      expect(result.data.history[0].status).toBe(STATUS.VIEWED);
      expect(result.data.history[1].status).toBe(STATUS.SENT);
      expect(result.data.currentStatus).toBe(STATUS.VIEWED);
    });
  });

  describe('processOverdueInvoices', () => {
    it('should mark overdue invoices as overdue', async () => {
      // Create an invoice with a past due date
      const pastDueInvoice = await Invoice.create({
        user: testUser._id,
        client: new mongoose.Types.ObjectId(),
        items: [
          {
            description: 'Overdue Item',
            quantity: 1,
            rate: 200,
            tax: 0,
          },
        ],
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
        status: STATUS.SENT,
      });

      const result = await InvoiceStatusService.processOverdueInvoices();
      
      expect(result.success).toBe(true);
      expect(result.processed).toBe(1);
      expect(result.results[0].status).toBe('updated');
      expect(result.results[0].newStatus).toBe(STATUS.OVERDUE);

      // Verify the invoice was updated
      const updatedInvoice = await Invoice.findById(pastDueInvoice._id);
      expect(updatedInvoice.status).toBe(STATUS.OVERDUE);
    });
  });

  describe('getNextStatuses', () => {
    it('should return valid next statuses for DRAFT status', () => {
      const nextStatuses = InvoiceStatusService.getNextStatuses(STATUS.DRAFT);
      expect(nextStatuses).toContainEqual(
        expect.objectContaining({ value: STATUS.SENT })
      );
      expect(nextStatuses).toContainEqual(
        expect.objectContaining({ value: STATUS.CANCELLED })
      );
      expect(nextStatuses).not.toContainEqual(
        expect.objectContaining({ value: STATUS.PAID })
      );
    });

    it('should return valid next statuses for SENT status', () => {
      const nextStatuses = InvoiceStatusService.getNextStatuses(STATUS.SENT);
      expect(nextStatuses).toContainEqual(
        expect.objectContaining({ value: STATUS.VIEWED })
      );
      expect(nextStatuses).toContainEqual(
        expect.objectContaining({ value: STATUS.PAID })
      );
      expect(nextStatuses).toContainEqual(
        expect.objectContaining({ value: STATUS.OVERDUE })
      );
    });
  });
});
