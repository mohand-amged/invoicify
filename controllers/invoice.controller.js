const {
    createInvoiceService,
    getUserInvoicesService,
    getClientInvoicesService
  } = require('../services/invoice.service');
const path = require('path');
const generateInvoicePDF = require('../utils/invoicePdf');

  const createInvoice = async (req, res) => {
    try {
      const { clientId, items, dueDate } = req.body;
      const invoice = await createInvoiceService(req.user.userId, clientId, items, dueDate);
      res.status(201).json(invoice);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  const getUserInvoices = async (req, res) => {
    try {
      const invoices = await getUserInvoicesService(req.user.userId);
      res.status(200).json(invoices);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  const getClientInvoices = async (req, res) => {
    try {
      const { clientId } = req.params;
      const invoices = await getClientInvoicesService(clientId, req.user.userId);
      res.status(200).json(invoices);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  const downloadInvoicePDF = async (req, res) => {
    const { invoiceId } = req.params;
  
    const invoice = await Invoice.findById(invoiceId).populate('client user');
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
  
    const filePath = path.join(__dirname, `../pdfs/invoice-${invoiceId}.pdf`);
    generateInvoicePDF(invoice, invoice.client, invoice.user, filePath);
  
    setTimeout(() => {
      res.download(filePath);
    }, 1000); // wait for file to be written
  };

  module.exports = {
    createInvoice,
    getUserInvoices,
    getClientInvoices,
    downloadInvoicePDF
  };
  