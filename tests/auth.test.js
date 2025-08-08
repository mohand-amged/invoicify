const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const { createTestUser } = require('./testUtils');

describe('Authentication API', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'test1234',
          passwordConfirm: 'test1234',
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('data');
      expect(res.body.data.user).toHaveProperty('email', 'test@example.com');
    });

    it('should not register user with existing email', async () => {
      await createTestUser({ email: 'test@example.com' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'test1234',
          passwordConfirm: 'test1234',
        });

      expect(res.statusCode).toEqual(400);
      expect(res.body).toHaveProperty('status', 'fail');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user with correct credentials', async () => {
      const { user } = await createTestUser({
        email: 'test@example.com',
        password: 'test1234',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'test1234',
        });

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('should not login with incorrect password', async () => {
      await createTestUser({
        email: 'test@example.com',
        password: 'test1234',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword',
        });

      expect(res.statusCode).toEqual(401);
      expect(res.body).toHaveProperty('status', 'fail');
    });
  });

  describe('GET /api/auth/me', () => {
    it('should get current user with valid token', async () => {
      const { token } = await createTestUser();

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.data.user).toHaveProperty('email');
    });

    it('should not get current user without token', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.statusCode).toEqual(401);
      expect(res.body).toHaveProperty('status', 'fail');
    });
  });
});
