const express = require('express');
const router = express.Router();
const {
  createInvoice,
  getUserInvoices,
  getClientInvoices,
  downloadInvoicePDF
} = require('../controllers/invoice.controller');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.post('/', createInvoice); // create invoice
router.get('/', getUserInvoices); // get all invoices for user
router.get('/client/:clientId', getClientInvoices); // get invoices for specific client
router.get('/pdf/:invoiceId', downloadInvoicePDF); // ⬅️ تحميل فاتورة كـ PDF

module.exports = router;
