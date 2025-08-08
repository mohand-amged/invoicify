require('dotenv').config();
const mongoose = require('mongoose');
const { invoiceStatusService } = require('../services/invoiceStatus.service');
const logger = require('../utils/logger');
const connectDB = require('../config/db');

// Connect to the database
connectDB();

// Process overdue invoices
async function processOverdueInvoices() {
  try {
    logger.info('Starting overdue invoices processing...');
    
    const result = await invoiceStatusService.processOverdueInvoices();
    
    logger.info('Overdue invoices processing completed', {
      processed: result.processed,
      results: result.results
    });
    
    return result;
  } catch (error) {
    logger.error('Error processing overdue invoices', {
      error: error.message,
      stack: error.stack
    });
    
    throw error;
  } finally {
    // Close the database connection
    await mongoose.connection.close();
  }
}

// Run the script if this file is executed directly
if (require.main === module) {
  processOverdueInvoices()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = processOverdueInvoices;
