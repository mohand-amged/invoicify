const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const User = require('../../models/User.model');
const Invoice = require('../../models/Invoice.model');
const { STATUS } = require('../../utils/invoiceStatus');
const { generateAuthToken } = require('../testUtils');

// Mock the logger to avoid console output during tests
jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

describe('Invoice Status API Endpoints', () => {
  let mongoServer;
  let testUser;
  let authToken;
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

    // Generate auth token
    authToken = generateAuthToken(testUser._id);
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
    await User.deleteMany({});
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  describe('GET /api/invoices/statuses', () => {
    it('should return all available statuses', async () => {
      const response = await request(app)
        .get('/api/invoices/statuses')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      // Check that each status has the required properties
      response.body.data.forEach(status => {
        expect(status).toHaveProperty('value');
        expect(status).toHaveProperty('label');
        expect(status).toHaveProperty('color');
      });
    });
  });

  describe('GET /api/invoices/:invoiceId/status/next', () => {
    it('should return valid next statuses for an invoice', async () => {
      const response = await request(app)
        .get(`/api/invoices/${testInvoice._id}/status/next`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.currentStatus).toBe(STATUS.DRAFT);
      expect(Array.isArray(response.body.data.nextStatuses)).toBe(true);
      
      // For a DRAFT invoice, next statuses should include SENT and CANCELLED
      const statusValues = response.body.data.nextStatuses.map(s => s.value);
      expect(statusValues).toContain(STATUS.SENT);
      expect(statusValues).toContain(STATUS.CANCELLED);
    });

    it('should return 404 for non-existent invoice', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/invoices/${nonExistentId}/status/next`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/invoices/:invoiceId/status', () => {
    it('should update the invoice status', async () => {
      const response = await request(app)
        .put(`/api/invoices/${testInvoice._id}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          status: STATUS.SENT,
          notes: 'Sending invoice to client'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.previousStatus).toBe(STATUS.DRAFT);
      expect(response.body.data.newStatus).toBe(STATUS.SENT);
      expect(response.body.data.notes).toBe('Sending invoice to client');
      
      // Verify the invoice was updated in the database
      const updatedInvoice = await Invoice.findById(testInvoice._id);
      expect(updatedInvoice.status).toBe(STATUS.SENT);
      expect(updatedInvoice.statusHistory).toHaveLength(1);
      expect(updatedInvoice.statusHistory[0].status).toBe(STATUS.SENT);
    });

    it('should return 400 for invalid status transition', async () => {
      // Try to go directly from DRAFT to PAID (invalid transition)
      const response = await request(app)
        .put(`/api/invoices/${testInvoice._id}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          status: STATUS.PAID,
          notes: 'Invalid transition attempt'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      
      // Verify the invoice status was not updated
      const updatedInvoice = await Invoice.findById(testInvoice._id);
      expect(updatedInvoice.status).toBe(STATUS.DRAFT);
    });
  });

  describe('GET /api/invoices/:invoiceId/status/history', () => {
    it('should return the status history of an invoice', async () => {
      // First, update the status to create some history
      await request(app)
        .put(`/api/invoices/${testInvoice._id}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: STATUS.SENT, notes: 'First update' });

      await request(app)
        .put(`/api/invoices/${testInvoice._id}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: STATUS.VIEWED, notes: 'Client viewed' });

      const response = await request(app)
        .get(`/api/invoices/${testInvoice._id}/status/history`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.currentStatus).toBe(STATUS.VIEWED);
      expect(response.body.data.history).toHaveLength(2);
      
      // Check that history is sorted by most recent first
      expect(response.body.data.history[0].status).toBe(STATUS.VIEWED);
      expect(response.body.data.history[1].status).toBe(STATUS.SENT);
    });
  });
});
