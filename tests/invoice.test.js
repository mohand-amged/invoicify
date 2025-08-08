const request = require('supertest');
const app = require('../server');
const { createTestUser } = require('./testUtils');
const Invoice = require('../models/Invoice.model');
const Client = require('../models/client.model');

describe('Invoice API', () => {
  let authToken;
  let testUser;
  let testClient;

  // Setup test data before each test
  beforeEach(async () => {
    // Create a test user and get auth token
    const { user, token } = await createTestUser();
    testUser = user;
    authToken = token;

    // Create a test client
    const clientRes = await request(app)
      .post('/api/client')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Test Client',
        email: 'client@example.com',
        phone: '1234567890',
        address: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zip: '12345',
        country: 'Test Country'
      });
    
    testClient = clientRes.body.data.client;
  });

  describe('POST /api/invoice', () => {
    it('should create a new invoice', async () => {
      const invoiceData = {
        client: testClient._id,
        items: [
          {
            description: 'Test Item',
            quantity: 2,
            rate: 100,
            tax: 0
          }
        ],
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        status: 'draft'
      };

      const res = await request(app)
        .post('/api/invoice')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invoiceData);

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data.invoice).toHaveProperty('status', 'draft');
      expect(res.body.data.invoice.total).toBe(200); // 2 * 100
    });

    it('should not create invoice without required fields', async () => {
      const res = await request(app)
        .post('/api/invoice')
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(res.statusCode).toEqual(400);
      expect(res.body).toHaveProperty('status', 'fail');
    });
  });

  describe('GET /api/invoice', () => {
    it('should get all invoices for the authenticated user', async () => {
      // Create test invoices
      await Invoice.create([
        {
          user: testUser._id,
          client: testClient._id,
          items: [{ description: 'Test', quantity: 1, rate: 100 }],
          status: 'paid'
        },
        {
          user: testUser._id,
          client: testClient._id,
          items: [{ description: 'Test 2', quantity: 2, rate: 200 }],
          status: 'pending'
        }
      ]);

      const res = await request(app)
        .get('/api/invoice')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data.invoices).toHaveLength(2);
    });
  });

  describe('GET /api/invoice/:id', () => {
    it('should get a single invoice by ID', async () => {
      const invoice = await Invoice.create({
        user: testUser._id,
        client: testClient._id,
        items: [{ description: 'Test', quantity: 1, rate: 100 }],
        status: 'paid'
      });

      const res = await request(app)
        .get(`/api/invoice/${invoice._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data.invoice._id).toBe(invoice._id.toString());
    });

    it('should return 404 for non-existent invoice', async () => {
      const nonExistentId = '507f1f77bcf86cd799439011'; // Valid ObjectId but doesn't exist
      
      const res = await request(app)
        .get(`/api/invoice/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toEqual(404);
    });
  });

  describe('PATCH /api/invoice/:id', () => {
    it('should update an invoice', async () => {
      const invoice = await Invoice.create({
        user: testUser._id,
        client: testClient._id,
        items: [{ description: 'Test', quantity: 1, rate: 100 }],
        status: 'draft'
      });

      const updateData = {
        status: 'sent',
        items: [
          { description: 'Updated Item', quantity: 2, rate: 150, tax: 0 }
        ]
      };

      const res = await request(app)
        .patch(`/api/invoice/${invoice._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData);

      expect(res.statusCode).toEqual(200);
      expect(res.body.data.invoice.status).toBe('sent');
      expect(res.body.data.invoice.total).toBe(300); // 2 * 150
    });
  });

  describe('DELETE /api/invoice/:id', () => {
    it('should delete an invoice', async () => {
      const invoice = await Invoice.create({
        user: testUser._id,
        client: testClient._id,
        items: [{ description: 'Test', quantity: 1, rate: 100 }],
        status: 'draft'
      });

      const res = await request(app)
        .delete(`/api/invoice/${invoice._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toEqual(204);

      // Verify the invoice is deleted
      const deletedInvoice = await Invoice.findById(invoice._id);
      expect(deletedInvoice).toBeNull();
    });
  });
});
