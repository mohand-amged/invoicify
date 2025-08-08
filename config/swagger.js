const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Invoify API',
      version: '1.0.0',
      description: 'API documentation for Invoify - Invoice Management System',
      contact: {
        name: 'Invoify Support',
        email: 'support@invoify.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Full name of the user',
              example: 'John Doe',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email address of the user',
              example: 'john@example.com',
            },
            role: {
              type: 'string',
              enum: ['user', 'admin'],
              default: 'user',
              description: 'User role',
            },
            password: {
              type: 'string',
              format: 'password',
              description: 'User password (min 8 characters)',
              writeOnly: true,
              example: 'password123',
            },
            passwordConfirm: {
              type: 'string',
              description: 'Password confirmation',
              writeOnly: true,
              example: 'password123',
            },
          },
        },
        Client: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Client name',
              example: 'Acme Inc.',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Client email address',
              example: 'contact@acme.com',
            },
            phone: {
              type: 'string',
              description: 'Client phone number',
              example: '+1234567890',
            },
            address: {
              type: 'string',
              description: 'Street address',
              example: '123 Business St',
            },
            city: {
              type: 'string',
              description: 'City',
              example: 'New York',
            },
            state: {
              type: 'string',
              description: 'State/Province',
              example: 'NY',
            },
            zip: {
              type: 'string',
              description: 'Postal/ZIP code',
              example: '10001',
            },
            country: {
              type: 'string',
              description: 'Country',
              example: 'USA',
            },
          },
        },
        InvoiceItem: {
          type: 'object',
          properties: {
            description: {
              type: 'string',
              description: 'Item description',
              example: 'Web Development Services',
            },
            quantity: {
              type: 'number',
              format: 'float',
              minimum: 0.01,
              description: 'Quantity of items',
              example: 1,
            },
            rate: {
              type: 'number',
              format: 'float',
              minimum: 0,
              description: 'Price per unit',
              example: 100,
            },
            tax: {
              type: 'number',
              format: 'float',
              minimum: 0,
              default: 0,
              description: 'Tax amount per unit',
              example: 0,
            },
          },
          required: ['description', 'quantity', 'rate'],
        },
        Invoice: {
          type: 'object',
          properties: {
            client: {
              type: 'string',
              format: 'uuid',
              description: 'ID of the client this invoice is for',
              example: '507f1f77bcf86cd799439011',
            },
            items: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/InvoiceItem',
              },
              description: 'List of items in the invoice',
            },
            issueDate: {
              type: 'string',
              format: 'date',
              description: 'Date when the invoice was issued',
              example: '2023-01-01',
            },
            dueDate: {
              type: 'string',
              format: 'date',
              description: 'Date when the payment is due',
              example: '2023-02-01',
            },
            status: {
              type: 'string',
              enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'],
              default: 'draft',
              description: 'Current status of the invoice',
            },
            notes: {
              type: 'string',
              description: 'Additional notes or terms',
              example: 'Payment due within 30 days',
            },
          },
          required: ['client', 'items', 'dueDate'],
        },
        Error: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['fail', 'error'],
              description: 'Status of the response',
              example: 'fail',
            },
            message: {
              type: 'string',
              description: 'Error message',
              example: 'Invalid input data',
            },
            errors: {
              type: 'array',
              items: {
                type: 'string',
              },
              description: 'List of validation errors',
              example: ['Email is required', 'Password must be at least 8 characters'],
            },
          },
        },
      },
      responses: {
        UnauthorizedError: {
          description: 'Access token is missing or invalid',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
              example: {
                status: 'fail',
                message: 'You are not logged in! Please log in to get access.',
              },
            },
          },
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
              example: {
                status: 'fail',
                message: 'No document found with that ID',
              },
            },
          },
        },
        ValidationError: {
          description: 'Validation error',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
              example: {
                status: 'fail',
                message: 'Validation error',
                errors: ['Email is required', 'Password must be at least 8 characters'],
              },
            },
          },
        },
      },
    },
  },
  apis: [
    path.join(__dirname, '../routes/*.js'),
    path.join(__dirname, '../models/*.js'),
  ],
};

const specs = swaggerJsdoc(options);

module.exports = specs;
