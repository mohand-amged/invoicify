# Invoicify Backend

## Issues Fixed

The following issues have been identified and fixed in the backend:

### 1. Missing Dependencies ✅
- Added `winston` for logging
- Added `uuid` for generating unique IDs
- Added `pdfkit` for PDF generation
- Added `http-status` for HTTP status codes

### 2. Missing Utility Files ✅
- Created `ApiError.js` utility class for consistent error handling

### 3. Configuration Issues ✅
- Improved database connection with better error handling
- Enhanced logger configuration with proper error handling
- Fixed case sensitivity issues in model imports
- Fixed swagger documentation syntax errors

### 4. Middleware Issues ✅
- Fixed auth middleware missing return statements
- Improved error handling in validation middleware
- Fixed middleware import paths and exports

### 5. Import/Path Issues ✅
- Fixed inconsistent service import paths
- Fixed controller import paths
- Fixed model import paths
- Fixed route import paths

### 6. Utility Improvements ✅
- Enhanced email sending with better error handling
- Improved PDF generation with proper error handling and async/await
- Better logging throughout the application

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Create a `.env` file in the backend directory with the following variables:

```env
# Server Configuration
NODE_ENV=development
PORT=3000

# Database Configuration
MONGO_URI=mongodb://localhost:27017/invoicify

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=90d

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password



# Base URL for email links
BASE_URL=http://localhost:3000

# Logging Configuration
LOG_LEVEL=info
```

### 3. Database Setup
Ensure MongoDB is running locally or update the `MONGO_URI` to point to your MongoDB instance.

### 4. Start the Server
```bash
# Development mode
npm run dev:server

# Production mode
npm start
```

## API Documentation
The API documentation is available at `/api-docs` when the server is running.

## Testing
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Project Structure
```
backend/
├── config/          # Configuration files
├── controllers/     # Route controllers
├── middlewares/     # Custom middlewares
├── models/          # Database models
├── routes/          # API routes
├── services/        # Business logic
├── utils/           # Utility functions
├── tests/           # Test files
├── logs/            # Log files (auto-generated)
└── server.js        # Main server file
```

## Key Features
- User authentication and authorization
- Client management
- Invoice creation and management
- PDF generation
- Email notifications
- Rate limiting
- Input validation
- Error handling
- Logging
- API documentation (Swagger)

- Comprehensive testing setup
