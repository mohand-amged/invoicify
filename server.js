// requires
const express = require("express");
const app = express();
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const hpp = require("hpp");
const path = require("path");
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const responseTime = require('response-time');
const apicache = require('apicache');


// Route imports
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const clientRoutes = require("./routes/client.routes");
const invoiceRoutes = require("./routes/invoice.routes");
const invoiceStatusRoutes = require("./routes/invoiceStatus.routes");
const connectDB = require("./config/db");
const logger = require("./utils/logger");
const swaggerSpec = require("./config/swagger");

// Load env vars
require("dotenv").config({ path: path.join(__dirname, '../.env') });

// Initialize in-memory cache
const cache = apicache.middleware;

// Set security HTTP headers
app.use(helmet());

// Enable CORS
app.use(cors());

// Limit requests from same API
const limiter = rateLimit({
  max: 100,
  windowMs: 60 * 60 * 1000,
  message: 'Too many requests from this IP, please try again in an hour!'
});
app.use('/api', limiter);

// Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Data sanitization against XSS
app.use(xss());

// Prevent parameter pollution
app.use(hpp({
  whitelist: ['status', 'sort', 'page', 'limit']
}));

// Request timing
app.use(responseTime());

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  
  // Log response time after the response is sent
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`, {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      responseTime: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      query: Object.keys(req.query).length ? req.query : undefined,
      params: Object.keys(req.params).length ? req.params : undefined,
      // Don't log sensitive data in production
      body: process.env.NODE_ENV === 'development' ? req.body : undefined,
    });
  });
  
  next();
});

// Add cache control headers
app.use((req, res, next) => {
  // Don't cache responses by default
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('Surrogate-Control', 'no-store');
  next();
});

// API Documentation
app.use('/api-docs', 
  swaggerUi.serve, 
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Invoify API Documentation',
    customfavIcon: '/favicon.ico',
  })
);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/client", clientRoutes);
app.use("/api/invoice", invoiceRoutes);
app.use("/api/invoiceStatus", invoiceStatusRoutes);

// Connect to database
connectDB();

// Global error handling middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  
  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid token. Please log in again!'
    });
  }
  
  // Handle validation errors
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(el => el.message);
    return res.status(400).json({
      status: 'fail',
      message: `Invalid input data. ${errors.join('. ')}`
    });
  }

  // Handle duplicate field errors
  if (err.code === 11000) {
    const value = err.errmsg.match(/(["'])(\\.|.)*?\1/)[0];
    return res.status(400).json({
      status: 'fail',
      message: `Duplicate field value: ${value}. Please use another value!`
    });
  }

  // Handle other errors
  res.status(err.statusCode || 500).json({
    status: 'error',
    message: err.message || 'Something went wrong!'
  });
});

// Start server
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! Shutting down...');
  logger.error(err.name, err);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! Shutting down...');
  logger.error(err.name, err);
  process.exit(1);
});